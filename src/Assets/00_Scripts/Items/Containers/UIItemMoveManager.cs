using System.Collections.Generic;
using HBDinosaur_ER_Project.StorageSystem;
using HBDinosaur_ER_Project.UI.DragDrop;
using HBDinosaur_ER_Project.ItemData;
using SingletonPattern_Scripts;
using UnityEngine;

namespace HBDinosaur_ER_Project.InventoryRewrite
{
    /// <summary>등록된 보관함 사이의 아이템 이동, 겹치기, 맞바꾸기를 맡는다.</summary>
    public class UIItemMoveManager : Singleton<UIItemMoveManager>
    {
        private readonly Dictionary<ItemContainerType, IItemContainer> containers = new();
        private readonly HashSet<ItemContainerType> activeUIStates = new();

        /// <summary>보관함을 종류별로 등록하며 같은 종류는 새것으로 바꾼다.</summary>
        public void RegisterContainer(IItemContainer container)
        {
            if (container == null)
            {
                Debug.LogWarning("[UIItemMoveManager] Register failed. container is null.", this);
                return;
            }

            containers[container.ContainerType] = container;

            Debug.Log(
                $"[UIItemMoveManager] RegisterContainer type={container.ContainerType}, " +
                $"container={container}, count={containers.Count}",
                this);
        }

        /// <summary>해당 종류의 보관함 등록을 지운다.</summary>
        public void UnregisterContainer(ItemContainerType containerType)
        {
            bool removed = containers.Remove(containerType);

            Debug.Log(
                $"[UIItemMoveManager] UnregisterContainer type={containerType}, removed={removed}, count={containers.Count}",
                this);
        }

        /// <summary>창이 사라질 때 그 창이 등록한 보관함과 열림 표시를 거둔다. 새 창이 이미 등록했으면 그대로 둔다.</summary>
        public void ReleaseContainer(IItemContainer container)
        {
            if (container == null || !containers.TryGetValue(container.ContainerType, out var registered) || registered != container)
                return;

            containers.Remove(container.ContainerType);
            activeUIStates.Remove(container.ContainerType);
        }

        /// <summary>해당 보관함 창이 열렸는지 닫혔는지 기록한다.</summary>
        public void SetUIActive(ItemContainerType type, bool isActive)
        {
            if (isActive)
            {
                activeUIStates.Add(type);
                Debug.Log($"[UIItemMoveManager] UI 활성화됨: {type}");
            }
            else
            {
                activeUIStates.Remove(type);
                Debug.Log($"[UIItemMoveManager] UI 비활성화됨: {type}");
            }
        }

        /// <summary>해당 종류로 등록된 보관함을 주고 없으면 빈값을 준다.</summary>
        public IItemContainer GetContainer(ItemContainerType type)
        {
            bool found = containers.TryGetValue(type, out var container);

            Debug.Log(
                $"[UIItemMoveManager] GetContainer type={type}, found={found}, container={container}",
                this);

            return container;
        }

