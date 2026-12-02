# Escape From Eternal Return Code Map

![Escape From Eternal Return title](assets/evidence/escape-from-eternal-return-title.png)

**Escape From Eternal Return**은 전투·파밍·탈출 뒤 전리품을 보관·제작해 다음 탐험을 준비하는 Unity 기반 싱글 플레이 익스트랙션 생존 액션 RPG입니다.

## 프로젝트 개요

| 항목 | 내용 |
|---|---|
| 프로젝트 | Escape From Eternal Return |
| 장르 | 싱글 플레이 익스트랙션 생존 액션 RPG |
| 기간 | 2026.04.17 ~ 2026.05.26 |
| 인원 | 3인 팀 프로젝트 |
| 역할 | 팀장 / 전체 플레이 흐름 및 시스템 요구사항 설계 / 아이템·제작·저장·Zone 시스템 구현 및 통합 |
| 엔진·언어 | Unity 6.3 / C# |
| 핵심 기술 | ScriptableObject, SQLite, Unity Input System, URP, Physics Raycast |
| 직접 구현·재구성 | 아이템 컨테이너 통합 및 이동 시스템, 재귀 제작 트리·제작 처리, SQLite 저장·복원, RegionGraph 기반 Zone 활성화 최적화 |

<table>
  <tr>
    <td><a href="https://sj97p.github.io/EscapeFromEternalReturn-CodeMap/"><img src="assets/navigation/code-map-link.svg" width="420" alt="인터랙티브 코드맵"></a></td>
    <td><a href="https://sj97p.github.io/EscapeFromEternalReturn-CodeMap/#case=item-container"><img src="assets/navigation/gameplay-evidence-link.svg" width="420" alt="아이템 이동 시연"></a></td>
  </tr>
</table>

## 한 판의 플레이 흐름과 사례

```mermaid
flowchart LR
    explore["탐험<br/>현재 지역과 주변을 이동"] --> loot["파밍·보관<br/>전리품을 모아 탈출한 뒤 정리"]
    loot --> craft["제작<br/>목표 장비의 재료를 확인하고 조합"]
    craft --> explore
```

| 흐름 | 플레이에서 일어나는 일 | 사례 (코드맵) |
| --- | --- | --- |
| 01 · 탐험 | 플레이어가 지역을 이동하면 현재 지역과 인접 지역의 맵·몬스터·상자만 활성 상태로 유지합니다. | [Region 기반 Zone 활성화](https://sj97p.github.io/EscapeFromEternalReturn-CodeMap/#case=zone-culling) |
| 02 · 파밍·보관 | 탐험에서 얻은 전리품을 인벤토리로 옮기고, 탈출 후 창고에 보관하거나 장비를 교체합니다. | [서로 다른 저장공간의 아이템 이동 규칙](https://sj97p.github.io/EscapeFromEternalReturn-CodeMap/#case=item-container) |
| 03 · 제작 | 목표 장비를 선택해 최하위 재료와 보유 수량을 확인하고, 필요한 중간 재료를 순서대로 제작합니다. | [목표 장비를 위한 재귀 제작 트리](https://sj97p.github.io/EscapeFromEternalReturn-CodeMap/#case=crafting-tree) |
