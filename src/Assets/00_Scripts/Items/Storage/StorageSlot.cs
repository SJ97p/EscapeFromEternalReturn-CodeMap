using UnityEngine;
using HBDinosaur_ER_Project.ItemData;

namespace HBDinosaur_ER_Project.StorageSystem
{
    /// <summary>보관함 한 칸의 위치와 아이템 번호, 수량을 담는다.</summary>
    public class StorageSlot 
    {
        public int X;
        public int Y;
        public int ItemId = -1;
        public int Amount;

        public bool IsEmpty => ItemId < 0 || Amount <= 0;

        /// <summary>칸의 아이템과 수량을 빈 상태로 되돌린다.</summary>
        public void Clear()
        {
            ItemId = -1;
            Amount = 0;
        }

        /// <summary>아이템과 수량을 넣으며 잘못된 값이면 칸을 비운다.</summary>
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
