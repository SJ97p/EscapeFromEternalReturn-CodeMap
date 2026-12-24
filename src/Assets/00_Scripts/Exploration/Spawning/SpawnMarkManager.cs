using System.Collections.Generic;
using System.Linq;
using HBDinosaur_ER_Project.Database;
using UnityEngine;

namespace HBDinosaur_ER_Project.Core
{
    /// <summary>씬에 놓여 있지만 표시를 모으지 않아 하는 일이 없다.</summary>
    public class SpawnMarkManager : MonoBehaviour
    {
        private List<MonsterSpawnPoint> _markers = new();
        private void Start()
        {
        }

        /// <summary>몬스터 생성 표시 목록을 준다. 모으는 곳이 없어 늘 비어 있다.</summary>
        public List<MonsterSpawnPoint> GetPoints()
        {
            return _markers;
        }
    }
}
