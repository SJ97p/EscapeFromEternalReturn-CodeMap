# NewUIManager

화면을 ID로 등록해 두고, 요청이 오면 열고 닫습니다.

부르는 쪽은 화면의 ID만 압니다. 화면이 하나라도 열려 있는지도 알려 주어, 뒤쪽 맵이 함께 클릭되지 않게 막는 데 쓸 수 있습니다.

## 구조

```mermaid
classDiagram
    class NewUIManager {
        -Dictionary~UIPanelId, UIPanel~ panelMap
        -HashSet~UIPanel~ openedPanels
        -RebuildPanelMap()
        +Open(id)
        +Close(id)
        +Toggle(id)
        +Get(id) T
        +bool IsWorldInputBlocked
    }
    NewUIManager --> UIPanel
```

## 주요 구성

- `panelMap`: ID로 찾을 수 있게 모아 둔, 지금 씬의 화면들입니다.
- `openedPanels`: 지금 열려 있는 화면들입니다.
- `RebuildPanelMap`: 씬이 열릴 때 화면들을 찾아 ID로 다시 등록합니다.
- `Open`: 그 ID의 화면을 엽니다. 상자처럼 보여 줄 데이터를 함께 넘길 수도 있습니다.
- `Close`: 그 ID의 화면을 닫습니다.
- `Toggle`: 열려 있으면 닫고, 닫혀 있으면 엽니다.
- `Get`: 그 ID의 화면을 원하는 형식으로 찾아 줍니다.
- `IsWorldInputBlocked`: 열림으로 등록된 화면이 하나라도 있으면 참입니다.

## 코드

- [NewUIManager.cs](../../src/Assets/00_Scripts/Core/Panels/NewUIManager.cs)

## 관련 문서

- [씬 전환과 화면 패널](../systems/scene-ui-lifecycle.md)
