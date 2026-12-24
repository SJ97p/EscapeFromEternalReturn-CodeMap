# 아이템 이동 규칙

상자에서 주운 전리품은 플레이어가 위험을 감수하고 얻은 재산입니다. 어느 창에서 어느 창으로 옮기든 아이템이 늘거나 사라지지 않아야 합니다. 그래서 아래 네 창의 클릭 이동, 끌어 놓기, 자동 줍기는 모두 `UIItemMoveManager` 한곳을 지납니다.

## 네 창을 같은 방법으로 다룹니다

상자, 인벤토리, 창고, 장비창은 모두 `IItemContainer`라는 약속을 지킵니다. 칸을 읽고, 적고, 비우는 방법이 같습니다. 창 종류에 따라 달라지는 합치기와 교환 조건은 `ItemMoveRule`이 두 칸의 값만 보고 정합니다. 장비 부위에 맞는 칸은 `UIItemMoveManager`가 `EquipmentSlotRule`에 물어 함께 넘깁니다.

상자, 인벤토리, 창고의 어댑터는 `StorageItemContainer`를 이어받아 칸을 다루는 코드를 함께 씁니다. 장비창은 부위와 능력치를 함께 다뤄 어댑터를 따로 둡니다. 창마다 다른 점은 각 창의 어댑터가 압니다.

| 창 | 크기 | 특별한 조건 |
| --- | --- | --- |
| 인벤토리 | 5×2 | 소비 아이템을 클릭하면 옮기기 전에 먼저 사용합니다 |
| 창고 | 7×10 | 없음 |
| 상자 | 4×3 | 열어 두면 아이템이 한 칸씩 인벤토리로 들어옵니다 |
| 장비창 | 5×1 | 부위가 맞는 장비를 한 칸에 하나만 받습니다 |

```mermaid
flowchart TD
    Input[클릭·드래그] --> Move[UIItemMoveManager]
    Pickup[LootAutoPickup] --> Move
    Move -->|어디로 보낼까| Policy[QuickMoveDestinationPolicy]
    Move -->|어느 칸이 받을까| Picker[ReceivingSlotPicker]
    Move -->|어느 부위일까| Slot[EquipmentSlotRule]
    Move -->|어떤 이동일까| Rule[ItemMoveRule]
    Move -->|칸 확인·기록| Container[IItemContainer]
    Container --> Adapters[창마다 다른 어댑터]
    Adapters --> Storage[Storage]
    Storage -->|칸이 바뀌었다고 알림| Windows[창 화면]
```

## 옮기는 순서

1. 두 칸이 있는 칸인지, 출발한 칸에 아이템이 있는지 확인합니다.
2. `ItemMoveRule`이 두 칸을 보고 합치기, 맞바꾸기, 빈칸으로 옮기기, 한 개만 끼우기 가운데 하나로 정합니다. 옮길 수 없으면 여기서 멈춥니다.
3. 도착한 칸이 비어 있으면 옮깁니다. 같은 아이템이면 한 칸의 최대 수량까지 합칩니다.
4. 다른 아이템이 있으면 맞바꿉니다. 다른 창끼리 맞바꾸기는 인벤토리와 장비창 사이에서만 됩니다.
5. 한쪽만 적히고 다른 쪽이 실패하면 먼저 적은 칸을 되돌립니다.

칸이 바뀌면 `Storage`가 `Changed`로 알리고, 그 저장공간을 보여 주는 창이 스스로 다시 그립니다. 옮기는 코드는 화면을 부르지 않습니다.

## 한 번 클릭하면 어디로 가나

플레이어가 열어 둔 창을 보고 목적지를 정합니다. 이 순서는 `QuickMoveDestinationPolicy`에만 있습니다. 창이 열려 있는지는 등록된 창에 그때그때 묻습니다.

