# SceneController

모든 씬이 같은 순서로 들어오고 떠나게 하는 공통 바탕입니다.

씬마다 할 일은 다르지만 부르는 순서는 같습니다. 씬은 필요한 시점의 함수만 채우면 됩니다.

## 구조

```mermaid
classDiagram
    class SceneController {
        <<abstract>>
        +Enter()
        +Exit()
    }
    GameSceneManager --> SceneController
    SceneController <|-- InGameSceneController
    SceneController <|-- LobbySceneController
```

## 주요 구성

- `Enter`: 씬을 다 불러온 뒤 씬을 시작합니다.
- `Exit`: 다음 씬을 불러오기 전에 마무리합니다.

## 코드

- [SceneController.cs](../../src/Assets/00_Scripts/Core/SceneFlow/SceneController.cs)

## 관련 문서

- [씬 전환과 화면 패널](../systems/scene-ui-lifecycle.md)
