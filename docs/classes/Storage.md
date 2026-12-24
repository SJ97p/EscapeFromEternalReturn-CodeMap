# Storage

인벤토리, 창고, 장비창, 상자가 똑같이 쓰는 칸 묶음입니다.

칸에 무엇이 몇 개 있는지만 압니다. 어느 화면에 그려지는지는 모르고, 내용이 바뀌었다는 사실만 알립니다. 크기는 창고 7×10, 인벤토리 5×2, 장비창 5×1, 상자 4×3입니다.

## 구조

```mermaid
classDiagram
    class Storage {
        -StorageSlot[,] slots
        +Action Changed
        +LoadFromDB(rows)
        +GetSlot(x, y) StorageSlot
        +SetItem(x, y, itemId, amount)
        +ClearSlot(x, y)
        +ClearAll()
        +CaptureItems()
        +RestoreItems(items)
        +AddItem(itemId, amount) bool
        +ExportToStorageData(storageType, saveId) List~StorageData~
    }
    Storage *-- StorageSlot
    Storage --> StorageData
    Storage ..> ReceivingSlotPicker
```

## 주요 구성

- `slots`: 가로와 세로 자리로 찾는 칸들입니다.
- `Changed`: 칸의 내용이 바뀐 뒤에 알리는 이벤트입니다. 저장공간을 보여 주는 창과 제작대가 듣고 다시 그립니다.
- `LoadFromDB`: 칸을 모두 비운 뒤, 저장된 자리와 수량대로 채웁니다.
- `GetSlot`: 그 자리의 칸을 찾아 줍니다.
- `SetItem`: 칸에 아이템과 수량을 적습니다.
- `ClearSlot`: 칸 하나를 비웁니다.
- `ClearAll`: 모든 칸을 비웁니다. 탐험에서 죽었을 때 인벤토리와 장비창에 씁니다.
- `CaptureItems`: 모든 칸의 아이템과 수량을 복사해 둡니다.
- `RestoreItems`: 복사해 둔 내용대로 모든 칸을 되돌립니다.
- `AddItem`: 같은 아이템이 덜 찬 칸부터 채우고, 남으면 빈칸에 넣습니다. 받을 칸은 클릭 이동과 똑같이 `ReceivingSlotPicker`가 고릅니다.
- `ExportToStorageData`: 채워진 칸만 저장용 데이터로 바꿉니다.

## 코드

- [Storage.cs](../../src/Assets/00_Scripts/Items/Storage/Storage.cs)

## 관련 문서

- [저장과 불러오기](../systems/storage-persistence.md)
- [아이템 이동 규칙](../systems/item-container-transaction.md)
