using HBDinosaur_ER_Project.StorageSystem;
using HBDinosaur_ER_Project.UI.DragDrop;

namespace HBDinosaur_ER_Project.InventoryRewrite
{
    /// <summary>보관함 하나를 감싸 칸 읽기와 쓰기, 끌어 놓기, 클릭을 공통 보관함 방식으로 다루는 바탕이다.</summary>
    public abstract class StorageItemContainer : IItemContainer
    {
        private readonly Storage storage;

        /// <summary>이 보관함의 종류. 감싼 쪽이 정한다.</summary>
        public abstract ItemContainerType ContainerType { get; }

        /// <summary>보관함의 가로 칸 수.</summary>
        public int Width => storage != null ? storage.Width : 0;

        /// <summary>보관함의 세로 칸 수.</summary>
        public int Height => storage != null ? storage.Height : 0;

        protected StorageItemContainer(Storage storage)
        {
            this.storage = storage;
        }

        /// <summary>해당 위치가 보관함 범위 안인지 알려 준다.</summary>
        public bool IsValidSlot(int x, int y)
        {
            return storage != null && storage.IsValidPosition(x, y);
        }

        /// <summary>해당 칸이 비었는지 알려 주며 범위 밖도 빈 칸으로 본다.</summary>
        public bool IsEmpty(int x, int y)
        {
            StorageSlot slot = GetSlot(x, y);
            return slot == null || slot.IsEmpty;
        }

        /// <summary>칸의 아이템 번호를 주고 비었으면 -1을 준다.</summary>
        public int GetItemId(int x, int y)
        {
            StorageSlot slot = GetSlot(x, y);
            if (slot == null || slot.IsEmpty) return -1;
            return slot.ItemId;
        }

        /// <summary>칸의 아이템 수량을 주고 비었으면 0을 준다.</summary>
        public int GetAmount(int x, int y)
        {
            StorageSlot slot = GetSlot(x, y);
            if (slot == null || slot.IsEmpty) return 0;
            return slot.Amount;
        }

        /// <summary>칸에 아이템과 수량을 넣으며 범위 밖이면 거짓을 준다.</summary>
        public bool SetSlot(int x, int y, int itemId, int amount)
        {
            if (!IsValidSlot(x, y)) return false;

            storage.SetItem(x, y, itemId, amount);
            return true;
        }

        /// <summary>칸의 아이템을 비우며 범위 밖이면 거짓을 준다.</summary>
        public bool ClearSlot(int x, int y)
        {
            if (!IsValidSlot(x, y)) return false;

            storage.ClearSlot(x, y);
            return true;
        }

        /// <summary>끌어온 아이템을 이 칸에 놓을 수 있는지 알려 준다.</summary>
        public bool CanDrop(UIDragPayload payload, int toX, int toY)
        {
            if (!IsValidSlot(toX, toY)) return false;

            return UIItemMoveManager.Instance.CanMove(
                payload.ContainerType, payload.X, payload.Y,
                ContainerType, toX, toY);
        }

        /// <summary>끌어온 아이템을 이 칸으로 옮긴다.</summary>
        public bool HandleDrop(UIDragPayload payload, int toX, int toY)
        {
            if (!IsValidSlot(toX, toY)) return false;

            return UIItemMoveManager.Instance.TryMove(
                payload.ContainerType, payload.X, payload.Y,
                ContainerType, toX, toY);
        }

        /// <summary>클릭한 아이템을 빠른 이동 규칙에 따라 다른 보관함으로 보낸다.</summary>
        public virtual bool HandleClick(int x, int y)
        {
            return UIItemMoveManager.Instance.TryAutoMove(ContainerType, x, y);
        }

        private StorageSlot GetSlot(int x, int y)
        {
            return storage != null ? storage.GetSlot(x, y) : null;
        }
    }
}