        /// <summary>칸 상태와 장비 부위를 따져 옮길 수 있는지 알려 준다.</summary>
        public bool CanMove(
            ItemContainerType fromType, int fromX, int fromY,
            ItemContainerType toType, int toX, int toY)
        {
            Debug.Log(
                $"[UIItemMoveManager] CanMove {fromType}({fromX},{fromY}) -> {toType}({toX},{toY})",
                this);

            IItemContainer from = GetContainer(fromType);
            IItemContainer to = GetContainer(toType);

            if (from == null || to == null)
            {
                Debug.LogWarning($"[UIItemMoveManager] CanMove false. from={from}, to={to}", this);
                return false;
            }

            if (!from.IsValidSlot(fromX, fromY))
            {
                Debug.LogWarning("[UIItemMoveManager] CanMove false. invalid from slot.", this);
                return false;
            }

            if (!to.IsValidSlot(toX, toY))
            {
                Debug.LogWarning("[UIItemMoveManager] CanMove false. invalid to slot.", this);
                return false;
            }

            if (from.IsEmpty(fromX, fromY))
            {
                Debug.LogWarning("[UIItemMoveManager] CanMove false. from is empty.", this);
                return false;
            }

            if (fromType == toType && fromX == toX && fromY == toY)
            {
                Debug.LogWarning("[UIItemMoveManager] CanMove false. same slot.", this);
                return false;
            }

            if (CanMerge(from, fromX, fromY, to, toX, toY))
            {
                Debug.Log("[UIItemMoveManager] CanMove true. merge.", this);
                return true;
            }

            if (fromType == toType)
            {
                Debug.Log("[UIItemMoveManager] CanMove true. same container swap.", this);
                return true;
            }
            if (toType == ItemContainerType.Equipment)
            {
                int fromItemId = from.GetItemId(fromX, fromY);

                if (!EquipmentSlotRule.CanEquip(fromItemId, toX))
                {
                    Debug.LogWarning($"[UIItemMoveManager] CanMove false. Item {fromItemId} cannot equip to slot ({toX},{toY}).", this);
                    return false;
                }
            }

            if (fromType == ItemContainerType.Equipment && !to.IsEmpty(toX, toY))
            {
                int toItemId = to.GetItemId(toX, toY);

                if (!EquipmentSlotRule.CanEquip(toItemId, fromX))
                {
                    Debug.LogWarning($"[UIItemMoveManager] CanMove false. Item {toItemId} cannot equip to source equipment slot ({fromX},{fromY}).", this);
                    return false;
                }
            }

            // 목적지 슬롯이 비어있지 않은 경우 (스왑이 필요한 상황)
            if (!to.IsEmpty(toX, toY))
            {
                // 장비 칸은 한 개만 담으므로, 겹친 장비와 맞바꾸면 나머지가 사라진다.
                if ((toType == ItemContainerType.Equipment && from.GetAmount(fromX, fromY) > 1) ||
                    (fromType == ItemContainerType.Equipment && to.GetAmount(toX, toY) > 1))
                {
                    Debug.LogWarning("[UIItemMoveManager] CanMove false. stacked equipment cannot be swapped.", this);
                    return false;
                }

                // 인벤토리 <-> 장비창 간의 스왑인지 확인
                bool isInventoryEquipmentSwap =
                    (fromType == ItemContainerType.Inventory && toType == ItemContainerType.Equipment) ||
                    (fromType == ItemContainerType.Equipment && toType == ItemContainerType.Inventory);

                if (isInventoryEquipmentSwap)
                {
                    int fromItemId = from.GetItemId(fromX, fromY);
                    int toItemId = to.GetItemId(toX, toY);

                    // 장비창(Equipment) 방향으로 들어가는 아이템이 장착 가능한 장비인지 검증
                    if (toType == ItemContainerType.Equipment && !EquipmentSlotRule.IsEquippable(fromItemId))
                    {
                        Debug.LogWarning($"[UIItemMoveManager] CanMove false. Item {fromItemId} is not equippable.", this);
                        return false;
                    }

                    if (fromType == ItemContainerType.Equipment && !EquipmentSlotRule.IsEquippable(toItemId))
                    {
                        Debug.LogWarning($"[UIItemMoveManager] CanMove false. Item {toItemId} is not equippable.", this);
                        return false;
                    }

                    Debug.Log("[UIItemMoveManager] CanMove true. Inventory <-> Equipment swap matching.", this);
                    return true;
                }

                Debug.LogWarning("[UIItemMoveManager] CanMove false. target not empty.", this);
                return false;
            }

            Debug.Log("[UIItemMoveManager] CanMove true. move to empty slot.", this);
            return true;
        }

