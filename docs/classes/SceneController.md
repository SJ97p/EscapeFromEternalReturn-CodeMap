# SceneController

모든 씬이 같은 순서로 준비하고, 들어오고, 떠나게 하는 공통 바탕입니다.

씬마다 할 일은 다르지만 부르는 순서는 같습니다. 씬은 필요한 시점의 함수만 채우면 됩니다.

## 구조

```mermaid
classDiagram
    class SceneController {
        <<abstract>>
        +GameScene SceneType
        +BGMType BGM
        +Initialize(context)
        +Enter()
        +Exit()
    }
    SceneController --> SceneEnterContext
    SceneController <|-- InGameSceneController
    SceneController <|-- LobbySceneController
```

## 주요 구성

- `SceneType`: 이 컨트롤러가 맡은 씬이 무엇인지 알려 줍니다.
- `BGM`: 씬의 배경음악 종류입니다. 따로 정하지 않으면 타이틀 음악입니다.
- `Initialize`: 떠나온 씬의 정보를 받아 씬을 준비합니다.
- `Enter`: 준비가 끝난 뒤 씬을 시작합니다.
- `Exit`: 다음 씬을 불러오기 전에 마무리합니다.

## 코드

- [SceneController.cs](../../src/Assets/00_Scripts/Core/SceneFlow/SceneController.cs)

## 관련 문서

- [씬 전환과 화면 패널](../systems/scene-ui-lifecycle.md)
