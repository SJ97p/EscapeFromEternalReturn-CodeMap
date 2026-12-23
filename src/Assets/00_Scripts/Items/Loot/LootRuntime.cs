using System;
using UnityEngine;
using HBDinosaur_ER_Project.ItemLogic;
using HBDinosaur_ER_Project.ItemData;

namespace HBDinosaur_ER_Project.StorageSystem
{
    /// <summary>상자 종류의 전리품 표에서 내용물을 뽑아 보관한다.</summary>
    public class LootRuntime : MonoBehaviour
    {
        [SerializeField] private LootEntry[] lootEntries;
        private LootTableSO[] lootTables;

        /// <summary>상자 종류에 맞는 표로 전리품을 뽑고 표가 없으면 비운다.</summary>
        public void InitializeLoot(ContainerType containerType)
        {
            lootTables = ItemDatabase.Instance.lootTables;

            LootTableSO lootTable = Array.Find(
                lootTables,
                table => table.ContainerType == containerType
            );

            if (lootTable == null)
            {
                lootEntries = Array.Empty<LootEntry>();
                return;
            }

            lootEntries = lootTable.Roll();
        }

        /// <summary>마지막으로 뽑아 둔 전리품 목록을 준다.</summary>
        public LootEntry[] GetLootEntries()
        {
            return lootEntries;
        }

        /// <summary>상자 종류에 맞춰 전리품을 새로 뽑아 준다.</summary>
        public LootEntry[] GetLootEntries(ContainerType containerType)
        {
            InitializeLoot(containerType);
            return lootEntries;
        }
    }
}
