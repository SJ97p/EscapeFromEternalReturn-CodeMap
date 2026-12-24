# 지역 활성화

넓은 맵을 돌아다니며 싸우고 줍는 동안 게임이 끊기지 않아야 합니다. 그래서 플레이어가 있는 지역과 바로 옆 지역만 깨워 둡니다.

화면 밖을 그리지 않는 렌더링 컬링과는 다릅니다. 먼 지역의 맵, 몬스터, 상자를 묶은 오브젝트를 통째로 꺼서 Update도 멈춥니다.

## 지역이 바뀔 때

```mermaid
sequenceDiagram
    participant Tracker as PlayerRegionTracker
    participant Controller as ZoneController
    participant Selector as ActiveRegionSelector
    participant Graph as RegionGraphSO
    participant Zone

    Tracker->>Tracker: 발밑의 땅으로 지역 확인
    Tracker->>Controller: 바뀐 지역을 알림
    Controller->>Selector: 어느 지역을 켤까
    Selector->>Graph: 이웃 지역 찾기
    Graph-->>Selector: 이웃 지역
    Selector-->>Controller: 현재 지역과 이웃 지역
    Controller->>Zone: 달라진 지역만 켜고 끄기
```

1. `PlayerRegionTracker`가 발밑으로 Raycast를 내려 바닥의 지역을 읽습니다. 지역이 바뀔 때만 알립니다. 턱이나 틈에서 바닥을 잠깐 놓친 것은 바뀐 것으로 보지 않습니다.
2. `ActiveRegionSelector`가 현재 지역과 이웃 지역을 켜 둘 지역으로 정합니다. 어느 지역이 이웃인지는 `RegionGraphSO` 데이터에 있습니다.
3. `ZoneController`가 지금 켜진 지역과 비교해 새로 들어온 지역만 켜고 빠진 지역만 끕니다. 이미 켜진 지역은 건드리지 않습니다. 지역 밖으로 나간 동안에는 켜 둔 지역을 그대로 둡니다.

## 몬스터와 상자 놓기

`Zone`은 처음 켜질 때 자기 안의 표시점마다 몬스터와 상자를 놓습니다. 몬스터 종류는 `MonsterSpawnPoint`가 지역마다 정한 비율로 뽑고, 뽑는 계산은 `Core`의 `WeightedPick`에 있습니다. 몬스터와 상자도 지역 묶음 안에 있어, 지역이 꺼지면 함께 멈춥니다.

## 측정한 결과

같은 게임 씬에서 모든 지역을 켜 둔 상태와 비교해, Update CPU 시간이 약 **4.75ms에서 2.75ms로** 줄었습니다. 개발 환경(9950X)에서 이 장면만 잰 값입니다. 실제 플레이에서도 모든 지역을 켜 둔 상태보다 끊김이 적은 것을 확인했습니다.

## 남은 한계

- 이웃 지역은 사람이 직접 적습니다. 빠뜨린 연결을 찾아 주는 검사가 없습니다.
- 늘 이웃 지역까지만 켭니다. 움직이는 방향을 보고 미리 켜지는 않습니다.

## 코드

- [PlayerRegionTracker](../../src/Assets/00_Scripts/Exploration/Zones/PlayerRegionTracker.cs): `TryGetGroundRegion`, `OnRegionChanged`
- [ActiveRegionSelector](../../src/Assets/00_Scripts/Exploration/Zones/ActiveRegionSelector.cs): `Select`
- [ZoneController](../../src/Assets/00_Scripts/Exploration/Zones/ZoneController.cs): `UpdateZones`
- [RegionGraph](../../src/Assets/00_Scripts/Exploration/Zones/RegionGraph.cs): 이웃 지역 데이터
- [Zone](../../src/Assets/00_Scripts/Exploration/Zones/Zone.cs): 몬스터와 상자 놓기
- [MonsterSpawnPoint](../../src/Assets/00_Scripts/Exploration/Spawning/MonsterSpawnPoint.cs): 몬스터 종류 뽑기

금지구역은 [금지구역과 탈출할 수 있는 지역](restricted-regions.md)에서 다룹니다.
