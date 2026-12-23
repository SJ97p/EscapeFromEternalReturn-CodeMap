using System;
using HBDinosaur_ER_Project.StorageSystem;

namespace HBDinosaur_ER_Project.InventoryRewrite
{
    /// <summary>클릭한 아이템을 어느 보관함으로 보낼지 열린 창과 아이템 종류로 정한다.</summary>
    public static class QuickMoveDestinationPolicy
    {
        /// <summary>보낼 보관함을 고른다. 받을 창이 열려 있지 않으면 false다.</summary>
        public static bool TryChoose(
            ItemContainerType from,
            int itemId,
            Func<ItemContainerType, bool> isWindowOpen,
            out ItemContainerType destination)
        {
            // 상자·창고·장비창에서 클릭한 아이템은 늘 인벤토리로 온다.
            destination = ItemContainerType.Inventory;
            if (from != ItemContainerType.Inventory)
                return true;

            if (isWindowOpen(ItemContainerType.Loot))
            {
                destination = ItemContainerType.Loot;
                return true;
            }

            if (isWindowOpen(ItemContainerType.Storage))
            {
                destination = ItemContainerType.Storage;
                return true;
            }

            destination = ItemContainerType.Equipment;
            return isWindowOpen(ItemContainerType.Equipment) && EquipmentSlotRule.IsEquippable(itemId);
        }

        /// <summary>목적지의 찬 칸에도 놓을 수 있는지 답한다. 장비창만 끼고 있던 장비와 맞바꾼다.</summary>
        public static bool CanReplaceItemIn(ItemContainerType destination)
        {
            return destination == ItemContainerType.Equipment;
        }
    }
}
