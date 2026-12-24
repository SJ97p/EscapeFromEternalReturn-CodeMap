using HBDinosaur_ER_Project.StorageSystem;
using HBDinosaur_ER_Project.ItemData;

namespace HBDinosaur_ER_Project.InventoryRewrite
{
    /// <summary>플레이어 인벤토리를 공통 보관함 방식으로 다룬다.</summary>
    public class InventoryContainerAdapter : StorageItemContainer
    {
        public override ItemContainerType ContainerType => ItemContainerType.Inventory;

        public InventoryContainerAdapter(Storage storage) : base(storage)
        {
        }

        /// <summary>소모품은 먼저 사용해 보고, 안 되면 다른 보관함으로 옮긴다.</summary>
        public override bool HandleClick(int x, int y)
        {
            if (IsConsumable(x, y) && UIItemUseManager.Instance.TryUse(ContainerType, x, y))
                return true;

            return base.HandleClick(x, y);
        }

        private bool IsConsumable(int x, int y)
        {
            if (IsEmpty(x, y))
                return false;

            var itemData = ItemDatabase.Instance.GetItemByID(GetItemId(x, y));
            return itemData.HasValue && itemData.Value.ItemType == ItemType.Consumable;
        }
    }
}
