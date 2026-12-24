# 전체 구조

이 게임은 탐험에서 전리품을 모으고, 보관하고, 장비로 만들어 다음 탐험에 나가는 일을 되풀이합니다. 코드도 그 흐름을 따라 기능마다 폴더를 나누었습니다. 폴더 하나가 기능 하나를 맡고, 참조는 위에서 아래로만 흐릅니다.

## 폴더와 참조 방향

```mermaid
flowchart TD
    Scenes["Scenes · 씬마다 할 일"] --> Exploration
    UI["UI · 늘 보이는 화면과 지도"] --> Exploration
    Exploration["Exploration · 지역, 배치, 금지구역, 시야"] --> Crafting
    Crafting["Crafting · 레시피, 제작 트리, 만들기"] --> Items
    Items["Items · 인벤토리, 장비창, 상자, 창고, 이동 규칙"] --> Monsters
    Monsters["Monsters · 몬스터의 판단과 공격"] --> Player
    Player["Player · 조작, 상태, 스킬, 능력치"] --> Combat
    Combat["Combat · 피해와 상태 이상"] --> Feedback
    Feedback["Feedback · 소리와 효과"] --> DataManagement
    DataManagement["DataManagement · 게임 데이터와 저장 파일"] --> Core
    Core["Core · 씬 전환, 화면 패널, 시간, 오브젝트 재사용, 공통 계산"]
```

화살표는 참조할 수 있는 방향입니다. 위쪽 폴더는 바로 아래뿐 아니라 그 아래의 어느 폴더든 쓸 수 있습니다. 아래쪽 폴더는 위쪽을 모릅니다. 그래서 아이템 이동 규칙은 제작대가 있는지 몰라도 되고, 저장 코드는 어떤 화면이 저장을 불렀는지 몰라도 됩니다.

거리 비교, 무작위 뽑기, 트리 배치처럼 게임 규칙을 몰라도 되는 계산은 `Core`에 값만 받는 함수로 두고 위쪽 폴더가 가져다 씁니다.

이 방향은 폴더와 문서로 정한 약속입니다. 어긴 참조를 컴파일러가 막아 주지는 않습니다.

## 폴더마다 맡은 일

| 폴더 | 플레이어에게 주는 것 | 살펴볼 코드 |
| --- | --- | --- |
| `Scenes` | 탐험의 시작과 죽음, 로비에서의 저장 | [InGameSceneController](../src/Assets/00_Scripts/Scenes/Controllers/InGameSceneController.cs), [LobbySceneController](../src/Assets/00_Scripts/Scenes/Controllers/LobbySceneController.cs) |
| `UI` | 체력, 남은 시간, 지도처럼 늘 확인하는 정보 | [InGameTimerUI](../src/Assets/00_Scripts/UI/Hud/InGameTimerUI.cs) |
| `Exploration` | 끊김 없이 넓은 맵, 점점 좁아지는 안전한 곳 | [ZoneController](../src/Assets/00_Scripts/Exploration/Zones/ZoneController.cs), [RegionRestrictions](../src/Assets/00_Scripts/Exploration/Zones/RegionRestrictions.cs) |
| `Crafting` | 다음 탐험에서 무엇을 챙길지 보여 주는 제작 트리 | [CraftTreeBuilder](../src/Assets/00_Scripts/Crafting/Tree/CraftTreeBuilder.cs), [CraftingService](../src/Assets/00_Scripts/Crafting/Process/CraftingService.cs) |
| `Items` | 믿고 옮길 수 있는 전리품과 장비 | [UIItemMoveManager](../src/Assets/00_Scripts/Items/Containers/UIItemMoveManager.cs), [Storage](../src/Assets/00_Scripts/Items/Storage/Storage.cs) |
| `Monsters` | 탐험에서 맞서는 상대 | 공개 범위에 넣지 않았습니다 |
| `Player` | 움직임과 스킬 | 공개 범위에 넣지 않았습니다 |
| `Combat` | 공격이 맞았을 때의 피해와 상태 이상 | 공개 범위에 넣지 않았습니다 |
| `Feedback` | 소리와 효과 | 공개 범위에 넣지 않았습니다 |
| `DataManagement` | 게임을 껐다 켜도 남는 전리품 | [StorageRepository](../src/Assets/00_Scripts/DataManagement/Saves/StorageRepository.cs) |
| `Core` | 매끄러운 씬 전환과 화면 열고 닫기 | [GameSceneManager](../src/Assets/00_Scripts/Core/SceneFlow/GameSceneManager.cs), [NewUIManager](../src/Assets/00_Scripts/Core/Panels/NewUIManager.cs) |

## 아래에서 위로 알릴 때

아래쪽 폴더가 위쪽에 알릴 일은 이벤트로 전합니다. 알리는 쪽은 누가 듣는지 모릅니다.

| 알리는 곳 | 알리는 일 | 듣는 곳 |
| --- | --- | --- |
| `Player` | 플레이어가 죽음 | `Scenes`의 `InGameSceneController`: 지닌 아이템을 비우고 저장합니다 |
| `Items`의 `Storage` | 칸의 내용이 바뀜 | `Crafting`의 `CraftingWorkbenchUI`: 가진 재료 수량을 다시 그립니다. 같은 `Items`의 네 창도 이 알림을 받아 칸을 다시 그립니다 |
| `Core`의 `TimeManager` | 낮·밤·새벽이 바뀜 | `RegionRestrictions`: 금지구역을 늘립니다. 몬스터는 새벽에 더 사나운 모습으로 바뀔지 확인하고, 화면은 시간 그림을 바꿉니다 |
| `Exploration`의 `RegionRestrictions` | 금지구역이 늘어남 | `UI`의 지도: 그 지역을 붉게 칠합니다 |

## 탐험 한 번의 흐름

1. 로비를 떠나면 `LobbySceneController`가 정리한 상태를 저장합니다.
2. 탐험이 열리면 `InGameSceneController`가 이번 탐험의 금지구역 상태를 만들고 시간을 흐르게 합니다. 장비창과 인벤토리는 `StorageHudBinding`이 저장공간에 연결합니다.
3. 지역을 옮길 때마다 `ZoneController`가 지금 지역과 바로 옆 지역만 켜 둡니다.
4. 상자를 열면 `LootAutoPickup`이 아이템을 한 칸씩 인벤토리로 옮깁니다. 직접 옮길 때도 `UIItemMoveManager`의 같은 규칙을 지납니다.
5. 살아서 나가면 로비에 들어올 때 전리품이 저장됩니다. 죽으면 그 순간 인벤토리와 장비가 비워지고 저장됩니다.
6. 로비에서 전리품을 창고에 정리하고, 제작 트리를 보며 다음에 챙길 재료를 정합니다.

## 측정한 결과

같은 게임 씬에서 모든 구역을 켜 둔 상태와 비교해, Update CPU 시간이 약 **4.75ms에서 2.75ms로** 줄었습니다(약 42%). 개발 환경(9950X)에서 잰 값이며, 다른 PC에서는 다를 수 있습니다.

## 더 읽기

- [클래스 관계](class-diagram.md)
- [지역 활성화](systems/zone-culling.md)
- [금지구역과 탈출할 수 있는 지역](systems/restricted-regions.md)
- [아이템 이동 규칙](systems/item-container-transaction.md)
- [저장과 불러오기](systems/storage-persistence.md)
- [제작 트리](systems/recursive-crafting-tree.md)
- [씬 전환과 화면 패널](systems/scene-ui-lifecycle.md)
