using System.Collections.Generic;
using System.Linq;
using HBDinosaur_ER_Project.Core;
using HBDinosaur_ER_Project.Database;
using UnityEngine;
using UnityEngine.AI;

namespace HBDinosaur_ER_Project.Monster
{
    /// <summary>생성 정보에 맞는 몬스터를 꺼내 배치하고 초기화한다.</summary>
    public class MonsterSpawner : MonoBehaviour
    {
        /// <summary>위치 목록의 몬스터를 배치해 지정한 부모 아래에 두고 목록을 준다.</summary>
        public List<GameObject> Spawn(List<MonsterSpawnPointData> spawnPoints, Transform parent)
        {
            List<GameObject> result = new();

            foreach (var spawnPoint in spawnPoints)
            {
                GameObject monster = SpawnOne(spawnPoint);
                if (monster == null)
                    continue;

                monster.transform.SetParent(parent, true);
                result.Add(monster);
            }

            return result;
        }

        private GameObject SpawnOne(MonsterSpawnPointData spawnPoint)
        {
            var monsterData = GameDataStore.Instance.MonsterDatabase.monsters
        .FirstOrDefault(x => x.Type == spawnPoint.MonsterType);

            if (monsterData == null)
            {
                Debug.LogError($"MonsterType {spawnPoint.MonsterType} not found.");
                return null;
            }

            GameObject monsterObj = PoolManager.Instance.Get(monsterData.Prefab);


            if (!monsterObj.TryGetComponent<MonsterController>(out var controller))
            {
                Debug.Log("monsterObj에 MonsterController가 없습니다.");
                monsterObj.transform.SetPositionAndRotation(spawnPoint.Position, spawnPoint.Rotation);
                return monsterObj;
            }
            controller.InitializeData(spawnPoint);

            return monsterObj;
        }
    }
}
