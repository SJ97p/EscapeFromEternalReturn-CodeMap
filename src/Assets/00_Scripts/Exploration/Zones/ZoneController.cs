using System.Collections.Generic;
using System.Linq;
using HBDinosaur_ER_Project.Database; 
using HBDinosaur_ER_Project.Player;
using UnityEngine;

namespace HBDinosaur_ER_Project.ZoneSystem
{
    /// <summary>플레이어의 지역이 바뀔 때 켜 둘 구역만 켜고 나머지를 끈다.</summary>
    public class ZoneController : MonoBehaviour
    {
        [SerializeField] private PlayerRegionTracker playerRegionTracker;
        [SerializeField] private RegionGraphSO regionGraph;
        [SerializeField] private List<RegionZoneEntry> regionZones;  // Inspector용
        [SerializeField] private bool useZoneOptimization = true;
        private Dictionary<Region, Zone> regionZoneMap;
        private HashSet<Region> activeRegions = new();
        private ActiveRegionSelector activeRegionSelector;

        private void Awake()
        {
            activeRegionSelector = new ActiveRegionSelector(regionGraph);

            // 1. 내부 맵 초기화. 씬에 저장된 목록이 비어 있어도 되도록 자식 구역에서 만들고, 같은 지역이 겹치면 첫 구역만 쓴다.
            regionZoneMap = new Dictionary<Region, Zone>();
            foreach (Zone zone in GetComponentsInChildren<Zone>(true))
            {
                if (!regionZoneMap.ContainsKey(zone.RegionType))
                    regionZoneMap.Add(zone.RegionType, zone);
            }

            // 2. [핵심] 플레이어 트래커를 가장 먼저 찾아서 할당합니다.
            var playerObj = GameObject.FindGameObjectWithTag("Player");
            if (playerObj != null)
            {
                playerRegionTracker = playerObj.GetComponent<PlayerRegionTracker>();
            }
            else
            {
                Debug.LogError("[ZoneController] 'Player' 태그를 가진 오브젝트를 찾을 수 없습니다!");
            }
        }

        private void Start()
        {
            if (useZoneOptimization)
                InitializeZones();
        }

        private void InitializeZones()
        {
            // 이미 Awake에서 찾았으므로 Find 코드는 제거해도 됩니다.
            if (playerRegionTracker == null) return;

            // 현재 플레이어 지역 기준으로 활성 목록 계산
            Region currentRegion = playerRegionTracker.CurrentRegion;
            HashSet<Region> initialRegions = activeRegionSelector.Select(currentRegion);

            // 전부 끄기
            foreach (Zone zone in regionZoneMap.Values)
                zone.gameObject.SetActive(false);

            // 필요한 것만 켜기
            foreach (Region region in initialRegions)
            {
                Zone zone = GetZone(region);
                if (zone != null)
                    zone.gameObject.SetActive(true);
            }

            activeRegions = initialRegions;
        }
        private void OnEnable()
        {
            // 안전장치: playerRegionTracker가 확실히 있을 때만 구독
            if (useZoneOptimization && playerRegionTracker != null)
            {
                playerRegionTracker.OnRegionChanged += HandleRegionChanged;
            }
        }

        private void OnDisable()
        {
            // 안전장치: 구독 해제할 때도 null 체크
            if (useZoneOptimization && playerRegionTracker != null)
            {
                playerRegionTracker.OnRegionChanged -= HandleRegionChanged;
            }
        }
        private void HandleRegionChanged(Region region)
        {
            // 발밑 바닥을 놓쳐 지역 밖이 된 동안에는 켜 둔 구역을 그대로 둔다.
            if (region == Region.None)
                return;

            HashSet<Region> regions = activeRegionSelector.Select(region);
            UpdateZones(regions);
        }

        /// <summary>지역에 해당하는 구역을 주고, 없으면 null을 준다.</summary>
        public Zone GetZone(Region region)
        {
            regionZoneMap.TryGetValue(region, out Zone zone);
            return zone;
        }

        private void UpdateZones(HashSet<Region> nextRegions)
        {
            HashSet<Region> regionsToEnable = new(nextRegions);
            regionsToEnable.ExceptWith(activeRegions);

            HashSet<Region> regionsToDisable = new(activeRegions);
            regionsToDisable.ExceptWith(nextRegions);

            foreach (Region region in regionsToEnable)
            {
                Zone zone = GetZone(region);
                if (zone != null)
                    zone.gameObject.SetActive(true);
            }

            foreach (Region region in regionsToDisable)
            {
                Zone zone = GetZone(region);
                if (zone != null)
                    zone.gameObject.SetActive(false);
            }

            activeRegions = nextRegions;
        }
#if UNITY_EDITOR
        private void OnValidate()
        {
            AutoPopulateRegionZones();
        }

        [ContextMenu("Auto Populate Region Zones")]
        private void AutoPopulateRegionZones()
        {
            Zone[] zones = GetComponentsInChildren<Zone>(true);

            regionZones = zones
                .Where(z => z != null)
                .GroupBy(z => z.RegionType)
                .Select(g => new RegionZoneEntry
                {
                    region = g.Key,
                    zone = g.First()
                })
                .ToList();

            foreach (var group in zones.GroupBy(z => z.RegionType))
            {
                if (group.Count() > 1)
                {
                    Debug.LogWarning(
                        $"[ZoneController] Region {group.Key} 에 해당하는 Zone이 여러 개입니다. 첫 번째만 사용합니다.",
                        this);
                }
            }
        }
#endif
    }
}
