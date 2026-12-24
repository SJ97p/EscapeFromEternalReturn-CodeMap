using HBDinosaur_ER_Project.Core;
using HBDinosaur_ER_Project.Database;
using UnityEngine;

namespace HBDinosaur_ER_Project.Monster
{
    /// <summary>생성 정보에 맞는 몬스터를 풀에서 꺼내 자리에 세운다.</summary>
    public static class MonsterPlacement
    {
        /// <summary>종류에 맞는 몬스터를 풀에서 꺼내 부모 아래 생성 자리에 놓고 처음 상태로 만든다. 꺼내지 못하면 null을 준다.</summary>
        public static GameObject Place(MonsterSpawnPointData spawnPoint, Transform parent)
        {
            MonsterEntry entry = GameDataStore.Instance.MonsterDatabase.Find(spawnPoint.MonsterType);
            if (entry == null || entry.Prefab == null)
            {
                Debug.LogError($"MonsterType {spawnPoint.MonsterType} not found.");
                return null;
            }

            // 풀에 등록되지 않은 프리팹이면 풀이 오류를 남기고 null을 준다.
            GameObject monster = PoolManager.Instance.Get(entry.Prefab);
            if (monster == null)
                return null;

            monster.transform.SetParent(parent, true);

            if (monster.TryGetComponent(out MonsterController controller))
                controller.InitializeData(spawnPoint);
            else
                monster.transform.SetPositionAndRotation(spawnPoint.Position, spawnPoint.Rotation);

            return monster;
        }
    }
}
