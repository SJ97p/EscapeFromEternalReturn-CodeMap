using System.Collections.Generic;
using HBDinosaur_ER_Project.StorageSystem;
using HBDinosaur_ER_Project.UI;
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
        private readonly Dictionary<ItemContainerType, UIPanel> windows = new();

        /// <summary>보관함과 그것을 보여 주는 창을 종류별로 등록하며 같은 종류는 새것으로 바꾼다.</summary>
        public void RegisterContainer(IItemContainer container, UIPanel window)
        {
            if (container == null)
            {
                Debug.LogWarning("[UIItemMoveManager] Register failed. container is null.", this);
                return;
            }

            containers[container.ContainerType] = container;
            windows[container.ContainerType] = window;
        }

        /// <summary>해당 종류의 보관함 등록을 지운다.</summary>
        public void UnregisterContainer(ItemContainerType containerType)
        {
            containers.Remove(containerType);
            windows.Remove(containerType);
        }

        /// <summary>창이 사라질 때 그 창이 등록한 보관함을 거둔다. 새 창이 이미 등록했으면 그대로 둔다.</summary>
        public void ReleaseContainer(IItemContainer container)
        {
            if (container == null || !containers.TryGetValue(container.ContainerType, out var registered) || registered != container)
                return;

            UnregisterContainer(container.ContainerType);
        }

        /// <summary>해당 종류로 등록된 보관함을 주고 없으면 빈값을 준다.</summary>
        public IItemContainer GetContainer(ItemContainerType type)
        {
            containers.TryGetValue(type, out var container);
            return container;
        }

        /// <summary>칸 상태와 장비 부위를 따져 옮길 수 있는지 알려 준다.</summary>
        public bool CanMove(
            ItemContainerType fromType, int fromX, int fromY,
            ItemContainerType toType, int toX, int toY)
        {
            ItemMoveKind kind = Decide(
                fromType, fromX, fromY, toType, toX, toY,
                out _, out _, out _, out _);

            return kind != ItemMoveKind.None;
        }

        /// <summary>같은 아이템은 겹치고 그 밖에는 옮기거나 맞바꾼 뒤 성공 여부를 준다.</summary>
        public bool TryMove(
            ItemContainerType fromType, int fromX, int fromY,
            ItemContainerType toType, int toX, int toY)
        {
            ItemMoveKind kind = Decide(
                fromType, fromX, fromY, toType, toX, toY,
                out IItemContainer from, out IItemContainer to,
                out ItemMoveSlot fromSlot, out ItemMoveSlot toSlot);

            switch (kind)
            {
                case ItemMoveKind.Merge:
                    return Merge(from, fromSlot, to, toSlot);
                case ItemMoveKind.Swap:
                    return Swap(from, fromSlot, to, toSlot);
                case ItemMoveKind.EquipOne:
                    return EquipOneFromStack(from, fromSlot, to, toSlot);
                case ItemMoveKind.MoveToEmpty:
                    return MoveToEmpty(from, fromSlot, to, toSlot);
                default:
                    return false;
            }
        }

        // 두 칸의 값을 읽어 이동 규칙에 넘긴다. 옮길 수 있는지와 실제 이동이 같은 판정 하나를 쓴다.
        private ItemMoveKind Decide(
            ItemContainerType fromType, int fromX, int fromY,
            ItemContainerType toType, int toX, int toY,
            out IItemContainer from, out IItemContainer to,
            out ItemMoveSlot fromSlot, out ItemMoveSlot toSlot)
        {
            fromSlot = default;
            toSlot = default;

            from = GetContainer(fromType);
            to = GetContainer(toType);

            if (from == null || to == null)
                return ItemMoveKind.None;

            if (!from.IsValidSlot(fromX, fromY) || !to.IsValidSlot(toX, toY))
                return ItemMoveKind.None;

            fromSlot = ReadSlot(from, fromX, fromY);
            toSlot = ReadSlot(to, toX, toY);

            return ItemMoveRule.Decide(fromSlot, toSlot);
        }

        private static ItemMoveSlot ReadSlot(IItemContainer container, int x, int y)
        {
            if (container.IsEmpty(x, y))
                return new ItemMoveSlot(container.ContainerType, x, y, -1, 0, 1, -1, false);

            int itemId = container.GetItemId(x, y);
            EquipmentSlotRule.TryFindSlot(itemId, out int equipSlotIndex);

            return new ItemMoveSlot(
                container.ContainerType, x, y,
                itemId, container.GetAmount(x, y),
                GetStackLimit(itemId), equipSlotIndex, EquipmentSlotRule.IsEquippable(itemId));
        }

        private static int GetStackLimit(int itemId)
        {
            var itemData = ItemDatabase.Instance.GetItemByID(itemId);
            if (itemData == null) return 1;

            if (!itemData.Value.IsStackable)
                return 1;

            return itemData.Value.MaxStack;
        }

        private static bool Merge(IItemContainer from, ItemMoveSlot fromSlot, IItemContainer to, ItemMoveSlot toSlot)
        {
            int moveAmount = ItemMoveRule.GetMergeAmount(fromSlot.Amount, toSlot.Amount, fromSlot.StackLimit);
            int remainAmount = fromSlot.Amount - moveAmount;

            if (!to.SetSlot(toSlot.X, toSlot.Y, fromSlot.ItemId, toSlot.Amount + moveAmount))
                return false;

            bool sourceSet = remainAmount <= 0
                ? from.ClearSlot(fromSlot.X, fromSlot.Y)
                : from.SetSlot(fromSlot.X, fromSlot.Y, fromSlot.ItemId, remainAmount);

            if (!sourceSet)
            {
                to.SetSlot(toSlot.X, toSlot.Y, toSlot.ItemId, toSlot.Amount);
                return false;
            }

            return true;
        }

        // 같은 보관함 안의 이동도 맞바꾸기로 한다. 도착 칸이 비었으면 출발 칸이 비워진다.
        private static bool Swap(IItemContainer from, ItemMoveSlot fromSlot, IItemContainer to, ItemMoveSlot toSlot)
        {
            if (!to.SetSlot(toSlot.X, toSlot.Y, fromSlot.ItemId, fromSlot.Amount))
                return false;

            if (!from.SetSlot(fromSlot.X, fromSlot.Y, toSlot.ItemId, toSlot.Amount))
            {
                to.SetSlot(toSlot.X, toSlot.Y, toSlot.ItemId, toSlot.Amount);
                return false;
            }

            return true;
        }

        private static bool EquipOneFromStack(
            IItemContainer from, ItemMoveSlot fromSlot, IItemContainer equipment, ItemMoveSlot equipSlot)
        {
            if (!equipment.SetSlot(equipSlot.X, equipSlot.Y, fromSlot.ItemId, 1))
                return false;

            if (!from.SetSlot(fromSlot.X, fromSlot.Y, fromSlot.ItemId, fromSlot.Amount - 1))
            {
                equipment.ClearSlot(equipSlot.X, equipSlot.Y);
                return false;
            }

            return true;
        }

        private static bool MoveToEmpty(IItemContainer from, ItemMoveSlot fromSlot, IItemContainer to, ItemMoveSlot toSlot)
        {
            if (!to.SetSlot(toSlot.X, toSlot.Y, fromSlot.ItemId, fromSlot.Amount))
                return false;

            if (!from.ClearSlot(fromSlot.X, fromSlot.Y))
            {
                to.ClearSlot(toSlot.X, toSlot.Y);
                return false;
            }

            return true;
        }

        /// <summary>클릭한 아이템을 빠른 이동 규칙이 고른 보관함으로 옮긴다.</summary>
        public bool TryAutoMove(ItemContainerType fromType, int fromX, int fromY)
        {
            IItemContainer from = GetContainer(fromType);
            if (from == null || !from.IsValidSlot(fromX, fromY) || from.IsEmpty(fromX, fromY))
                return false;

            int itemId = from.GetItemId(fromX, fromY);

            if (!QuickMoveDestinationPolicy.TryChoose(fromType, itemId, IsUIOpen, out ItemContainerType toType))
                return false;

            bool moved = false;

            // 묶음에 일부만 들어가면 남은 수량을 다음 받을 칸으로 이어 보낸다. 장비는 한 번만 끼운다.
            while (TryMoveToContainer(fromType, fromX, fromY, toType))
            {
                moved = true;

                if (toType == ItemContainerType.Equipment || from.IsEmpty(fromX, fromY))
                    break;
            }

            return moved;
        }

        /// <summary>아이템을 목적지 보관함의 받을 칸으로 한 번 옮긴다. 묶음에 자리가 모자라면 들어간 만큼만 옮긴다.</summary>
        public bool TryMoveToContainer(ItemContainerType fromType, int fromX, int fromY, ItemContainerType toType)
        {
            IItemContainer from = GetContainer(fromType);
            IItemContainer to = GetContainer(toType);

            if (from == null || to == null || !from.IsValidSlot(fromX, fromY) || from.IsEmpty(fromX, fromY))
                return false;

            if (!TryPickReceivingSlot(to, from.GetItemId(fromX, fromY), out int toX, out int toY))
                return false;

            return TryMove(fromType, fromX, fromY, toType, toX, toY);
        }

        // 받을 칸은 장비창이면 부위에 맞는 칸, 그 밖에는 덜 찬 같은 묶음 다음 빈 칸이다.
        private static bool TryPickReceivingSlot(IItemContainer to, int itemId, out int x, out int y)
        {
            x = -1;
            y = -1;

            if (to.ContainerType == ItemContainerType.Equipment)
            {
                y = 0;
                return EquipmentSlotRule.TryFindSlot(itemId, out x);
            }

            int width = to.Width;
            var contents = new (int itemId, int amount)[width * to.Height];

            for (int i = 0; i < contents.Length; i++)
            {
                int slotX = i % width;
                int slotY = i / width;

                // 쓸 수 없는 칸은 다른 아이템이 가득 찬 칸으로 넘겨 고르지 않게 한다.
                contents[i] = to.IsValidSlot(slotX, slotY)
                    ? (to.GetItemId(slotX, slotY), to.GetAmount(slotX, slotY))
                    : (int.MaxValue, int.MaxValue);
            }

            int index = ReceivingSlotPicker.Pick(contents, itemId, GetStackLimit(itemId));
            if (index < 0)
                return false;

            x = index % width;
            y = index / width;
            return true;
        }

        /// <summary>해당 창이 열려 있는지 알려 주며 인벤토리는 늘 참이다.</summary>
        public bool IsUIOpen(ItemContainerType type)
        {
            if (type == ItemContainerType.Inventory) return true;

            return windows.TryGetValue(type, out UIPanel window) && window != null && window.IsOpen;
        }
    }
}
