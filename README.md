# Escape From Eternal Return

![Escape From Eternal Return title](assets/evidence/escape-from-eternal-return-title.png)

**Escape From Eternal Return**은 이터널 리턴의 전투 감각에 익스트랙션 장르의 생존과 회수를 더한 Unity 기반 싱글 플레이 생존 액션 RPG입니다. 3인 팀의 팀장으로 전체 플레이 흐름과 시스템 요구사항을 정리하고, 탐험·파밍·보관·제작 시스템을 구현했습니다.

<a href="https://sj97p.github.io/EscapeFromEternalReturn-CodeMap/"><img src="assets/navigation/code-map-link.svg" width="420" alt="인터랙티브 기획 지도와 코드맵"></a>

## 프로젝트 개요

| 항목 | 내용 |
|---|---|
| 프로젝트 | Escape From Eternal Return |
| 장르 | 싱글 플레이 익스트랙션 생존 액션 RPG |
| 기간 | 2026.04.17 ~ 2026.05.26 |
| 인원 | 3인 팀 프로젝트 |
| 역할 | 팀장 / 전체 플레이 흐름·시스템 요구사항 정리 / 탐험·파밍·보관·제작 구현 |
| 엔진 / 언어 | Unity 6.3 / C# |
| 핵심 기술 | ScriptableObject, SQLite, Unity Input System, URP, Physics Raycast |

## 기획한 재미: 위험을 감수해 들고 돌아온 전리품이 다음 탐험의 강함이 된다

플레이어는 지역을 옮겨 다니며 상자를 열고, QWER 스킬과 기본 공격으로 몬스터와 싸워 전리품을 모읍니다. 시간이 지나면 금지구역이 무작위로 늘어나고, 보스가 있는 연구소는 끝까지 금지구역이 되지 않아 그쪽으로도 동선이 모이도록 기획했습니다. 살아서 탈출하면 전리품이 다음 탐험의 장비와 재료로 남고, 죽으면 입고 있던 장비와 인벤토리에 든 아이템을 모두 잃습니다.

그래서 아이템을 화면 속 숫자가 아니라 플레이어가 위험을 감수해 얻은 재산으로 봤습니다. 창고·장비·제작을 각각의 기능으로 붙이지 않고, 전리품을 줍고 → 보관하고 → 목표 장비로 바꿔 → 다음 탐험에 들고 나가는 하나의 흐름으로 설계했습니다.

- **탐험:** 지역을 옮겨 다니며, 어디로 가서 무엇을 챙길지 고릅니다.
- **전투:** 이터널 리턴처럼 기본 공격과 QWER 스킬로 싸우고, 보스는 체력이 줄수록 다르게 공격합니다.
- **파밍:** 인벤토리가 좁아, 상자를 열 때마다 무엇을 챙기고 무엇을 버릴지 정합니다.
- **금지구역과 탈출:** 시간이 갈수록 머물 곳이 줄어, 더 챙길지 지금 나갈지 고르게 합니다.
- **보관:** 살아 나오면 남고 죽으면 모두 잃어, 들고 있는 물건이 많을수록 긴장됩니다.
- **제작:** 만들고 싶은 장비의 모자란 재료가 보여, 다음 탐험의 목표가 정해집니다.

### 차별성과 타겟층

- **차별성:** 1인·PvE 중심인 익스트랙션 구조를 이터널 리턴의 시스템(지역 이동, QWER 스킬 전투, 금지구역 확장)에 녹였습니다.
- **타겟층:** 익스트랙션 장르를 플레이하는 사람이 주 타겟이고, 여기에 이터널 리턴의 기존 게임성을 붙였습니다.

## 기획 지도: 한 번의 탐험과 맡은 부분

