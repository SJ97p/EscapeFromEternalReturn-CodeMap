using HBDinosaur_ER_Project.ItemData;
using HBDinosaur_ER_Project.Player;
using HBDinosaur_ER_Project.StorageSystem;
using HBDinosaur_ER_Project.UI.DragDrop;
using SingletonPattern_Scripts;

namespace HBDinosaur_ER_Project.InventoryRewrite
{
    /// <summary>인벤토리의 소모품 사용을 처리한다.</summary>
    public class UIItemUseManager : Singleton<UIItemUseManager>
    {
        /// <summary>체력이 덜 찼으면 소모품을 하나 써서 회복하고 성공 여부를 준다.</summary>
        public bool TryUse(ItemContainerType containerType, int x, int y)
        {
            if (containerType != ItemContainerType.Inventory)
                return false;

            IItemContainer container = UIItemMoveManager.Instance.GetContainer(containerType);
            if (container == null || container.IsEmpty(x, y))
                return false;

            int itemId = container.GetItemId(x, y);
            var itemData = ItemDatabase.Instance.GetItemByID(itemId);

            if (!itemData.HasValue)
                return false;

            PlayerStat playerStat = PlayerStat.Instance;
            if (playerStat == null)
                return false;

            if (!ConsumableUseRule.CanUse(itemData.Value.ItemType, playerStat.HP, playerStat.MaxHP))
                return false;

            playerStat.HP += itemData.Value.ConsumableData.HealAmount;

            int amount = container.GetAmount(x, y);
            if (amount <= 1)
                container.ClearSlot(x, y);
            else
                container.SetSlot(x, y, itemId, amount - 1);

            return true;
        }
    }
}
