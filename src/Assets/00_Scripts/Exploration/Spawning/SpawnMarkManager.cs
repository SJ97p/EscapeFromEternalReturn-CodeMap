using System.Collections.Generic;
using System.Linq;
using HBDinosaur_ER_Project.Database;
using UnityEngine;

namespace HBDinosaur_ER_Project.Core
{
    /// <summary>씬의 몬스터 생성 표시를 모아 내준다.</summary>
    public class SpawnMarkManager : MonoBehaviour
    {
        private List<MonsterSpawnPoint> _markers = new();
        private void Start()
        {
            _markers = FindObjectsByType<MonsterSpawnPoint>(FindObjectsSortMode.None).ToList();
            Debug.Log(_markers.Count);
        }

        /// <summary>시작할 때 모아 둔 몬스터 생성 표시 목록을 준다.</summary>
        public List<MonsterSpawnPoint> GetPoints()
        {
            return _markers;
        }
    }
}
