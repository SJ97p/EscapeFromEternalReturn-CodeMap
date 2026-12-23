# UIPanel

인벤토리, 장비창, 창고, 상자 창이 함께 쓰는 화면의 바탕입니다.

화면마다 ID가 하나씩 있고, 열기·닫기·새로 그리기를 부르는 방법이 같습니다.

## 구조

```mermaid
classDiagram
    class UIPanel {
        +UIPanelId PanelId
        +bool IsOpen
        +Open()
        +Close()
        +Toggle()
        +RefreshAll()
    }
    NewUIManager --> UIPanel
```

## 주요 구성

- `PanelId`: 이 화면을 찾을 때 쓰는 ID입니다.
- `IsOpen`: 화면이 켜져 있는지 알려 줍니다.
- `Open`: 화면을 켭니다.
- `Close`: 화면을 끕니다.
- `Toggle`: 켜져 있으면 끄고, 꺼져 있으면 켭니다.
- `RefreshAll`: 바뀐 내용을 다시 그립니다. 그리는 방법은 화면마다 채웁니다.

## 코드

- [UIPanel.cs](../../src/Assets/00_Scripts/Core/Panels/UIPanel.cs)

## 관련 문서

- [씬 전환과 화면 패널](../systems/scene-ui-lifecycle.md)
