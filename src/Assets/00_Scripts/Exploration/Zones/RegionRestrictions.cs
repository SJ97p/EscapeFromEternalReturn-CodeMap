using System;
using System.Collections.Generic;
using System.Linq;
using HBDinosaur_ER_Project.Core;
using HBDinosaur_ER_Project.Core.Sampling;
using HBDinosaur_ER_Project.Database;
using UnityEngine;

namespace HBDinosaur_ER_Project.ZoneSystem
{
    /// <summary>한 탐험의 탈출 구역을 정하고, 시간 단계마다 금지구역을 늘린다.</summary>
    public sealed class RegionRestrictions
    {
        private readonly List<Region> _allRegions;
        private readonly HashSet<Region> _restrictedRegions = new();
        private readonly HashSet<Region> _escapableRegions = new();
        private readonly int _restrictedCountPerCycle;

        /// <summary>지금 진행 중인 탐험의 구역 상태다. 탐험 밖에서는 없다.</summary>
        public static RegionRestrictions Current { get; private set; }

        public event Action<HashSet<Region>, ZoneState> OnZoneStateChanged;

        public RegionRestrictions(IEnumerable<Region> excludedRegions, int restrictedCountPerCycle, int escapableCount)
        {
            _allRegions = Enum.GetValues(typeof(Region)).Cast<Region>().Except(excludedRegions).ToList();
            _restrictedCountPerCycle = restrictedCountPerCycle;

            foreach (Region region in PickRandom(_allRegions, escapableCount))
            {
                _escapableRegions.Add(region);
                Debug.Log($"[RegionRestrictions] {region}이 탈출 구역으로 선정됨.");
            }
        }

        /// <summary>탐험이 시작될 때 이 구역 상태를 모두가 읽게 한다.</summary>
        public void Begin()
        {
            Current = this;
        }

        /// <summary>탐험이 끝나면 구역 상태를 거둔다.</summary>
        public void End()
        {
            if (Current == this)
                Current = null;
        }

        /// <summary>그 지역이 금지구역인지 알려 준다.</summary>
        public bool IsRestricted(Region region)
        {
            return _restrictedRegions.Contains(region);
        }

        /// <summary>그 지역에서 탈출할 수 있는지 알려 준다.</summary>
        public bool IsEscapable(Region region)
        {
            return _escapableRegions.Contains(region);
        }

        /// <summary>시간 단계가 바뀔 때 금지구역을 정해진 수만큼 늘린다. 마지막 한 곳은 남긴다.</summary>
        public void RestrictMore(int day, InGameState state)
        {
            List<Region> candidates = _allRegions.Where(region => !_restrictedRegions.Contains(region)).ToList();
            int count = Mathf.Min(_restrictedCountPerCycle, candidates.Count - 1);
            if (count <= 0) return;

            foreach (Region region in PickRandom(candidates, count))
            {
                _restrictedRegions.Add(region);
                Debug.Log($"[RegionRestrictions] {region}이 금지구역으로 설정됨");
            }

            OnZoneStateChanged?.Invoke(_restrictedRegions, ZoneState.RestrictedArea);
        }

        private static List<Region> PickRandom(List<Region> regions, int count)
        {
            return RandomSubset.Pick(regions, count, () => UnityEngine.Random.value);
        }
    }
}
