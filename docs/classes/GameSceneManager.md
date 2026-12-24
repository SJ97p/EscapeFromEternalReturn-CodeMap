# GameSceneManager

씬을 옮길 때 떠나기, 불러오기, 들어오기를 정해진 순서로 진행합니다.

지금 씬의 마무리가 끝난 뒤 새 씬을 불러오고, 새 씬의 시작을 부릅니다. 전환 중에 들어온 요청은 받지 않습니다.

## 구조

```mermaid
classDiagram
    class GameSceneManager {
        +GameScene CurrentScene
        +bool IsChangingScene
        -SceneController currentSceneController
        +ChangeScene(nextScene)
        -ChangeSceneRoutine(nextScene, sceneName) IEnumerator
    }
    GameSceneManager ..> GameSceneTable
    GameSceneManager --> SceneController
```

## 주요 구성

- `CurrentScene`: 지금 있는 씬입니다.
- `IsChangingScene`: 전환 중인지 알려 줍니다. 전환이 겹치지 않게 막는 데 씁니다.
- `currentSceneController`: 지금 씬의 시작과 마무리를 맡은 컨트롤러입니다.
- `ChangeScene`: 옮길 씬을 받아 전환을 시작합니다. `GameSceneTable`에 없는 씬이면 옮기지 않습니다.
- `ChangeSceneRoutine`: 지금 씬의 마무리부터 새 씬의 시작까지 순서대로 진행합니다.

## 코드

- [GameSceneManager.cs](../../src/Assets/00_Scripts/Core/SceneFlow/GameSceneManager.cs)
- [GameSceneTable.cs](../../src/Assets/00_Scripts/Core/SceneFlow/GameSceneTable.cs)

## 관련 문서

- [씬 전환과 화면 패널](../systems/scene-ui-lifecycle.md)
