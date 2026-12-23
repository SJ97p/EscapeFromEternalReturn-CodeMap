using System;
using UnityEngine;
using HBDinosaur_ER_Project.Monster;

namespace HBDinosaur_ER_Project.ZoneSystem
{
    /// <summary>몬스터 종류와 뽑힐 가중치를 짝지어 담는다.</summary>
    [Serializable]
    public class MonsterSpawnWeight
    {
        public MonsterType MonsterType;
        [Min(0)] public int Weight = 1;
    }
}
