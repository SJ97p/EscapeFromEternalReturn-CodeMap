using HBDinosaur_ER_Project.StorageSystem;
using HBDinosaur_ER_Project.ItemData;
using HBDinosaur_ER_Project.UI.DragDrop;

namespace HBDinosaur_ER_Project.InventoryRewrite
{
    /// <summary>플레이어 인벤토리를 공통 보관함 방식으로 다룬다.</summary>
    public class InventoryContainerAdapter : IItemContainer
    {
        private readonly PlayerInventoryHud hud;
        private readonly Storage storage;

        public ItemContainerType ContainerType => ItemContainerType.Inventory;
        public int Width => storage != null ? storage.Width : 0;
        public int Height => storage != null ? storage.Height : 0;

        public InventoryContainerAdapter(Storage storage, PlayerInventoryHud hud)
        {
            this.storage = storage;
            this.hud = hud;
        }

        /// <summary>해당 위치가 인벤토리 범위 안인지 알려 준다.</summary>
        public bool IsValidSlot(int x, int y)
        {
            return storage != null && storage.IsValidPosition(x, y);
        }

        /// <summary>해당 칸이 비었는지 알려 준다.</summary>
        public bool IsEmpty(int x, int y)
        {
            var slot = storage.GetSlot(x, y);
            return slot == null || slot.IsEmpty;
        }

        /// <summary>칸의 아이템 번호를 주고 비었으면 -1을 준다.</summary>
        public int GetItemId(int x, int y)
        {
            var slot = storage.GetSlot(x, y);
            if (slot == null || slot.IsEmpty) return -1;
            return slot.ItemId;
        }

        /// <summary>칸의 아이템 수량을 주고 비었으면 0을 준다.</summary>
        public int GetAmount(int x, int y)
        {
            var slot = storage.GetSlot(x, y);
            if (slot == null || slot.IsEmpty) return 0;
            return slot.Amount;
        }

        /// <summary>인벤토리 칸에 아이템과 수량을 넣는다.</summary>
        public bool SetSlot(int x, int y, int itemId, int amount)
        {
            if (!storage.IsValidPosition(x, y)) return false;

            storage.SetItem(x, y, itemId, amount);
            return true;
        }

        /// <summary>해당 인벤토리 칸의 아이템을 비운다.</summary>
        public bool ClearSlot(int x, int y)
        {
            if (!storage.IsValidPosition(x, y)) return false;

            storage.ClearSlot(x, y);
            return true;
        }

        /// <summary>끌어온 아이템을 이 칸에 놓을 수 있는지 알려 준다.</summary>
        public bool CanDrop(UIDragPayload payload, int toX, int toY)
        {
            if (!storage.IsValidPosition(toX, toY)) return false;

            return UIItemMoveManager.Instance.CanMove(
                payload.ContainerType, payload.X, payload.Y,
                ContainerType, toX, toY);
        }

        /// <summary>끌어온 아이템을 이 인벤토리 칸으로 옮긴다.</summary>
        public bool HandleDrop(UIDragPayload payload, int toX, int toY)
        {
            if (!storage.IsValidPosition(toX, toY)) return false;

            return UIItemMoveManager.Instance.TryMove(
                payload.ContainerType, payload.X, payload.Y,
                ContainerType, toX, toY);
        }

        /// <summary>소모품은 먼저 사용해 보고, 안 되면 다른 보관함으로 옮긴다.</summary>
        public bool HandleClick(int x, int y)
        {
            if (IsConsumable(x, y) && UIItemUseManager.Instance.TryUse(ContainerType, x, y))
                return true;

            return UIItemMoveManager.Instance.TryAutoMove(ContainerType, x, y);
        }

        private bool IsConsumable(int x, int y)
        {
            if (storage == null || !storage.IsValidPosition(x, y))
                return false;

            var slot = storage.GetSlot(x, y);
            if (slot == null || slot.IsEmpty)
                return false;

            var itemData = ItemDatabase.Instance.GetItemByID(slot.ItemId);
            return itemData.HasValue && itemData.Value.ItemType == ItemType.Consumable;
        }

        /// <summary>인벤토리의 모든 칸을 다시 그린다.</summary>
        public void RefreshUI()
        {
            hud.RefreshAll();
        }
    }
}