- 상자, 창고, 장비창에서 클릭하면 인벤토리로 옵니다.
- 인벤토리에서 소모품을 클릭하면 먼저 사용해 봅니다. 체력이 가득 차 쓰지 않았거나 다른 아이템이면 상자 창, 창고 순서로 열린 곳에 보냅니다.
- 둘 다 닫혀 있고 장비창이 열려 있으면, 장비일 때만 장비창으로 보냅니다. 이미 낀 장비가 있으면 맞바꿉니다.

보낼 창의 어느 칸이 받을지는 `ReceivingSlotPicker`가 정합니다. 같은 아이템이 덜 찬 칸을 먼저 고르고, 없으면 빈칸을 고릅니다. 묶음이 한 칸에 다 들어가지 않으면 남은 수량을 다음 칸으로 이어 보냅니다. 장비창으로 보낼 때는 부위에 맞는 칸에 한 개만 끼웁니다.

## 장비 부위와 능력치

`EquipmentSlotRule`이 투구, 액세서리, 갑옷, 무기, 신발 순서로 칸 번호를 정합니다. 끌어 놓기와 클릭이 같은 답을 쓰므로, 투구는 어떻게 옮겨도 투구 칸에만 들어갑니다. 장비를 끼고 벗으면 `EquipmentStatApplier`가 벗은 장비의 능력치를 빼고 새 장비의 능력치를 더합니다.

## 상자에서 자동으로 줍기

상자를 열면 1초 뒤부터 0.2초마다 한 칸씩 인벤토리로 들어옵니다. 한 번에 그 칸의 묶음 전체나 합칠 수 있는 만큼을 옮깁니다. 추출할 수 있는 아이템만 줍습니다. 창을 닫거나 인벤토리에 자리가 없으면 멈춥니다. `LootAutoPickup`은 줍는 시점과 주울 칸만 고르고, 받을 칸 고르기와 옮기기는 클릭했을 때와 같은 규칙을 씁니다.

## 씬이 바뀔 때

창이 씬과 함께 사라지면 `ReleaseContainer`가 그 창의 저장공간을 등록에서 뺍니다. 없는 창으로 아이템을 보내는 일을 막습니다.

## 남은 한계

- 클릭으로 보낼 창이 가득 차면 다음 후보 창을 찾지 않고 그대로 둡니다.
- 옮기기 전후의 전체 수량을 자동으로 비교하는 검사가 없습니다.

## 코드

- [UIItemMoveManager](../../src/Assets/00_Scripts/Items/Containers/UIItemMoveManager.cs): `CanMove`가 확인하고, `TryMove`가 옮기고 되돌리며, `TryAutoMove`가 클릭을 처리합니다
- [ItemMoveRule](../../src/Assets/00_Scripts/Items/Containers/ItemMoveRule.cs): 두 칸의 값으로 정하는 이동 종류
- [ReceivingSlotPicker](../../src/Assets/00_Scripts/Items/Storage/ReceivingSlotPicker.cs): 아이템을 받을 칸
- [IItemContainer](../../src/Assets/00_Scripts/Items/Containers/IItemContainer.cs): 네 창이 지키는 약속
- [StorageItemContainer](../../src/Assets/00_Scripts/Items/Containers/StorageItemContainer.cs): 상자, 인벤토리, 창고 어댑터의 공통 바탕
- [QuickMoveDestinationPolicy](../../src/Assets/00_Scripts/Items/Containers/QuickMoveDestinationPolicy.cs): 클릭했을 때의 목적지
- [EquipmentSlotRule](../../src/Assets/00_Scripts/Items/Containers/EquipmentSlotRule.cs): 부위와 칸의 짝
- [EquipmentStatApplier](../../src/Assets/00_Scripts/Items/Containers/EquipmentStatApplier.cs): 끼고 벗은 장비의 능력치
- [LootAutoPickup](../../src/Assets/00_Scripts/Items/Loot/LootAutoPickup.cs): 상자에서 자동으로 줍기
