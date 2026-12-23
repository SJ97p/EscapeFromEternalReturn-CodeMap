using System.Collections.Generic;
using HBDinosaur_ER_Project.ItemLogic;
using UnityEngine;

namespace HBDinosaur_ER_Project.StorageSystem
{
    /// <summary>상자 종류별 후보를 확률에 따라 뽑아 전리품을 정한다.</summary>
    [CreateAssetMenu(
        fileName = "LootTable",
        menuName = "HBDinosaur/Loot/Loot Table"
    )]
    public class LootTableSO : ScriptableObject
    {
        [SerializeField] private ContainerType containerType;
        [SerializeField] private LootEntry[] entries;

        public ContainerType ContainerType => containerType;

        /// <summary>후보마다 확률을 굴려 이번에 나온 아이템과 개수를 준다.</summary>
        public LootEntry[] Roll()
        {
            List<LootEntry> drops = new();

            foreach (LootEntry entry in entries)
            {
                float roll = Random.Range(0f, 100f);

                if (roll > entry.DropChance)
                {
                    continue;
                }

                int amount = entry.GetRandomAmount();

                drops.Add(new LootEntry(entry.itemId, amount));
            }

            return drops.ToArray();
        }
    }
}
