# 클래스 관계

폴더마다 중심이 되는 클래스와 그 사이의 참조입니다. 위쪽 폴더의 클래스가 아래쪽 폴더의 클래스를 부릅니다. 폴더를 나눈 기준은 [전체 구조](architecture.md)에 있습니다.

## 폴더 사이의 연결

```mermaid
flowchart TD
    subgraph Scenes
        InGame[InGameSceneController]
        Lobby[LobbySceneController]
    end
    subgraph Exploration
        ZoneController
        RegionRestrictions
    end
    subgraph Crafting
        CraftingService
    end
    subgraph Items
        SaveManager
        NewStorageManager
        Storage
    end
    subgraph DataManagement
        StorageRepository
    end
    subgraph Core
        SceneController
        TimeManager
    end

    InGame -->|만들고 거둠| RegionRestrictions
    InGame -->|죽으면 비움| NewStorageManager
    InGame -->|죽는 순간 저장| SaveManager
    Lobby -->|들어오고 떠날 때 저장| SaveManager
    InGame --> SceneController
    Lobby --> SceneController
    InGame -->|낮·밤·새벽을 이어 줌| TimeManager
    CraftingService --> CraftingStorageAdapter
    CraftingStorageAdapter -->|재료와 결과| Storage
    SaveManager -->|칸 내보내기| NewStorageManager
    NewStorageManager --> Storage
    SaveManager --> StorageRepository
```

## 탐험: `Exploration/Zones`

```mermaid
classDiagram
    ZoneController --> PlayerRegionTracker : 바뀐 지역을 들음
    ZoneController --> ActiveRegionSelector : 켜 둘 지역을 물음
    ActiveRegionSelector --> RegionGraphSO : 이웃 지역
    RegionGraphSO *-- RegionNodeData
    ZoneController --> RegionZoneEntry
    RegionZoneEntry --> Zone
    PlayerRegionTracker --> RestrictedZoneCountdown : 현재 지역을 넘김
    RestrictedZoneCountdown ..> RegionRestrictions : 금지구역인지 물음
    RegionRestrictions ..> ZoneState
```

## 제작: `Crafting`

```mermaid
classDiagram
    CraftingWorkbenchUI --> CraftTreeBuilder
    CraftingWorkbenchUI --> CraftTreeRenderer
    CraftingWorkbenchUI --> CraftingService
    CraftTreeBuilder --> CraftRecipeDatabase : 재료 찾기
    CraftTreeBuilder --> CraftTreeNode : 트리 만들기
    CraftTreeRenderer --> CraftTreeLayout : 자리 계산
    CraftTreeLayout --> CraftTreeNode
    CraftTreeRenderer --> CraftTreeNode
    CraftingService --> CraftTreeNode
    CraftingService --> CraftingStorageAdapter
    CraftingStorageAdapter --> Storage : 인벤토리와 창고
```

## 아이템: `Items`

```mermaid
classDiagram
    class IItemContainer {
        <<interface>>
    }
    LootAutoPickup --> UIItemMoveManager
    UIItemMoveManager --> IItemContainer
    UIItemMoveManager ..> QuickMoveDestinationPolicy : 어디로 보낼까
    UIItemMoveManager ..> EquipmentSlotRule : 낄 수 있을까
    IItemContainer <|.. InventoryContainerAdapter
    IItemContainer <|.. StorageContainerAdapter
    IItemContainer <|.. TargetInventoryContainerAdapter
    IItemContainer <|.. EquipmentAdapter
    EquipmentAdapter --> EquipmentStatApplier
    EquipmentAdapter ..> EquipmentSlotRule
    InventoryContainerAdapter --> Storage
    StorageContainerAdapter --> Storage
    TargetInventoryContainerAdapter --> Storage
    EquipmentAdapter --> Storage
    Storage *-- StorageSlot
```

## 저장: `Items/Saves`, `DataManagement`

```mermaid
classDiagram
    SaveManager --> NewStorageManager
    SaveManager --> GameRepositories
    NewStorageManager --> Storage
    Storage --> StorageData : 채워진 칸만
    GameRepositories --> StorageRepository
    StorageRepository --> StorageData
    StorageRepository --> StorageItem : 표의 한 행
    StorageRepository --> DBLoader
```

## 씬과 화면: `Scenes`, `Core`

```mermaid
classDiagram
    class SceneController {
        <<abstract>>
    }
    GameSceneManager --> SceneController
    GameSceneManager --> SceneEnterContext
    SceneController --> SceneEnterContext
    SceneController <|-- InGameSceneController
    SceneController <|-- LobbySceneController
    UIPanelButton --> NewUIManager
    NewUIManager --> UIPanel
    UIPanel <|-- PlayerInventoryHud
    UIPanel <|-- EquipmentHud
    UIPanel <|-- StoragePanelUI
    UIPanel <|-- TargetInventoryHud
```

## 클래스 설명

- [SceneController](classes/SceneController.md)
- [GameSceneManager](classes/GameSceneManager.md)
- [NewUIManager](classes/NewUIManager.md)
- [UIPanel](classes/UIPanel.md)
- [ZoneController](classes/ZoneController.md)
- [RegionGraph](classes/RegionGraph.md)
- [CraftTreeBuilder](classes/CraftTreeBuilder.md)
- [CraftingService](classes/CraftingService.md)
- [IItemContainer](classes/IItemContainer.md)
- [UIItemMoveManager](classes/UIItemMoveManager.md)
- [Storage](classes/Storage.md)
- [StorageRepository](classes/StorageRepository.md)

## 코드로 바로 가기

- [InGameSceneController](../src/Assets/00_Scripts/Scenes/Controllers/InGameSceneController.cs) · [LobbySceneController](../src/Assets/00_Scripts/Scenes/Controllers/LobbySceneController.cs)
- [RegionRestrictions](../src/Assets/00_Scripts/Exploration/Zones/RegionRestrictions.cs) · [ActiveRegionSelector](../src/Assets/00_Scripts/Exploration/Zones/ActiveRegionSelector.cs) · [PlayerRegionTracker](../src/Assets/00_Scripts/Exploration/Zones/PlayerRegionTracker.cs)
- [CraftTreeLayout](../src/Assets/00_Scripts/Crafting/Tree/CraftTreeLayout.cs) · [CraftTreeRenderer](../src/Assets/00_Scripts/Crafting/Tree/CraftTreeRenderer.cs)
- [QuickMoveDestinationPolicy](../src/Assets/00_Scripts/Items/Containers/QuickMoveDestinationPolicy.cs) · [EquipmentSlotRule](../src/Assets/00_Scripts/Items/Containers/EquipmentSlotRule.cs) · [EquipmentStatApplier](../src/Assets/00_Scripts/Items/Containers/EquipmentStatApplier.cs) · [LootAutoPickup](../src/Assets/00_Scripts/Items/Loot/LootAutoPickup.cs)
- [SaveManager](../src/Assets/00_Scripts/Items/Saves/SaveManager.cs) · [NewStorageManager](../src/Assets/00_Scripts/Items/Storage/NewStorageManager.cs)
