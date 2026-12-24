using System.Collections.Generic;
using HBDinosaur_ER_Project.Core.Sampling;
using HBDinosaur_ER_Project.Monster;
using HBDinosaur_ER_Project.ZoneSystem;
using UnityEngine;

namespace HBDinosaur_ER_Project.Database
{
    /// <summary>가중치로 몬스터 종류를 골라 표시 좌우 두 곳의 생성 정보를 만든다.</summary>
    public class MonsterSpawnPoint : MonoBehaviour
    {
        [Header("Type")]
        [SerializeField] private MonsterType _monsterType;
        [SerializeField] private Region region;
        [SerializeField] private ZoneMonsterSpawnTable _spawnTable;

        public List<MonsterSpawnPointData> _monsterSpawnPoints = new();
        public MonsterSpawnPointData monsterData;
        public ItemContainerSpawnPointData itemBoxData;

        /// <summary>가중치로 몬스터 종류를 골라 생성 정보 두 개를 만들고 표시를 끈다. 표가 비어 있으면 표시에 정해 둔 종류를 쓴다.</summary>
        public void Init(ZoneMonsterSpawnTable spawnTable)
        {
            _spawnTable = spawnTable;
            _monsterType = PickMonsterType(spawnTable != null ? spawnTable.Weights : null, _monsterType);
            SpawnMonsterByType(_monsterType);
            gameObject.SetActive(false);
        }
        /// <summary>몬스터를 만들지는 않고 표시 좌우에 둘 생성 정보 두 개로 목록을 새로 채운다.</summary>
        public void SpawnMonsterByType(MonsterType monsterType)
        {
            _monsterType = monsterType;

            Vector3 center = transform.position;
            Vector3 leftPos = center + Vector3.left * 1f;
            Vector3 rightPos = center + Vector3.right * 1f;

            _monsterSpawnPoints.Clear();

            _monsterSpawnPoints.Add(new MonsterSpawnPointData(
                monsterType,
                region,
                leftPos,
                transform.rotation,
                transform.localScale
            ));

            _monsterSpawnPoints.Add(new MonsterSpawnPointData(
                monsterType,
                region,
                rightPos,
                transform.rotation,
                transform.localScale
            ));
        }

        private static MonsterType PickMonsterType(List<MonsterSpawnWeight> weights, MonsterType fallback)
        {
            if (weights == null || weights.Count == 0)
            {
                Debug.LogWarning("MonsterSpawnPoint : 가중치 표가 비어 있습니다.");
                return fallback;
            }

            List<int> values = new List<int>(weights.Count);
            foreach (MonsterSpawnWeight entry in weights)
                values.Add(entry.Weight);

            int index = WeightedPick.Index(values, Random.value);
            if (index < 0)
            {
                Debug.LogWarning("MonsterSpawner : totalWeight가 0 이하입니다.");
                return weights[0].MonsterType;
            }

            return weights[index].MonsterType;
        }
    }

}
