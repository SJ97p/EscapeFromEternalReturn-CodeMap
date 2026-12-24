# StorageRepository

저장용 데이터를 SQLite 표에 넣고, 저장 슬롯 번호로 다시 꺼냅니다.

보관 아이템의 표를 읽고 쓰는 일을 여기로 모읍니다. 나머지 코드는 StorageData만 주고받습니다.

## 구조

```mermaid
classDiagram
    class StorageRepository {
        -DBLoader _dbLoader
        +GetBySaveId(saveId) IEnumerable~StorageData~
        +Add(data)
        +ReplaceAllBySaveId(saveId, items) bool
        +MapFromRow(row) StorageData
        +GetAll() IEnumerable~StorageData~
    }
    StorageRepository --> DBLoader
    StorageRepository --> StorageData
    StorageRepository --> StorageItem
```

## 주요 구성

- `_dbLoader`: SQLite 연결을 얻는 곳입니다.
- `GetBySaveId`: 그 저장 슬롯의 아이템만 꺼냅니다.
- `Add`: 칸 하나를 표의 행으로 넣습니다.
- `ReplaceAllBySaveId`: 그 저장 슬롯의 행을 모두 지우고 새 목록을 넣는 일을 한 트랜잭션으로 합니다. 도중에 실패하면 아무것도 바꾸지 않고 거짓을 돌려줍니다. 저장할 때 `SaveManager`가 부릅니다.
- `MapFromRow`: 표의 행을 저장용 데이터로 바꿉니다.
- `GetAll`: 모든 저장 슬롯의 아이템을 꺼냅니다.

## 코드

- [StorageRepository.cs](../../src/Assets/00_Scripts/DataManagement/Saves/StorageRepository.cs)

## 관련 문서

- [저장과 불러오기](../systems/storage-persistence.md)
