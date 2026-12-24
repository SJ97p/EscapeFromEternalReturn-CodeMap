using System;
using System.Collections.Generic;
using UnityEngine;
using HBDinosaur_ER_Project.ItemLogic;
using HBDinosaur_ER_Project.ItemData;

namespace HBDinosaur_ER_Project.StorageSystem
{
    /// <summary>상자 종류에 맞는 전리품 표를 찾아 내용물을 뽑아 준다.</summary>
    public class LootRuntime : MonoBehaviour
    {
        /// <summary>상자 종류에 맞춰 전리품을 새로 뽑아 주고, 맞는 표가 없으면 빈 목록을 준다.</summary>
        public List<LootDrop> GetLootEntries(ContainerType containerType)
        {
            LootTableSO lootTable = Array.Find(
                ItemDatabase.Instance.lootTables,
                table => table.ContainerType == containerType
            );

            if (lootTable == null)
                return new List<LootDrop>();

            return LootRoll.Roll(lootTable.Entries, () => UnityEngine.Random.value);
        }
    }
}
