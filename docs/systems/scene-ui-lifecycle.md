# 씬 전환과 화면 패널

타이틀, 로비, 탐험을 오갈 때 늘 같은 순서로 떠나고 들어옵니다. 화면은 ID 하나로 열고 닫습니다. 씬마다 할 일은 그 씬의 컨트롤러에 있어, 새 씬은 `GameScene`과 `GameSceneManager`의 씬 이름 목록에 더하면 같은 전환 순서를 씁니다.

## 씬을 옮기는 순서

```mermaid
flowchart TD
    Request[씬 전환 요청] --> Exit[지금 씬의 Exit]
    Exit --> Load[새 씬 불러오기]
    Load --> Init[새 씬의 Initialize]
    Init --> Enter[새 씬의 Enter]
```

`GameSceneManager`가 이 순서를 지키고, 전환 중에 들어온 요청은 받지 않습니다. `Initialize`에는 어느 씬에서 왔는지가 담긴 `SceneEnterContext`가 넘어갑니다.

씬마다 할 일은 `SceneController`를 이어받은 클래스가 채웁니다.

- `InGameSceneController`: 이번 탐험의 금지구역 상태를 만들고, 플레이어가 죽으면 지닌 아이템을 비우고 저장합니다.
- `LobbySceneController`: 들어올 때와 떠날 때 저장합니다.

## 화면을 여는 순서

```mermaid
flowchart LR
    Button[UIPanelButton] -->|화면 ID| Manager[NewUIManager]
    Manager -->|열기·닫기| Panel[UIPanel]
```

`NewUIManager`는 씬이 열릴 때 화면들을 찾아 `UIPanelId`로 등록합니다. `UIPanelButton`은 화면 ID만 알고 열기와 닫기를 부탁합니다. 인벤토리, 장비창, 창고, 상자 창은 모두 `UIPanel`을 이어받아 열기·닫기·새로 그리기를 같은 방법으로 받습니다.

## 남은 한계

- 다음 씬에 값을 건네는 자리는 있지만 지금 쓰는 곳은 없습니다.
- 어떤 화면끼리 함께 열어도 되는지 정한 규칙은 없습니다.

## 코드

- [GameSceneManager](../../src/Assets/00_Scripts/Core/SceneFlow/GameSceneManager.cs): 전환 순서
- [SceneController](../../src/Assets/00_Scripts/Core/SceneFlow/SceneController.cs): 씬마다 채울 함수
- [SceneEnterContext](../../src/Assets/00_Scripts/Core/SceneFlow/SceneEnterContext.cs): 다음 씬에 건네는 정보
- [NewUIManager](../../src/Assets/00_Scripts/Core/Panels/NewUIManager.cs): 화면 등록과 열기·닫기
- [UIPanel](../../src/Assets/00_Scripts/Core/Panels/UIPanel.cs), [UIPanelButton](../../src/Assets/00_Scripts/Core/Panels/UIPanelButton.cs): 화면과 버튼
