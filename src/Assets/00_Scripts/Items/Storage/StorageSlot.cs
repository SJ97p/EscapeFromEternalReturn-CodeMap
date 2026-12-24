namespace HBDinosaur_ER_Project.StorageSystem
{
    /// <summary>보관함 한 칸의 위치와 아이템 번호, 수량을 담는다.</summary>
    public class StorageSlot
    {
        public int X { get; }
        public int Y { get; }
        public int ItemId { get; private set; } = -1;
        public int Amount { get; private set; }

        public bool IsEmpty => ItemId < 0 || Amount <= 0;

        public StorageSlot(int x, int y)
        {
            X = x;
            Y = y;
        }

        /// <summary>칸의 아이템과 수량을 빈 상태로 되돌린다. 바뀜 알림이 나가도록 보관함을 거쳐 부른다.</summary>
        public void Clear()
        {
            ItemId = -1;
            Amount = 0;
        }

        /// <summary>아이템과 수량을 넣으며 잘못된 값이면 칸을 비운다. 바뀜 알림이 나가도록 보관함을 거쳐 부른다.</summary>
        public void SetItem(int itemId, int amount)
        {
            if (itemId < 0 || amount <= 0)
            {
                Clear();
                return;
            }

            ItemId = itemId;
            Amount = amount;
        }
    }
}