        /// <summary>같은 아이템은 겹치고 그 밖에는 옮기거나 맞바꾼 뒤 성공 여부를 준다.</summary>
        public bool TryMove(
            ItemContainerType fromType, int fromX, int fromY,
            ItemContainerType toType, int toX, int toY)
        {
            Debug.Log(
                $"[UIItemMoveManager] TryMove {fromType}({fromX},{fromY}) -> {toType}({toX},{toY})",
                this);

            IItemContainer from = GetContainer(fromType);
            IItemContainer to = GetContainer(toType);

            if (from == null || to == null)
            {
                Debug.LogWarning($"[UIItemMoveManager] TryMove false. from={from}, to={to}", this);
                return false;
            }

            if (TryMerge(from, fromX, fromY, to, toX, toY))
            {
                Debug.Log("[UIItemMoveManager] TryMove success. merged.", this);
                return true;
            }

            if (!CanMove(fromType, fromX, fromY, toType, toX, toY))
            {
                Debug.LogWarning("[UIItemMoveManager] TryMove false. CanMove failed.", this);
                return false;
            }

            int fromItemId = from.GetItemId(fromX, fromY);
            int fromAmount = from.GetAmount(fromX, fromY);
            int toItemId = to.GetItemId(toX, toY);
            int toAmount = to.GetAmount(toX, toY);

            // 같은 창끼리 움직이거나, 목적지 슬롯이 비어있지 않다면 '스왑(Swap)' 연산 수행
            if (fromType == toType || !to.IsEmpty(toX, toY))
            {
                bool setTo = to.SetSlot(toX, toY, fromItemId, fromAmount);
                if (!setTo)
                    return false;

                bool setFrom = from.SetSlot(fromX, fromY, toItemId, toAmount);
                if (!setFrom)
                {
                    // rollback
                    to.SetSlot(toX, toY, toItemId, toAmount);
                    return false;
                }

                from.RefreshUI();
                if (from != to)
                    to.RefreshUI();

                return true;
            }

            // 겹친 장비는 한 개만 끼우고 나머지는 원래 칸에 남긴다.
            if (toType == ItemContainerType.Equipment && fromAmount > 1)
                return TryEquipOneFromStack(from, fromX, fromY, to, toX, toY);

            // 목적지가 완전히 비어있는 순수 이동 (기존 로직 유지)
            bool setTarget = to.SetSlot(toX, toY, fromItemId, fromAmount);
            if (!setTarget)
            {
                Debug.LogWarning("[UIItemMoveManager] TryMove false. setTarget failed.", this);
                return false;
            }

            bool clearSource = from.ClearSlot(fromX, fromY);
            if (!clearSource)
            {
                Debug.LogWarning("[UIItemMoveManager] TryMove false. clearSource failed. rollback.", this);
                to.ClearSlot(toX, toY);
                return false;
            }

            from.RefreshUI();
            to.RefreshUI();
            return true;
        }

        private static bool TryEquipOneFromStack(
            IItemContainer from, int fromX, int fromY,
            IItemContainer equipment, int slotX, int slotY)
        {
            int itemId = from.GetItemId(fromX, fromY);
            int remaining = from.GetAmount(fromX, fromY) - 1;

            if (!equipment.SetSlot(slotX, slotY, itemId, 1))
                return false;

            if (!from.SetSlot(fromX, fromY, itemId, remaining))
            {
                equipment.ClearSlot(slotX, slotY);
                return false;
            }

            from.RefreshUI();
            equipment.RefreshUI();
            return true;
        }

        private int GetMaxStack(int itemId)
        {
            var itemData = ItemDatabase.Instance.GetItemByID(itemId);
            if (itemData == null) return 1;

            if (!itemData.Value.IsStackable)
                return 1;

            return itemData.Value.MaxStack;
        }
        private bool IsStackable(int itemId)
        {
            var itemData = ItemDatabase.Instance.GetItemByID(itemId);
            if (itemData == null) return false;

            return itemData.Value.IsStackable;
        }

