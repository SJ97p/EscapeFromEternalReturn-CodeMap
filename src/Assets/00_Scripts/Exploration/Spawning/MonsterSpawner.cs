using System.Collections.Generic;
using HBDinosaur_ER_Project.Database;
using UnityEngine;

namespace HBDinosaur_ER_Project.Monster
{
    /// <summary>생성 정보 목록대로 몬스터를 꺼내 지정한 부모 아래에 세운다.</summary>
    public class MonsterSpawner : MonoBehaviour
    {
        /// <summary>위치 목록의 몬스터를 꺼내 지정한 부모 아래에 세운다. 꺼내지 못한 자리는 건너뛴다.</summary>
        public void Spawn(List<MonsterSpawnPointData> spawnPoints, Transform parent)
        {
            foreach (var spawnPoint in spawnPoints)
                MonsterPlacement.Place(spawnPoint, parent);
        }
    }
}
