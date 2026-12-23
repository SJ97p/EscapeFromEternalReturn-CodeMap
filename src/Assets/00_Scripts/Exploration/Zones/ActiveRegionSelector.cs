using System.Collections.Generic;
using HBDinosaur_ER_Project.Database;
using UnityEngine;

namespace HBDinosaur_ER_Project.ZoneSystem
{
    /// <summary>플레이어가 있는 지역과 지역 그래프에서 이웃한 지역을 켜 둘 지역으로 정한다.</summary>
    public class ActiveRegionSelector
    {
        private readonly RegionGraphSO regionGraph;

        public ActiveRegionSelector(RegionGraphSO regionGraph)
        {
            this.regionGraph = regionGraph;
        }

        /// <summary>현재 지역에서 켜 둘 지역을 구한다. 그래프가 없거나 지역 밖이면 비어 있다.</summary>
        public HashSet<Region> Select(Region currentRegion)
        {
            HashSet<Region> result = new();
            if (regionGraph == null)
            {
                Debug.LogError("[ZoneController] RegionGraphSO(regionGraph) 에셋이 인스펙터에 할당되지 않았습니다!");
                return result;
            }

            if (currentRegion == Region.None)
            {
                Debug.LogWarning("[ZoneController] currentRegion이 Null입니다.");
                return result;
            }
            result.Add(currentRegion);

            RegionNodeData node = regionGraph.nodes.Find(x => x.region == currentRegion);
            if (node != null)
            {
                foreach (var adjacent in node.adjacentRegions)
                    result.Add(adjacent);
            }

            return result;
        }
    }
}
