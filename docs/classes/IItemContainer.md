# IItemContainer

인벤토리, 창고, 상자, 장비창을 같은 방법으로 다루기 위한 약속입니다.

저장공간이 늘어도 칸을 옮기고 되돌리는 코드는 그대로 쓰고, 그 창만의 합치기·교환 조건은 `ItemMoveRule`에 더합니다. `Storage`를 그대로 감싸는 창은 `StorageItemContainer`를 이어받아 종류만 정하면 됩니다.

## 구조

```mermaid
classDiagram
    class IItemContainer {
        <<interface>>
        +ItemContainerType ContainerType
        +int Width
        +int Height
        +IsValidSlot(x, y) bool
        +IsEmpty(x, y) bool
        +GetItemId(x, y) int
        +GetAmount(x, y) int
        +SetSlot(x, y, itemId, amount) bool
        +ClearSlot(x, y) bool
        +CanDrop(payload, toX, toY) bool
        +HandleDrop(payload, toX, toY) bool
        +HandleClick(x, y) bool
    }
    IItemContainer <|.. StorageItemContainer
    StorageItemContainer <|-- InventoryContainerAdapter
    StorageItemContainer <|-- StorageContainerAdapter
    StorageItemContainer <|-- TargetInventoryContainerAdapter
    IItemContainer <|.. EquipmentAdapter
```

## 주요 구성

- `ContainerType`: 인벤토리인지, 창고인지 같은 저장공간의 종류입니다.
- `Width`: 가로 칸 수입니다.
- `Height`: 세로 칸 수입니다.
- `IsValidSlot`: 있는 칸인지 확인합니다.
- `IsEmpty`: 빈칸인지 확인합니다.
- `GetItemId`: 칸에 든 아이템의 ID를 읽습니다.
- `GetAmount`: 칸에 든 아이템의 수량을 읽습니다.
- `SetSlot`: 칸에 아이템과 수량을 적습니다. 받을 수 없으면 거짓을 돌려줍니다.
- `ClearSlot`: 칸을 비웁니다.
- `CanDrop`: 끌고 온 아이템을 그 칸에 놓을 수 있는지 확인합니다.
- `HandleDrop`: 끌고 온 아이템을 놓습니다.
- `HandleClick`: 칸을 클릭했을 때 할 일을 정합니다.

화면을 다시 그리는 일은 약속에 없습니다. 칸이 바뀌면 `Storage`가 알리고 창이 그 알림을 받아 그립니다.

## 코드

- [IItemContainer.cs](../../src/Assets/00_Scripts/Items/Containers/IItemContainer.cs)
- [StorageItemContainer.cs](../../src/Assets/00_Scripts/Items/Containers/StorageItemContainer.cs)

## 관련 문서

- [아이템 이동 규칙](../systems/item-container-transaction.md)
