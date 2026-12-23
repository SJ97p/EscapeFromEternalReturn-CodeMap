# Escape From Eternal Return

이터널 리턴의 전투 감각에 익스트랙션의 생존과 회수를 더한 싱글 플레이 액션 RPG입니다. 3인 팀의 팀장으로 전체 플레이 흐름과 시스템 요구사항을 정리하고 탐험, 파밍, 보관, 제작을 구현했습니다.

<img src="assets/evidence/escape-from-eternal-return-title.png" width="640" alt="Escape From Eternal Return 타이틀">

**[기획 지도 열기](https://sj97p.github.io/EscapeFromEternalReturn-CodeMap/)** · [구현 문서](docs/index.md)

| 기간 | 2026.04.17 ~ 2026.05.26 |
|---|---|
| 인원 | 3인 팀 |
| 맡은 일 | 팀장, 전체 플레이 흐름·시스템 요구사항 정리, 탐험·파밍·보관·제작 구현 |
| 기술 | Unity 6.3, C#, ScriptableObject, SQLite, Unity Input System |

## 어떤 재미를 기획했나

**위험을 감수해 들고 돌아온 전리품이 다음 탐험의 강함**이 됩니다. 살아서 탈출하면 전리품이 남고, 죽으면 입고 있던 장비와 인벤토리를 모두 잃습니다. 그래서 줍기, 보관, 제작을 따로 떨어진 기능이 아니라 다음 탐험으로 이어지는 한 흐름으로 설계했습니다.

- **파밍:** 인벤토리가 좁아 상자를 열 때마다 무엇을 챙기고 버릴지 고릅니다.
- **금지구역과 탈출:** 시간이 갈수록 머물 곳이 줄어 더 챙길지 지금 나갈지 정해야 합니다.
- **보관:** 살아 나와야 내 것이 되므로 들고 있는 물건이 많을수록 긴장됩니다.
- **제작:** 만들고 싶은 장비의 모자란 재료가 다음 탐험의 목표가 됩니다.

## 기획 지도

[![기획 지도. 탐험에서 제작까지 여섯 칸이 고리로 이어지고 칸 사이를 오가는 값이 적혀 있다](assets/atlas-map.png)](https://sj97p.github.io/EscapeFromEternalReturn-CodeMap/)

한 번의 탐험과 돌아온 뒤를 여섯 칸으로 나누고 칸 사이를 오가는 값을 적었습니다. 지도를 누르면 칸마다 플레이 화면과 문제, 판단, 코드가 열립니다.

## 직접 만든 것

### 플레이어 주변만 깨우는 탐험

<img src="assets/evidence/zone-culling.gif" width="480" alt="플레이어가 있는 지역과 옆 지역만 켜지는 지역 지도와 실행 화면">

플레이어가 있는 지역과 바로 옆 지역만 켜 둡니다. 어느 지역을 켤지 정하는 일과 실제로 켜고 끄는 일을 나눴고, 지역끼리의 이웃 관계는 데이터로 적었습니다. 몬스터와 상자는 구역이 처음 켜질 때 놓입니다.

[코드 흐름](https://sj97p.github.io/EscapeFromEternalReturn-CodeMap/#stage=explore/zone&code=flow) · [구현 문서](docs/systems/zone-culling.md)

### 어느 창에서나 같은 아이템 이동

인벤토리와 장비창, 상자, 창고가 하나의 이동 규칙을 씁니다. 한곳에서 두 칸을 확인한 뒤 옮기거나 합치거나 맞바꾸고, 도중에 실패하면 원래 칸으로 되돌립니다. 칸 수나 능력치 반영처럼 다른 점만 저장공간마다 따로 맡겼습니다. 뒤에 더한 창고는 화면과 연결부만 만들어 같은 흐름에 붙었습니다.

[코드 흐름](https://sj97p.github.io/EscapeFromEternalReturn-CodeMap/#stage=loot/move&code=flow) · [구현 문서](docs/systems/item-container-transaction.md)

### 정리한 그대로 남는 보관

<img src="assets/evidence/item-container-transaction.gif" width="480" alt="아이템을 옮겨 저장한 뒤 씬을 다시 실행하는 화면">

플레이어가 정리한 칸의 자리 그대로 저장하고 되살립니다. 죽으면 로비로 돌아가기를 기다리지 않고 그 순간 소지품을 비우고 저장합니다. 게임을 꺼도 "죽으면 모두 잃는다"는 규칙을 피할 수 없습니다.

[코드 흐름](https://sj97p.github.io/EscapeFromEternalReturn-CodeMap/#stage=store/save&code=flow) · [구현 문서](docs/systems/storage-persistence.md)

### 다음 목표를 보여 주는 제작 트리

<img src="assets/evidence/crafting-tree.gif" width="480" alt="장비를 고르면 필요한 재료가 트리로 펼쳐지는 제작대 화면">

만들 장비를 먼저 고르면 필요한 재료가 가장 아래까지 트리로 펼쳐집니다. 트리를 완성하는 일과 그리는 일을 나눠, 덜 완성된 트리가 화면에 나오지 않습니다. 만들기에 실패하면 재료가 그대로 남습니다.

[코드 흐름](https://sj97p.github.io/EscapeFromEternalReturn-CodeMap/#stage=craft/tree&code=flow) · [구현 문서](docs/systems/recursive-crafting-tree.md)

## 누가 무엇을 만들었나

| 담당 | 내용 |
|---|---|
| 직접 구현 | 현재 지역 판정과 구역 켜기, 몬스터·상자 배치, 상자 내용물, 아이템 이동, 인벤토리·장비창·창고, 탈출·죽음 처리와 저장, 제작, 씬 전환과 화면 패널 |
| 함께 구현 | 금지구역(규칙은 팀원, 흩어진 목록과 판정을 한곳으로 모은 것은 직접) |
| 팀원 구현 | 이동, 스킬·기본 공격·버프, 몬스터·보스, 낮·밤·새벽, 하이퍼루프, 안개·지붕·미니맵, 소리 |

## 코드 구성

폴더 하나가 기능 영역 하나입니다. 위에서 아래로만 참조하는 것을 원칙으로 삼고, 지역이 바뀌거나 플레이어가 죽는 것처럼 아래에서 위로 알릴 일은 이벤트로 전합니다.

```mermaid
flowchart TB
  TOP["Scenes · UI<br/>씬 준비와 마무리, 화면"] --> EXP["Exploration<br/>지역·구역, 배치, 안개, 하이퍼루프"]
  EXP --> ITEM["Crafting · Items<br/>제작, 아이템 이동과 보관"]
  ITEM --> UNIT["Monsters · Player<br/>몬스터·보스, 이동·스킬·능력치"]
  UNIT --> FIGHT["Combat · Feedback<br/>피해 규칙, 소리와 효과"]
  FIGHT --> BASE["DataManagement · Core<br/>표와 저장, 씬 전환·시간·재사용"]
```

이 저장소의 `src`에는 직접 만든 부분을 중심으로 코드만 담았습니다. 자세한 설계는 [구현 문서](docs/index.md)에 있습니다.
