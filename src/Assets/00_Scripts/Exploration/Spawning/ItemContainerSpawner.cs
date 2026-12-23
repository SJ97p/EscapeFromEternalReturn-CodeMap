using System.Collections.Generic;
using HBDinosaur_ER_Project.Core;
using HBDinosaur_ER_Project.Database;
using UnityEngine;

namespace HBDinosaur_ER_Project.ItemLogic
{
    /// <summary>생성 정보대로 아이템 상자를 꺼내 배치하고 내용물을 준비시킨다.</summary>
    public class ItemContainerSpawner : MonoBehaviour
    {
        /// <summary>위치 목록대로 상자를 배치하고 만든 객체 목록을 준다.</summary>
        public List<GameObject> Spawn(List<ItemContainerSpawnPointData> spawnPoints, Transform parent)
        {
            List<GameObject> result = new();

            if (spawnPoints == null)
                return result;

            foreach (var spawnPoint in spawnPoints)
            {
                GameObject container = SpawnOne(spawnPoint, parent);

                if (container != null)
                    result.Add(container);
            }

            return result;
        }

        /// <summary>보관소에서 상자 하나를 꺼내 배치하고 초기화하며, 실패하면 null을 준다.</summary>
        public GameObject SpawnOne(ItemContainerSpawnPointData spawnPoint, Transform parent)
        {
            GameObject prefab = GameDataStore.Instance.ItemContainerPrefab;

            GameObject containerObj = PoolManager.Instance.Get(prefab);
            if (containerObj == null)
                return null;

            containerObj.transform.SetParent(parent, true);
            containerObj.transform.SetPositionAndRotation(spawnPoint.Position, spawnPoint.Rotation);
            containerObj.transform.localScale = spawnPoint.Scale;

            if (!containerObj.TryGetComponent(out LootContainer container))
            {
                Debug.LogWarning("[ItemContainerSpawner] Obj에 LootContainer 없습니다.", containerObj);
                return null;
            }

            container.Initialize(spawnPoint);

            return containerObj;
        }
    }
}
