# Escape From Eternal Return

![Escape From Eternal Return title](assets/evidence/escape-from-eternal-return-title.png)

**Escape From Eternal Return**은 이터널 리턴의 전투 감각에 익스트랙션 장르의 생존과 회수를 더한 Unity 기반 싱글 플레이 생존 액션 RPG입니다. 3인 팀의 팀장으로 전체 플레이 흐름과 시스템 요구사항을 정리하고, 탐험·파밍·보관·제작 시스템을 구현했습니다.

<a href="https://sj97p.github.io/EscapeFromEternalReturn-CodeMap/"><img src="assets/navigation/code-map-link.svg" width="420" alt="인터랙티브 코드맵"></a>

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

## 게임: 위험을 감수해 들고 돌아온 전리품이 다음 탐험의 강함이 된다

플레이어는 무작위 시작 지점에서 지역을 옮겨 다니며 상자를 열고, QWER 스킬과 기본 공격으로 몬스터와 싸워 전리품을 모읍니다. 시간이 지나면 금지구역이 늘어나 동선이 보스가 있는 연구소 쪽으로 모입니다. 살아서 탈출하면 전리품이 다음 탐험의 장비와 재료로 남고, 죽으면 입고 있던 장비와 이번에 얻은 아이템을 모두 잃습니다.

그래서 아이템을 화면 속 숫자가 아니라 플레이어가 위험을 감수해 얻은 재산으로 봤습니다. 창고·장비·제작을 각각의 기능으로 붙이지 않고, 전리품을 줍고 → 보관하고 → 목표 장비로 바꿔 → 다음 탐험에 들고 나가는 하나의 흐름으로 설계했습니다.

### 차별성과 타겟층

- **차별성:** 1인·PvE 중심인 익스트랙션 구조를 이터널 리턴의 시스템(지역 이동, QWER 스킬 전투, 금지구역 확장)에 녹였습니다.
- **타겟층:** 익스트랙션 장르를 플레이하는 사람이 주 타겟이고, 여기에 이터널 리턴의 기존 게임성을 붙였습니다.

## 시스템 구조에서 내가 맡은 부분

전체 플레이 흐름과 기능별 통과 기준은 팀장으로서 정리했고, 칸 색은 구현 담당입니다(빨간 칸 직접 구현, 흰 칸 팀원 구현). 한 판의 순서대로 축을 놓았고, 아래 띠는 모든 축을 받치는 기반입니다. 직접 맡은 파트는 아래 [맡은 파트](#맡은-파트) 표에서 코드맵의 파트 화면으로 이어지고, 축을 눌러 하위 구조와 코드까지 보는 지도는 [코드맵 부록](https://sj97p.github.io/EscapeFromEternalReturn-CodeMap/#systems)에 있습니다.

```mermaid
flowchart TB
  subgraph PLAY["한 판의 순서"]
    direction LR
    subgraph A1["탐험"]
      direction TB
      ZONE["지역 기반 Zone 활성화"]:::mine
      SPAWN["몬스터·상자 스폰 배치"]:::mine
      API["Zone 상태 API"]:::mine
      SIGHT["안개·지붕·미니맵"]:::team
    end
    subgraph A2["전투"]
      direction TB
      CHAR["캐릭터 스킬·기본 공격·버프"]:::team
      MON["몬스터·보스 AI"]:::team
    end
    subgraph A3["금지구역·탈출"]
      direction TB
      RZ["금지구역"]:::team
      HL["하이퍼루프·탈출"]:::team
    end
    subgraph A4["파밍"]
      direction TB
      LOOT["상자 루팅 테이블"]:::mine
      MOVE["저장공간 이동 규칙"]:::mine
    end
    subgraph A5["탈출 뒤 보관"]
      direction TB
      STORE["창고·장비창"]:::mine
      SAVE["SQLite 저장·세이브 슬롯"]:::mine
    end
    subgraph A6["제작"]
      direction TB
      TREE["재귀 제작 트리"]:::mine
      CRAFT["제작 처리"]:::mine
    end
    ZONE ~~~ SPAWN ~~~ API ~~~ SIGHT
    CHAR ~~~ MON
    RZ ~~~ HL
    LOOT ~~~ MOVE
    STORE ~~~ SAVE
    TREE ~~~ CRAFT
    A1 --> A2 --> A3 --> A4 --> A5 --> A6
    A6 -.->|"만든 장비로 다음 탐험"| A1
  end
  subgraph BASE["기반"]
    direction LR
    SCENE["씬 전환·UI 패널"]:::mine
    DATA["데이터 로드"]:::mine
    SOUND["사운드·풀링"]:::team
  end
  PLAY ~~~ BASE
  classDef mine fill:#DF5D4B,color:#fff,stroke:#DF5D4B
  classDef team fill:#fff,color:#333,stroke:#999
```

| 구분 | 내용 |
|---|---|
| 직접 구현 (빨간 칸) | 지역 기반 Zone 활성화(현재 지역 판정·인접 그래프), 몬스터·상자 스폰 배치, Zone 상태 API, 상자 루팅 테이블, 인벤토리·창고·장비창·루팅창 이동 규칙(퀵무브·장비 교체), SQLite 저장·세이브 슬롯, 재귀 제작 트리·제작 처리, 씬 전환·UI 패널, 데이터 로드 |
| 팀원 구현 (흰 칸) | 캐릭터 스킬·기본 공격·버프, 몬스터·보스 AI, 금지구역, 하이퍼루프·탈출, 안개·지붕·미니맵, 사운드·풀링 |
| 팀장 | 기능마다 필요한 데이터와 완료 조건을 구현 전에 팀원과 맞췄습니다(예: 보스는 체력 구간에 따라 페이즈가 바뀌고, 금지구역에 들어가면 초읽기가 시작된다). QA 담당이 빠진 뒤에는 실제 플레이로 기능별 통과 여부를 판단하고 피드백했습니다. |

## 맡은 파트

각 파트를 어떤 재미로 기획했고, 어떻게 만들었고, 만들며 생긴 문제를 어떻게 판단해 풀었는지는 코드맵의 파트 화면에서 읽을 수 있습니다.

| 파트 | 노린 재미 | 맡은 범위 | 코드맵 |
|---|---|---|---|
| 탐험 | 지역을 옮겨 다니며 싸우고 줍는 탐험이 끊기지 않게 하고 싶었습니다. | 지역 기반 Zone 활성화, 현재 지역 판정, 몬스터·상자 스폰 배치, Zone 상태 API | [파트 읽기](https://sj97p.github.io/EscapeFromEternalReturn-CodeMap/#case=zone-culling) |
| 파밍·보관 | 위험을 감수해 들고 나온 전리품을 재산처럼 믿고 옮기고, 정리한 그대로 다음 탐험까지 남기게 했습니다. | 저장공간 이동 규칙, 상자 루팅 테이블, SQLite 저장·세이브 슬롯 | [파트 읽기](https://sj97p.github.io/EscapeFromEternalReturn-CodeMap/#case=item-container) |
| 제작 | 제작이 다음 탐험에서 무엇을 챙겨 올지 정하는 목표가 되게 했습니다. | 재귀 제작 트리·제작 UI, 제작 처리 | [파트 읽기](https://sj97p.github.io/EscapeFromEternalReturn-CodeMap/#case=crafting-tree) |
