using HBDinosaur_ER_Project.InventoryLogic;
using HBDinosaur_ER_Project.ItemData;
using HBDinosaur_ER_Project.InventoryLogic;
using UnityEngine;

namespace HBDinosaur_ER_Project.InventoryView
{
    /// <summary>장비창 한 부위의 버튼으로 끌어온 장비의 장착을 처리한다.</summary>
    public class EquipmentButton : InventoryButton
    {
        [SerializeField] private EquipmentSlotType slotType;

        public override InventoryOwnerType OwnerType => InventoryOwnerType.EQUIPMENT_INVEN;
        public EquipmentSlotType SlotType => slotType;

        private Equipment2 equipment;

        /// <summary>칸 번호와 장비 목록, 상위 인벤토리 화면을 연결한다.</summary>
        public void Init(int slotIndex, Equipment2 eq)
        {
            SlotIndex = slotIndex;
            equipment = eq;
            inventoryUI = GetComponentInParent<InventoryUI>();
        }

        /// <summary>상자 것이 아니고 부위가 맞는 장비인지 알려 준다.</summary>
        public override bool CanAcceptDrop(DragPayload payload)
        {
            if (payload.ownerType == InventoryOwnerType.TARGET_INVEN) return false;
            if (payload.item == null || !payload.item.data.IsEquippable) return false;
            return payload.item.data.EquipmentData.EquipmentSlotType == slotType;
        }

        /// <summary>인벤토리에서 끌어온 장비를 끼우고 기존 장비는 인벤토리에 넣는다.</summary>
        public override void OnReceiveDrop(DragPayload payload)
        {
            if (!CanAcceptDrop(payload)) return;

            var playerInventory = inventoryUI.PlayerInventory; // ★ Instance 대신 inventoryUI 필드

            switch (payload.ownerType)
            {
                case InventoryOwnerType.PLAYER_INVEN:
                    if (CurrentItem != null)
                    {
                        var prev = equipment.Unequip(SlotIndex);
                        if (prev != null) playerInventory.AddItem(prev);
                    }
                    var toEquip = playerInventory.TakeItem(payload.slotIndex);
                    if (toEquip != null) equipment.Equip(toEquip, SlotIndex);
                    break;

                case InventoryOwnerType.EQUIPMENT_INVEN:
                    break;
            }
        }
    }
}
