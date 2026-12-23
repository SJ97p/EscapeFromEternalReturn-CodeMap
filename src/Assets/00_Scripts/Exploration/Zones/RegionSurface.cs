using HBDinosaur_ER_Project.Database;
using UnityEngine;

namespace HBDinosaur_ER_Project.ZoneSystem
{
    /// <summary>바닥이 어느 지역인지 표시한다.</summary>
    public class RegionSurface : MonoBehaviour
    {
        [SerializeField] private Region region;
        public Region Region => region;

    }
}
