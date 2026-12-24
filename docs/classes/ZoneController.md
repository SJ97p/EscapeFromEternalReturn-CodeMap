# ZoneController

지역이 바뀌면 필요한 구역만 켜고 멀어진 구역은 끕니다.

켤 지역은 ActiveRegionSelector가 정하고, 여기서는 켜고 끄기만 합니다. 이전과 달라진 구역만 바꿔서, 이미 켜진 구역은 건드리지 않습니다.

## 구조

```mermaid
classDiagram
    class ZoneController {
        -RegionGraphSO regionGraph
        -ActiveRegionSelector activeRegionSelector
        -Dictionary~Region, Zone~ regionZoneMap
        -HashSet~Region~ activeRegions
        -InitializeZones()
        -HandleRegionChanged(region)
        +GetZone(region) Zone
        -UpdateZones(nextRegions)
    }
    ZoneController --> PlayerRegionTracker
    ZoneController --> ActiveRegionSelector
    ZoneController --> Zone
```

## 주요 구성

- `regionGraph`: ActiveRegionSelector에 넘겨줄 지역 데이터입니다.
- `activeRegionSelector`: 켜 둘 지역을 정합니다.
- `regionZoneMap`: 지역 이름으로 구역을 찾습니다. 시작할 때 자기 아래에 있는 구역을 모아 만듭니다.
- `activeRegions`: 지금 켜져 있는 지역들입니다.
- `InitializeZones`: 탐험을 시작할 때 모두 끄고, 필요한 구역만 켭니다.
- `HandleRegionChanged`: 바뀐 지역을 받아 켜 둘 지역을 다시 구합니다. 지역 밖으로 나간 동안에는 켜 둔 구역을 그대로 둡니다.
- `GetZone`: 그 지역의 구역을 찾아 줍니다.
- `UpdateZones`: 새로 들어온 지역은 켜고, 빠진 지역은 끕니다.

## 코드

- [ZoneController.cs](../../src/Assets/00_Scripts/Exploration/Zones/ZoneController.cs)

## 관련 문서

- [지역 활성화](../systems/zone-culling.md)
- [금지구역과 탈출할 수 있는 지역](../systems/restricted-regions.md)
