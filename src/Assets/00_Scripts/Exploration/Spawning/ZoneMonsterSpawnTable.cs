using System.Collections.Generic;
using HBDinosaur_ER_Project.Database;
using HBDinosaur_ER_Project.ZoneSystem;
using UnityEngine;

namespace HBDinosaur_ER_Project.ZoneSystem
{
    /// <summary>한 구역에서 나올 몬스터 종류와 가중치를 담는다.</summary>
    [CreateAssetMenu(fileName = "ZoneMonsterSpawnTable", menuName = "Game/Zone/Monster Spawn Table")]
    public class ZoneMonsterSpawnTable : ScriptableObject
    {
        //public Region Region;
        public List<MonsterSpawnWeight> Weights = new();
    }
}
