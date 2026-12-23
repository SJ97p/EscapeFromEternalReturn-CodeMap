using HBDinosaur_ER_Project.Database;
using HBDinosaur_ER_Project.ZoneSystem;

namespace HBDinosaur_ER_Project.ZoneSystem
{
    /// <summary>지역과 그 구역 객체를 짝지어 담는다.</summary>
    [System.Serializable]
    public class RegionZoneEntry
    {
        public Region region;
        public Zone zone;
    }
}