게임을 플레이 순서대로 여섯 단계로 나눠 기획했습니다. 전체 플레이 흐름과 기능별 통과 기준은 팀장으로서 정리했고, 칸 색은 구현 담당입니다(빨간 칸 직접 구현, 점선 칸 직접 + 팀원, 흰 칸 팀원 구현). 단계를 눌러 구성 요소와 오가는 값, 코드까지 보는 지도는 [코드맵 첫 화면](https://sj97p.github.io/EscapeFromEternalReturn-CodeMap/)에 있습니다.

```mermaid
flowchart TB
  subgraph ROUND["한 번의 탐험"]
    direction LR
    subgraph S1["1 탐험"]
      direction TB
      ZONE["현재 지역·구역 켜기"]:::mine
      SPAWN["몬스터·상자 배치"]:::mine
      WALK["이동·안개·지붕"]:::team
      LOOP["하이퍼루프"]:::team
    end
    subgraph S2["2 전투"]
      direction TB
      CHAR["스킬·기본 공격·버프"]:::team
      MON["몬스터·보스"]:::team
    end
    subgraph S3["3 파밍"]
      direction TB
      LOOT["상자 내용물"]:::mine
      MOVE["아이템 이동 규칙"]:::mine
      INV["인벤토리·장비창"]:::mine
    end
    subgraph S4["4 금지구역·탈출"]
      direction TB
      TIME["낮·밤·새벽"]:::team
      RZ["금지구역"]:::both
      LEFT["버틸 시간"]:::team
      EXIT["하이퍼루프 탈출 창"]:::team
    end
    ZONE ~~~ SPAWN ~~~ WALK ~~~ LOOP
    CHAR ~~~ MON
    LOOT ~~~ MOVE ~~~ INV
    TIME ~~~ RZ ~~~ LEFT ~~~ EXIT
    S1 --> S2 --> S3 --> S4
  end
  subgraph HOME["살아 돌아와서"]
    direction LR
    subgraph S5["5 보관"]
      direction TB
      STORE["저장공간·창고"]:::mine
      SAVE["탈출·죽음 때 소지품 처리와 저장"]:::mine
    end
    subgraph S6["6 제작"]
      direction TB
      TREE["레시피·제작 트리"]:::mine
      CRAFT["만들기"]:::mine
    end
    STORE ~~~ SAVE
    TREE ~~~ CRAFT
    S5 --> S6
  end
  ROUND -->|"들고 나온 전리품"| HOME
  classDef mine fill:#DF5D4B,color:#fff,stroke:#DF5D4B
  classDef both fill:#fff,color:#333,stroke:#DF5D4B,stroke-width:2px,stroke-dasharray:5 3
  classDef team fill:#fff,color:#333,stroke:#999
```

만든 장비를 끼면 다음 탐험에서 그만큼 강해지고, 모자란 재료를 본 플레이어는 다음에 무엇을 챙길지 정합니다. 씬 전환·화면 패널·데이터 읽기(직접)와 오브젝트 재사용·소리(팀원)는 모든 단계의 기반이라 그림에서 뺐습니다.

| 구분 | 내용 |
|---|---|
| 직접 구현 (빨간 칸) | 탐험: 현재 지역 판정, 플레이어 주변 구역만 켜기, 몬스터·상자 배치 · 파밍·보관: 상자 내용물, 인벤토리·창고·장비창 사이 이동 규칙, 탈출·죽음 때 소지품 처리, 저장·불러오기 · 제작: 제작 트리와 제작 처리 · 기반: 씬 전환·화면 패널, 데이터 읽기 |
| 직접 + 팀원 (점선 칸) | 금지구역: 규칙은 팀원이 구현했고, 흩어진 판정과 목록을 `RegionRestrictions` 하나로 모은 것은 직접 했습니다. |
| 팀원 구현 (흰 칸) | 이동, 캐릭터 스킬·기본 공격·버프, 몬스터·보스, 낮·밤·새벽, 금지구역에서 버틸 시간, 하이퍼루프(지역 이동·탈출 창 열기), 안개·지붕·미니맵, 소리·오브젝트 재사용 |
| 팀장 | 기능마다 필요한 데이터와 완료 조건을 구현 전에 팀원과 맞췄습니다(예: 보스는 체력 구간에 따라 페이즈가 바뀌고, 금지구역에 들어가면 초읽기가 시작된다). QA 담당이 빠진 뒤에는 실제 플레이로 기능별 통과 여부를 판단하고 피드백했습니다. |

### 기획 지도에서 코드로

단계 이름을 누르면 그 단계의 구성과 오가는 값이, 코드 이름을 누르면 그 코드의 역할과 전문이 열립니다. 코드 화면 위쪽에서 맡은 기획 단계로 다시 돌아갈 수 있습니다.

| 단계 | 직접 만든 부분 → 코드 |
|---|---|
| [1 탐험](https://sj97p.github.io/EscapeFromEternalReturn-CodeMap/#stage=explore) | 현재 지역 → [`PlayerRegionTracker`](https://sj97p.github.io/EscapeFromEternalReturn-CodeMap/#code=PlayerRegionTracker) · 구역 켜기 → [`ZoneController`](https://sj97p.github.io/EscapeFromEternalReturn-CodeMap/#code=ZoneController) · 몬스터와 상자 배치 → [`MonsterSpawner`](https://sj97p.github.io/EscapeFromEternalReturn-CodeMap/#code=MonsterSpawner), [`ItemContainerSpawner`](https://sj97p.github.io/EscapeFromEternalReturn-CodeMap/#code=ItemContainerSpawner) |
| [2 전투](https://sj97p.github.io/EscapeFromEternalReturn-CodeMap/#stage=combat) | 흐름과 요구사항을 정리했고 구현은 팀원이 했습니다. |
| [3 파밍](https://sj97p.github.io/EscapeFromEternalReturn-CodeMap/#stage=loot) | 상자 내용물 → [`LootContainer`](https://sj97p.github.io/EscapeFromEternalReturn-CodeMap/#code=LootContainer), [`LootTableSO`](https://sj97p.github.io/EscapeFromEternalReturn-CodeMap/#code=LootTableSO) · 아이템 이동 규칙 → [`UIItemMoveManager`](https://sj97p.github.io/EscapeFromEternalReturn-CodeMap/#code=UIItemMoveManager) · 인벤토리 → [`InventoryContainerAdapter`](https://sj97p.github.io/EscapeFromEternalReturn-CodeMap/#code=InventoryContainerAdapter) · 장비창 → [`EquipmentAdapter`](https://sj97p.github.io/EscapeFromEternalReturn-CodeMap/#code=EquipmentAdapter) |
| [4 금지구역·탈출](https://sj97p.github.io/EscapeFromEternalReturn-CodeMap/#stage=escape) | 금지구역(직접 + 팀원) → [`RegionRestrictions`](https://sj97p.github.io/EscapeFromEternalReturn-CodeMap/#code=RegionRestrictions) |
| [5 보관](https://sj97p.github.io/EscapeFromEternalReturn-CodeMap/#stage=store) | 탐험의 끝 → [`InGameSceneController`](https://sj97p.github.io/EscapeFromEternalReturn-CodeMap/#code=InGameSceneController) · 저장공간 → [`Storage`](https://sj97p.github.io/EscapeFromEternalReturn-CodeMap/#code=Storage) · 창고 화면 → [`StorageContainerAdapter`](https://sj97p.github.io/EscapeFromEternalReturn-CodeMap/#code=StorageContainerAdapter) · 저장 → [`StorageRepository`](https://sj97p.github.io/EscapeFromEternalReturn-CodeMap/#code=StorageRepository) |
| [6 제작](https://sj97p.github.io/EscapeFromEternalReturn-CodeMap/#stage=craft) | 목표 고르기 → [`CraftingWorkbenchUI`](https://sj97p.github.io/EscapeFromEternalReturn-CodeMap/#code=CraftingWorkbenchUI) · 레시피 → [`CraftRecipeDatabase`](https://sj97p.github.io/EscapeFromEternalReturn-CodeMap/#code=CraftRecipeDatabase) · 제작 트리 → [`CraftTreeBuilder`](https://sj97p.github.io/EscapeFromEternalReturn-CodeMap/#code=CraftTreeBuilder) · 만들기 → [`CraftingService`](https://sj97p.github.io/EscapeFromEternalReturn-CodeMap/#code=CraftingService) |

## 맡은 파트

각 파트를 어떤 재미로 기획했고, 어떻게 만들었고, 만들며 생긴 문제를 어떻게 판단해 풀었는지는 코드맵의 파트 화면에서 읽을 수 있습니다.

| 파트 | 단계 | 노린 재미 | 맡은 범위 | 코드맵 |
|---|---|---|---|---|
| 탐험 | 1 탐험 | 지역을 옮겨 다니며 싸우고 줍는 탐험이 끊기지 않게 하고 싶었습니다. | 현재 지역 판정, 구역 켜기, 몬스터·상자 배치 | [파트 읽기](https://sj97p.github.io/EscapeFromEternalReturn-CodeMap/#case=zone-culling) |
| 파밍·보관 | 3 파밍 · 5 보관 | 위험을 감수해 들고 나온 전리품을 재산처럼 믿고 옮기고, 정리한 그대로 다음 탐험까지 남기게 했습니다. | 아이템 이동 규칙, 상자 내용물, 탈출·죽음 때 소지품 처리, SQLite 저장·불러오기 | [파트 읽기](https://sj97p.github.io/EscapeFromEternalReturn-CodeMap/#case=item-container) |
| 제작 | 6 제작 | 제작이 다음 탐험에서 무엇을 챙겨 올지 정하는 목표가 되게 했습니다. | 재귀 제작 트리·제작 화면, 제작 처리 | [파트 읽기](https://sj97p.github.io/EscapeFromEternalReturn-CodeMap/#case=crafting-tree) |

## 코드 구성

폴더 하나가 기능 영역 하나입니다. 화면은 탐험과 아이템을 알지만 그 반대는 모르도록, 위에서 아래로만 참조하게 나눴습니다. 아래에서 위로 알릴 일은 이벤트로 전합니다.

```mermaid
flowchart TB
  TOP["Scenes · UI<br/>씬 준비와 마무리, 화면"] --> EXP["Exploration<br/>지역·구역, 배치, 안개, 하이퍼루프"]
  EXP --> ITEM["Crafting · Items<br/>제작, 아이템 이동과 보관"]
  ITEM --> UNIT["Monsters · Player<br/>몬스터·보스, 이동·스킬·능력치"]
  UNIT --> FIGHT["Combat · Feedback<br/>피해 규칙, 소리와 효과"]
  FIGHT --> BASE["DataManagement · Core<br/>표와 저장, 씬 전환·시간·재사용"]
```

### 파트별 코드 흐름

| 파트 | 코드 흐름 | 이렇게 나눈 이유 |
|---|---|---|
| 탐험 | `PlayerRegionTracker` → `ZoneController` → `ActiveRegionSelector`(`RegionGraphSO`의 이웃 지역) → `Zone`(처음 켜질 때 배치) → `MonsterSpawner`·`ItemContainerSpawner` | 어느 지역을 켤지 정하는 일과 켜고 끄는 일을 나눠, 이웃 관계는 데이터만 고치면 됩니다. |
| 파밍 | `LootContainer` → `LootRuntime`(내용물) → `TargetInventoryHud` → `UIItemMoveManager` → `IItemContainer`(`InventoryContainerAdapter`·`EquipmentAdapter`) → `Storage` | 칸을 읽고 쓰는 방법은 `IItemContainer` 하나로 맞추고, 창 종류에 따른 이동 조건은 `UIItemMoveManager`에, 장비 부위는 `EquipmentSlotRule`에 모았습니다. |
| 보관 | `InGameSceneController`(죽는 순간 `NewStorageManager`를 비움)·`LobbySceneController`(로비에 들어오고 떠날 때) → `SaveManager`(`NewStorageManager`의 칸을 모음) → `StorageRepository` | 게임 중에는 칸 배열로, 저장할 때만 표의 행으로 바꿔 둘을 따로 고칠 수 있습니다. |
| 제작 | `CraftingWorkbenchUI` → `CraftTreeBuilder` → `CraftTreeRenderer`(자리는 `CraftTreeLayout`) · `CraftingService` → `CraftingStorageAdapter` → `Storage` | 트리를 완성한 뒤 그리고, 만들기는 실패하면 저장공간을 처음으로 되돌립니다. |
