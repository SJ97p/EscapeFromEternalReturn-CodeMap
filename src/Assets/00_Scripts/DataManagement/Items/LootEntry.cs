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

        // 에셋에 저장된 칸이라 남겨 둔다. 굴린 개수는 여기에 쓰지 않는다.
        public int amount;
    }
}
