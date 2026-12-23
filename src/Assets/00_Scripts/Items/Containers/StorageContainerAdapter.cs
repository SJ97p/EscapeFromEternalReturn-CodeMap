using HBDinosaur_ER_Project.UI.DragDrop;
using HBDinosaur_ER_Project.InventoryRewrite;

namespace HBDinosaur_ER_Project.StorageSystem
{
    /// <summary>창고를 공통 보관함 방식으로 다룬다.</summary>
    public class StorageContainerAdapter : IItemContainer
    {
        private readonly Storage storage;
        private readonly StoragePanelUI panelUI;

        public ItemContainerType ContainerType => ItemContainerType.Storage;
        public int Width => storage != null ? storage.Width : 0;
        public int Height => storage != null ? storage.Height : 0;

        public StorageContainerAdapter(Storage storage, StoragePanelUI panelUI)
        {
            this.storage = storage;
            this.panelUI = panelUI;
        }

        /// <summary>해당 위치가 창고 범위 안인지 알려 준다.</summary>
        public bool IsValidSlot(int x, int y) => storage.IsValidPosition(x, y);

        /// <summary>해당 창고 칸이 비었는지 알려 준다.</summary>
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

        /// <summary>창고 칸에 아이템과 수량을 넣는다.</summary>
        public bool SetSlot(int x, int y, int itemId, int amount)
        {
            if (!storage.IsValidPosition(x, y)) return false;

            storage.SetItem(x, y, itemId, amount);
            return true;
        }

        /// <summary>해당 창고 칸의 아이템을 비운다.</summary>
        public bool ClearSlot(int x, int y)
        {
            if (!storage.IsValidPosition(x, y)) return false;

            storage.ClearSlot(x, y);
            return true;
        }

        /// <summary>끌어온 아이템을 이 창고 칸에 놓을 수 있는지 알려 준다.</summary>
        public bool CanDrop(UIDragPayload payload, int toX, int toY)
        {
            if (!storage.IsValidPosition(toX, toY)) return false;
            return UIItemMoveManager.Instance.CanMove(payload.ContainerType, payload.X, payload.Y, ContainerType, toX, toY);
        }

        /// <summary>끌어온 아이템을 이 창고 칸으로 옮긴다.</summary>
        public bool HandleDrop(UIDragPayload payload, int toX, int toY)
        {
            if (!storage.IsValidPosition(toX, toY)) return false;
            return UIItemMoveManager.Instance.TryMove(payload.ContainerType, payload.X, payload.Y, ContainerType, toX, toY);
        }

        /// <summary>창고 화면의 모든 칸을 다시 그린다.</summary>
        public void RefreshUI()
        {
            panelUI.RefreshAll();
        }

        /// <summary>클릭한 창고 아이템을 인벤토리로 보낸다.</summary>
        public bool HandleClick(int x, int y)
        {
            return UIItemMoveManager.Instance.TryAutoMove(ContainerType, x, y);
        }
    }
}
