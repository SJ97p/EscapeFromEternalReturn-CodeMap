using HBDinosaur_ER_Project.StorageSystem;
using HBDinosaur_ER_Project.UI.DragDrop;
using HBDinosaur_ER_Project.InventoryView;

namespace HBDinosaur_ER_Project.InventoryRewrite
{
    /// <summary>열어 본 상자의 보관함을 공통 보관함 방식으로 다룬다.</summary>
    public class TargetInventoryContainerAdapter : IItemContainer
    {
        private readonly Storage storage;
        private readonly TargetInventoryHud hud;

        public ItemContainerType ContainerType => ItemContainerType.Loot;
        public int Width => storage != null ? storage.Width : 0;
        public int Height => storage != null ? storage.Height : 0;

        public TargetInventoryContainerAdapter(Storage storage, TargetInventoryHud hud, int width, int height)
        {
            this.storage = storage;
            this.hud = hud;
        }

        /// <summary>해당 위치가 상자 범위 안인지 알려 준다.</summary>
        public bool IsValidSlot(int x, int y)
        {
            return storage != null && storage.IsValidPosition(x, y);
        }

        /// <summary>해당 상자 칸이 비었는지 알려 준다.</summary>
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

        /// <summary>상자 칸에 아이템 번호와 수량을 써넣는다.</summary>
        public bool SetSlot(int x, int y, int itemId, int amount)
        {
            if (!storage.IsValidPosition(x, y)) return false;

            var slot = storage.GetSlot(x, y);
            if (slot == null) return false;

            slot.ItemId = itemId;
            slot.Amount = amount;
            return true;
        }

        /// <summary>해당 상자 칸의 아이템을 비운다.</summary>
        public bool ClearSlot(int x, int y)
        {
            if (!storage.IsValidPosition(x, y)) return false;

            var slot = storage.GetSlot(x, y);
            if (slot == null) return false;

            slot.ItemId = -1;
            slot.Amount = 0;
            return true;
        }

        /// <summary>끌어온 아이템을 이 상자 칸에 놓을 수 있는지 알려 준다.</summary>
        public bool CanDrop(UIDragPayload payload, int toX, int toY)
        {
            if (!storage.IsValidPosition(toX, toY)) return false;

            return UIItemMoveManager.Instance.CanMove(
                payload.ContainerType, payload.X, payload.Y,
                ContainerType, toX, toY);
        }

        /// <summary>끌어온 아이템을 이 상자 칸으로 옮긴다.</summary>
        public bool HandleDrop(UIDragPayload payload, int toX, int toY)
        {
            if (!storage.IsValidPosition(toX, toY)) return false;

            return UIItemMoveManager.Instance.TryMove(
                payload.ContainerType, payload.X, payload.Y,
                ContainerType, toX, toY);
        }

        /// <summary>클릭한 상자 아이템을 인벤토리로 보낸다.</summary>
        public bool HandleClick(int x, int y)
        {
            return UIItemMoveManager.Instance.TryAutoMove(ContainerType, x, y);
        }

        /// <summary>상자 화면의 모든 칸을 다시 그린다.</summary>
        public void RefreshUI()
        {
            hud.RefreshAll();
        }
    }
}
