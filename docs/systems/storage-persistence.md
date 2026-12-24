# 저장과 불러오기

살아서 가져온 전리품은 정리한 자리 그대로 남아야 다음 탐험의 준비가 됩니다. 게임을 껐다 켜도 같은 아이템이 같은 칸에 돌아옵니다.

## 언제 저장하나

| 때 | 하는 일 | 맡은 곳 |
| --- | --- | --- |
| 로비에 들어올 때 | 가져온 전리품을 저장합니다 | `LobbySceneController` |
| 로비를 떠날 때 | 정리한 상태를 저장합니다 | `LobbySceneController` |
| 탐험에서 죽는 순간 | 인벤토리와 장비를 비우고 저장합니다 | `InGameSceneController` |

죽으면 3초 뒤 로비로 돌아갑니다. 비우고 저장하는 일은 돌아간 뒤가 아니라 죽는 순간에 합니다. 그래서 그 3초 사이에 게임을 꺼도 잃은 아이템이 되살아나지 않습니다. 창고에 둔 아이템은 그대로 남습니다. 이미 탈출해 로비로 넘어가는 중이면 살아서 나간 것으로 봅니다.

## 게임 중의 칸과 저장 파일의 행

게임 중에는 가로와 세로로 찾는 칸 배열이 다루기 쉽습니다. 저장 파일에는 어느 저장 슬롯의 어느 공간에 무엇이 몇 개, 어느 자리에 있는지가 필요합니다. 그래서 저장할 때만 칸을 `StorageData`로 바꿉니다. 화면을 고쳐도 저장 형식은 그대로입니다.

```mermaid
flowchart LR
    Runtime[인벤토리·창고·장비창] -->|채워진 칸만| Data[StorageData]
    Data --> Save[SaveManager]
    Save --> Repo[StorageRepository]
    Repo --> DB[(SQLite)]
    DB -->|저장 슬롯 번호로 찾기| Load[불러온 StorageData]
    Load -->|공간별로 나눔| Restored[같은 자리로 되살린 칸]
```

`NewStorageManager`가 인벤토리(5×2), 창고(7×10), 장비창(5×1)을 들고 있습니다. `SaveManager`는 채워진 칸을 `StorageRepository`에 넘기고, `StorageRepository`는 그 저장 슬롯의 행을 지우고 새로 넣는 일을 한 트랜잭션으로 묶습니다. 도중에 실패하면 이전 저장이 그대로 남습니다. 저장된 칸을 읽어 오기 전에는 저장하지 않아, 빈 칸으로 저장 파일을 덮지 않습니다. 아이템 정보와 레시피처럼 바뀌지 않는 데이터는 ScriptableObject에 따로 둡니다.

## 남은 한계

- 저장에 실패해도 화면에 알리지 않습니다.
- 저장 슬롯은 번호로 나뉘지만 게임은 0번 슬롯만 불러옵니다.
- 칸 수를 줄이면 범위를 벗어난 자리의 아이템은 불러오지 않습니다.
- 탐험 중에 창을 닫으면 따로 저장하지 않아, 다시 켜면 마지막으로 저장한 상태로 돌아갑니다. 탐험 씬의 `LoadLobby`와 `QuitGame`은 지금 상태를 먼저 저장합니다.

## 코드

- [InGameSceneController](../../src/Assets/00_Scripts/Scenes/Controllers/InGameSceneController.cs): `HandlePlayerDead`가 죽는 순간 비우고 저장합니다
- [LobbySceneController](../../src/Assets/00_Scripts/Scenes/Controllers/LobbySceneController.cs): 들어오고 떠날 때 저장합니다
- [NewStorageManager](../../src/Assets/00_Scripts/Items/Storage/NewStorageManager.cs): 세 저장공간과 `LoseCarriedItems`
- [Storage](../../src/Assets/00_Scripts/Items/Storage/Storage.cs): `ExportToStorageData`가 채워진 칸만 내보냅니다
- [SaveManager](../../src/Assets/00_Scripts/Items/Saves/SaveManager.cs): 저장하고 불러오는 순서
- [StorageRepository](../../src/Assets/00_Scripts/DataManagement/Saves/StorageRepository.cs): `StorageData`와 SQLite 행을 서로 바꾸고, `ReplaceAllBySaveId`가 한 저장 슬롯을 통째로 바꿔 넣습니다
