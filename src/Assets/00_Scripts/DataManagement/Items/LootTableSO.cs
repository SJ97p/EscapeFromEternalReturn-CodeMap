using System.Collections.Generic;
using HBDinosaur_ER_Project.ItemLogic;
using UnityEngine;

namespace HBDinosaur_ER_Project.StorageSystem
{
    /// <summary>상자 종류와 그 상자에서 나올 수 있는 전리품 후보 목록을 담는다.</summary>
    [CreateAssetMenu(
        fileName = "LootTable",
        menuName = "HBDinosaur/Loot/Loot Table"
    )]
    public class LootTableSO : ScriptableObject
    {
        [SerializeField] private ContainerType containerType;
        [SerializeField] private LootEntry[] entries;

        public ContainerType ContainerType => containerType;
        public IReadOnlyList<LootEntry> Entries => entries;
    }
}
