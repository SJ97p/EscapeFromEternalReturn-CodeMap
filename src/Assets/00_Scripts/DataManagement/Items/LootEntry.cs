using UnityEngine;

namespace HBDinosaur_ER_Project.StorageSystem
{
    /// <summary>전리품 후보 하나의 아이템, 나올 확률, 개수 범위를 담는다.</summary>
    [System.Serializable]
    public class LootEntry
    {
        public int itemId;

        [Range(0f, 100f)]
        public float DropChance;

        public int MinAmount = 1;
        public int MaxAmount = 1;

        public int amount;

        public LootEntry()
        {
        }

        public LootEntry(int itemId, int amount)
        {
            this.itemId = itemId;
            this.amount = amount;

            DropChance = 100f;
            MinAmount = amount;
            MaxAmount = amount;
        }

        /// <summary>최소와 최대를 포함한 범위에서 개수를 무작위로 준다.</summary>
        public int GetRandomAmount()
        {
            return Random.Range(MinAmount, MaxAmount + 1);
        }
    }
}
