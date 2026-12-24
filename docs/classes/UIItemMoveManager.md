# UIItemMoveManager

`Storage`를 쓰는 창 네 개의 클릭 이동, 끌어 놓기, 자동 줍기가 모두 지나는 한곳입니다. 두 칸을 읽어 `ItemMoveRule`에 어떤 이동인지 묻고, 그 답대로 옮기며, 도중에 실패하면 되돌립니다.

두 칸을 확인한 뒤에만 옮깁니다. 한쪽을 적고 다른 쪽을 적지 못하면 먼저 적은 칸을 되돌려, 아이템이 늘거나 사라지지 않게 합니다.

## 구조

```mermaid
classDiagram
    class UIItemMoveManager {
        -Dictionary~ItemContainerType, IItemContainer~ containers
        -Dictionary~ItemContainerType, UIPanel~ windows
        +RegisterContainer(container, window)
        +ReleaseContainer(container)
        +CanMove(fromType, fromX, fromY, toType, toX, toY) bool
        +TryMove(fromType, fromX, fromY, toType, toX, toY) bool
        -Decide(fromType, fromX, fromY, toType, toX, toY) ItemMoveKind
        -EquipOneFromStack(from, fromSlot, equipment, equipSlot) bool
        -Merge(from, fromSlot, to, toSlot) bool
        +TryAutoMove(fromType, fromX, fromY) bool
        +TryMoveToContainer(fromType, fromX, fromY, toType) bool
        +IsUIOpen(type) bool
    }
    UIItemMoveManager --> IItemContainer
    UIItemMoveManager --> UIPanel
    UIItemMoveManager ..> ItemMoveRule
    UIItemMoveManager ..> QuickMoveDestinationPolicy
    UIItemMoveManager ..> ReceivingSlotPicker
    UIItemMoveManager ..> EquipmentSlotRule
```

## 주요 구성

- `containers`: 종류로 찾을 수 있게 등록해 둔 저장공간들입니다.
- `windows`: 저장공간을 보여 주는 창입니다. 열려 있는지 물을 때 씁니다.
- `RegisterContainer`: 저장공간과 그 창을 종류별로 등록합니다.
- `ReleaseContainer`: 씬이 바뀌어 창이 사라질 때 그 창의 저장공간을 등록에서 뺍니다. 새 창이 이미 등록했으면 그대로 둡니다.
- `CanMove`: 옮기거나, 합치거나, 맞바꿀 수 있는지 확인합니다. 다른 창끼리 맞바꾸기는 인벤토리와 장비창 사이에서만 됩니다.
- `TryMove`: `ItemMoveRule`이 정한 종류대로 합치거나, 맞바꾸거나, 옮깁니다. 도중에 실패하면 되돌립니다.
- `Decide`: 두 칸의 값을 읽어 `ItemMoveRule`에 넘깁니다. `CanMove`와 `TryMove`가 이 답 하나를 함께 씁니다.
- `EquipOneFromStack`: 겹쳐 있는 장비는 한 개만 끼우고 나머지는 원래 칸에 남깁니다.
- `Merge`: 같은 아이템을 한 칸에 담을 수 있는 최대 수량까지 합칩니다.
- `TryAutoMove`: 클릭한 아이템을 QuickMoveDestinationPolicy가 고른 곳으로 보냅니다. 일부만 들어가면 남은 수량을 다음 칸으로 이어 보냅니다.
- `TryMoveToContainer`: 목적지에서 받을 칸을 찾아 한 번 옮깁니다. 장비창이면 부위에 맞는 칸이고, 다른 창이면 ReceivingSlotPicker가 고릅니다. 자동 줍기도 이 함수를 부릅니다.
- `IsUIOpen`: 등록된 창에 물어 그 창이 열려 있는지 알려 줍니다. 인벤토리는 늘 열린 것으로 봅니다.

## 코드

- [UIItemMoveManager.cs](../../src/Assets/00_Scripts/Items/Containers/UIItemMoveManager.cs)
- [ItemMoveRule.cs](../../src/Assets/00_Scripts/Items/Containers/ItemMoveRule.cs)
- [ReceivingSlotPicker.cs](../../src/Assets/00_Scripts/Items/Storage/ReceivingSlotPicker.cs)

## 관련 문서

- [아이템 이동 규칙](../systems/item-container-transaction.md)
