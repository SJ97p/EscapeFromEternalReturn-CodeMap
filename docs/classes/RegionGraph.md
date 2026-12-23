# RegionGraphSO

어느 지역이 서로 이웃인지 적어 둔 데이터입니다.

맵의 이웃 관계를 바꿀 때 코드를 고치지 않고 에디터에서 이 데이터만 고칩니다.

## 구조

```mermaid
classDiagram
    class RegionGraphSO {
        +List~RegionNodeData~ nodes
    }
    RegionGraphSO *-- RegionNodeData
    ActiveRegionSelector --> RegionGraphSO
```

## 주요 구성

- `nodes`: 지역마다 하나씩 있는 이웃 목록입니다.

지역 하나는 `RegionNodeData`가 나타냅니다. 기준이 되는 지역(`region`)과 함께 켜 둘 이웃 지역들(`adjacentRegions`)을 담습니다.

## 코드

- [RegionGraph.cs](../../src/Assets/00_Scripts/Exploration/Zones/RegionGraph.cs)

## 관련 문서

- [지역 활성화](../systems/zone-culling.md)
