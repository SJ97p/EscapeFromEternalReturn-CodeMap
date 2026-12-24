# 씬 전환과 화면 패널

타이틀, 로비, 탐험을 오갈 때 늘 같은 순서로 떠나고 들어옵니다. 화면은 ID 하나로 열고 닫습니다. 씬마다 할 일은 그 씬의 컨트롤러에 있어, 새 씬은 `GameScene`과 `GameSceneTable`의 씬 이름 표에 더하면 같은 전환 순서를 씁니다.

## 씬을 옮기는 순서

```mermaid
flowchart TD
    Request[씬 전환 요청] --> Exit[지금 씬의 Exit]
    Exit --> Load[새 씬 불러오기]
    Load --> Enter[새 씬의 Enter]
```

`GameSceneManager`가 이 순서를 지키고, 전환 중에 들어온 요청은 받지 않습니다. 씬 종류와 씬 이름은 `GameSceneTable` 한 곳에서 잇고, 표에 없는 씬으로는 옮기지 않습니다.

씬마다 할 일은 `SceneController`를 이어받은 클래스가 채웁니다.

- `InGameSceneController`: 이번 탐험의 금지구역 상태를 만들고 시간을 흐르게 하며, 플레이어가 죽으면 지닌 아이템을 비우고 저장합니다.
- `LobbySceneController`: 들어올 때와 떠날 때 저장합니다.

두 씬이 똑같이 하는 일은 `StorageHudBinding`에 있습니다. 저장된 아이템을 다 읽을 때까지 기다린 뒤 장비창과 인벤토리를 저장공간에 연결합니다.

## 화면을 여는 순서

```mermaid
flowchart LR
    Button[UIPanelButton] -->|화면 ID| Manager[NewUIManager]
    Manager -->|열기·닫기| Panel[UIPanel]
```

`NewUIManager`는 씬이 열릴 때 화면들을 찾아 `UIPanelId`로 등록합니다. `UIPanelButton`은 화면 ID만 알고 열기와 닫기를 부탁합니다. 인벤토리, 장비창, 창고, 상자 창은 모두 `UIPanel`을 이어받아 열기·닫기·새로 그리기를 같은 방법으로 받습니다.

## 남은 한계

- 씬을 옮길 때 다음 씬에 값을 건네는 방법은 없습니다.
- 어떤 화면끼리 함께 열어도 되는지 정한 규칙은 없습니다.

## 코드

- [GameSceneManager](../../src/Assets/00_Scripts/Core/SceneFlow/GameSceneManager.cs): 전환 순서
- [SceneController](../../src/Assets/00_Scripts/Core/SceneFlow/SceneController.cs): 씬마다 채울 함수
- [GameSceneTable](../../src/Assets/00_Scripts/Core/SceneFlow/GameSceneTable.cs): 씬 종류와 씬 이름의 표
- [StorageHudBinding](../../src/Assets/00_Scripts/Scenes/Controllers/StorageHudBinding.cs): 장비창과 인벤토리를 저장공간에 연결
- [NewUIManager](../../src/Assets/00_Scripts/Core/Panels/NewUIManager.cs): 화면 등록과 열기·닫기
- [UIPanel](../../src/Assets/00_Scripts/Core/Panels/UIPanel.cs), [UIPanelButton](../../src/Assets/00_Scripts/Core/Panels/UIPanelButton.cs): 화면과 버튼
