using System.Collections.Generic;
using HBDinosaur_ER_Project.StorageSystem;
using HBDinosaur_ER_Project.UI.DragDrop;
using HBDinosaur_ER_Project.ItemData;
using HBDinosaur_ER_Project.InventoryView;
using UnityEngine;

namespace HBDinosaur_ER_Project.InventoryRewrite
{
    /// <summary>장비 보관함을 공통 방식으로 다루며 장착 능력치를 반영한다.</summary>
    public class EquipmentAdapter : IItemContainer
    {
        private readonly Storage storage;
        private readonly EquipmentHud hud;
        private readonly EquipmentStatApplier statApplier = new();

        public ItemContainerType ContainerType => ItemContainerType.Equipment;
        public int Width => storage != null ? storage.Width : 0;
        public int Height => storage != null ? storage.Height : 0;

        public EquipmentAdapter(Storage storage, EquipmentHud hud)
        {
            this.storage = storage;
            this.hud = hud;
        }

        /// <summary>장비창 첫 줄 안의 올바른 칸인지 알려 준다.</summary>
        public bool IsValidSlot(int x, int y)
        {
            if (storage == null) return false;
            if (y != 0) return false;

            return storage.IsValidPosition(x, y);
        }

        /// <summary>칸이 비었거나 잘못된 위치면 참을 준다.</summary>
        public bool IsEmpty(int x, int y)
        {
            if (!IsValidSlot(x, y)) return true;

            var slot = storage.GetSlot(x, y);
            return slot == null || slot.IsEmpty;
        }

        /// <summary>칸의 장비 번호를 주고 없으면 -1을 준다.</summary>
        public int GetItemId(int x, int y)
        {
            if (!IsValidSlot(x, y)) return -1;

            var slot = storage.GetSlot(x, y);
            if (slot == null || slot.IsEmpty) return -1;

            return slot.ItemId;
        }

        /// <summary>칸에 장비가 있으면 1, 없으면 0을 준다.</summary>
        public int GetAmount(int x, int y)
        {
            if (!IsValidSlot(x, y)) return 0;

            var slot = storage.GetSlot(x, y);
            if (slot == null || slot.IsEmpty) return 0;

            return 1;
        }

        // 🛠️ storage.SetItem 및 ClearSlot을 직접 사용하도록 수정
        /// <summary>부위가 맞으면 장비를 끼우거나 빼고 플레이어 능력치를 바꾼다.</summary>
        public bool SetSlot(int x, int y, int itemId, int amount)
        {
            if (!IsValidSlot(x, y)) return false;

            // 아이템 ID가 유효하지 않거나 개수가 0 이하인 경우 -> 장비 해제(Clear)
            if (itemId < 0 || amount <= 0)
            {
                int oldId = GetItemId(x, y);
                storage.ClearSlot(x, y);
                statApplier.Replace(oldId, -1);
                return true;
            }

            // ⭐️ 중요: 구조체(Struct) 형태라면 .HasValue 체크를 확실히 해야 합니다.
            var itemData = ItemDatabase.Instance.GetItemByID(itemId);
            if (!itemData.HasValue) return false;

            // ⭐️ 부위 검증 실패 시 절대 등록되면 안 됨
            if (!EquipmentSlotRule.CanEquip(itemId, x))
            {
                Debug.LogWarning($"[EquipmentAdapter] {itemId}번 아이템은 ({x},{y}) 슬롯에 장착할 수 없습니다!");
                return false;
            }

            int oldItemId = GetItemId(x, y);

            // 원본 데이터에 장착
            storage.SetItem(x, y, itemId, 1);
            statApplier.Replace(oldItemId, itemId);
            return true;
        }

        // 🛠️ storage.ClearSlot을 직접 사용하도록 수정
        /// <summary>칸의 장비를 지우고 그 능력치를 플레이어에게서 뺀다.</summary>
        public bool ClearSlot(int x, int y)
        {
            if (!IsValidSlot(x, y)) return false;

            int oldItemId = GetItemId(x, y);

            // 원본 데이터 직접 지우기
            storage.ClearSlot(x, y);

            statApplier.Replace(oldItemId, -1);
            return true;
        }

        /// <summary>놓은 칸과 상관없이 부위에 맞는 장비 칸으로 옮길 수 있는지 알려 준다.</summary>
        public bool CanDrop(UIDragPayload payload, int toX, int toY)
        {
            var fromContainer = UIItemMoveManager.Instance.GetContainer(payload.ContainerType);
            if (fromContainer == null) return false;

            int itemId = fromContainer.GetItemId(payload.X, payload.Y);
            if (!EquipmentSlotRule.TryFindSlot(itemId, out int equipX))
                return false;

            return UIItemMoveManager.Instance.CanMove(
                payload.ContainerType, payload.X, payload.Y,
                ContainerType, equipX, 0);
        }

        /// <summary>끌어온 장비를 부위에 맞는 칸에 끼운다.</summary>
        public bool HandleDrop(UIDragPayload payload, int toX, int toY)
        {
            var fromContainer = UIItemMoveManager.Instance.GetContainer(payload.ContainerType);
            if (fromContainer == null)
                return false;

            // 어느 칸에 놓아도 부위에 맞는 칸에 끼운다.
            int itemId = fromContainer.GetItemId(payload.X, payload.Y);
            if (!EquipmentSlotRule.TryFindSlot(itemId, out int equipX))
                return false;

            return UIItemMoveManager.Instance.TryMove(
                payload.ContainerType, payload.X, payload.Y,
                ContainerType, equipX, 0);
        }

        /// <summary>클릭한 장비를 빠른 이동 규칙에 따라 인벤토리로 보낸다.</summary>
        public bool HandleClick(int x, int y)
        {
            // 나 장비창인데, (x, y) 클릭되었으니 인벤토리로 보내줘 요청
            return UIItemMoveManager.Instance.TryAutoMove(ContainerType, x, y);
        }

        /// <summary>장비창을 처음 열 때 이미 끼고 있던 장비의 능력치를 플레이어에게 반영한다.</summary>
        public void ApplyInitialEquippedStats()
        {
            statApplier.ApplyAll(GetEquippedItemIds());
        }

        private IEnumerable<int> GetEquippedItemIds()
        {
            for (int x = 0; x < storage.Width; x++)
            {
                int itemId = GetItemId(x, 0);
                if (itemId >= 0)
                    yield return itemId;
            }
        }

        /// <summary>장비창의 모든 칸을 다시 그린다.</summary>
        public void RefreshUI()
        {
            hud.RefreshAll();
        }
    }
}
