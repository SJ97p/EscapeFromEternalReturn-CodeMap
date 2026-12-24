using System;
using HBDinosaur_ER_Project.ItemData;

namespace HBDinosaur_ER_Project.InventoryRewrite
{
    /// <summary>장비창의 각 칸이 어떤 부위의 장비를 받는지 정한다.</summary>
    public static class EquipmentSlotRule
    {
        // 순서가 곧 칸 번호이며, 저장된 장비의 X 좌표와도 같다.
        private static readonly EquipmentSlotType[] slotOrder =
        {
            EquipmentSlotType.HELMET,
            EquipmentSlotType.ACCESSORY,
            EquipmentSlotType.ARMOR,
            EquipmentSlotType.WEAPON,
            EquipmentSlotType.SHOES
        };

        /// <summary>장비창의 칸 수. 장비 보관함과 장비창 화면이 이 수로 칸을 만든다.</summary>
        public static int SlotCount => slotOrder.Length;

        /// <summary>아이템이 장비인지 확인한다.</summary>
        public static bool IsEquippable(int itemId)
        {
            if (itemId < 0) return false;

            var itemData = ItemDatabase.Instance.GetItemByID(itemId);
            return itemData.HasValue && itemData.Value.IsEquippable;
        }

        /// <summary>아이템을 그 칸에 낄 수 있는지 확인한다.</summary>
        public static bool CanEquip(int itemId, int slotIndex)
        {
            return TryFindSlot(itemId, out int matchingSlot) && matchingSlot == slotIndex;
        }

        /// <summary>아이템의 부위에 맞는 칸 번호를 찾는다.</summary>
        public static bool TryFindSlot(int itemId, out int slotIndex)
        {
            slotIndex = -1;
            if (itemId < 0) return false;

            var itemData = ItemDatabase.Instance.GetItemByID(itemId);
            if (!itemData.HasValue) return false;

            slotIndex = Array.IndexOf(slotOrder, itemData.Value.EquipmentData.EquipmentSlotType);
            return slotIndex >= 0;
        }
    }
}