        private bool CanMerge(IItemContainer from, int fromX, int fromY, IItemContainer to, int toX, int toY)
        {
            if (from == null || to == null)
                return false;

            // 장비 칸은 한 개만 담으므로 겹칠 수 없다.
            if (to.ContainerType == ItemContainerType.Equipment)
                return false;

            if (!from.IsValidSlot(fromX, fromY) || !to.IsValidSlot(toX, toY))
                return false;

            if (from.IsEmpty(fromX, fromY) || to.IsEmpty(toX, toY))
                return false;

            int fromItemId = from.GetItemId(fromX, fromY);
            int toItemId = to.GetItemId(toX, toY);

            if (fromItemId < 0 || toItemId < 0)
                return false;

            if (fromItemId != toItemId)
                return false;

            if (!IsStackable(fromItemId))
                return false;

            int toAmount = to.GetAmount(toX, toY);
            int maxStack = GetMaxStack(toItemId);

            return toAmount < maxStack;
        }

        private bool TryMerge(IItemContainer from, int fromX, int fromY, IItemContainer to, int toX, int toY)
        {
            if (!CanMerge(from, fromX, fromY, to, toX, toY))
                return false;

            int itemId = from.GetItemId(fromX, fromY);
            int fromAmount = from.GetAmount(fromX, fromY);
            int toAmount = to.GetAmount(toX, toY);
            int maxStack = GetMaxStack(itemId);

            int space = maxStack - toAmount;
            int moveAmount = fromAmount < space ? fromAmount : space;

            int newToAmount = toAmount + moveAmount;
            int remainAmount = fromAmount - moveAmount;

            bool targetSet = to.SetSlot(toX, toY, itemId, newToAmount);
            if (!targetSet)
                return false;

            bool sourceSet = remainAmount <= 0
                ? from.ClearSlot(fromX, fromY)
                : from.SetSlot(fromX, fromY, itemId, remainAmount);
            if (!sourceSet)
            {
                to.SetSlot(toX, toY, itemId, toAmount);
                return false;
            }

            from.RefreshUI();
            to.RefreshUI();
            return true;
        }

        /// <summary>클릭한 아이템을 빠른 이동 규칙이 고른 보관함으로 옮긴다.</summary>
        public bool TryAutoMove(ItemContainerType fromType, int fromX, int fromY)
        {
            IItemContainer from = GetContainer(fromType);
            if (from == null || !from.IsValidSlot(fromX, fromY) || from.IsEmpty(fromX, fromY))
                return false;

            int itemId = from.GetItemId(fromX, fromY);

            if (QuickMoveDestinationPolicy.TryChoose(fromType, itemId, IsUIOpen, out ItemContainerType toType) &&
                TryMoveToFirstFittingSlot(fromType, fromX, fromY, toType))
                return true;

            Debug.LogWarning($"[UIItemMoveManager] {fromType}에서 보낼 수 있는 적절한 공간이 목적지 후보군에 없습니다.");
            return false;
        }

        private bool TryMoveToFirstFittingSlot(
            ItemContainerType fromType, int fromX, int fromY, ItemContainerType toType)
        {
            IItemContainer to = GetContainer(toType);
            if (to == null)
                return false;

            bool canReplace = QuickMoveDestinationPolicy.CanReplaceItemIn(toType);

            for (int y = 0; y < to.Height; y++)
            {
                for (int x = 0; x < to.Width; x++)
                {
                    if (!to.IsValidSlot(x, y))
                        continue;

                    if (!canReplace && !to.IsEmpty(x, y))
                        continue;

                    if (CanMove(fromType, fromX, fromY, toType, x, y) &&
                        TryMove(fromType, fromX, fromY, toType, x, y))
                        return true;
                }
            }

            return false;
        }

        /// <summary>해당 창이 열려 있는지 알려 주며 인벤토리는 늘 참이다.</summary>
        public bool IsUIOpen(ItemContainerType type)
        {
            if (type == ItemContainerType.Inventory) return true;
            return activeUIStates.Contains(type);
        }
    }
}
