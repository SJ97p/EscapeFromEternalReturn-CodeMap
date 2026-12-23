# CraftingService

가진 재료로 만들 수 있는지 확인하고, 재료를 써서 장비를 만듭니다. 실패하면 재료가 그대로 남습니다.

만들기는 고른 장비의 바로 아래 재료 두 가지만 씁니다. 재료를 빼는 일과 결과를 넣는 일은 한 묶음이라, 하나라도 실패하면 처음으로 돌아갑니다.

## 구조

```mermaid
classDiagram
    class CraftingService {
        -CraftingStorageAdapter storageAdapter
        +CanCraft(rootNode) bool
        +TryCraft(rootNode) bool
        +GetRequiredItems(rootNode) Dictionary~int, int~
        +GetMissingItems(rootNode) Dictionary~int, int~
        +GetTotalItemCount(itemId) int
    }
    CraftingService --> CraftingStorageAdapter
    CraftingService --> CraftTreeNode
```

## 주요 구성

- `storageAdapter`: 인벤토리와 창고의 재료를 함께 다루는 통로입니다.
- `CanCraft`: 바로 아래 재료가 충분한지 확인합니다. 레시피가 없는 아이템은 만들 수 없습니다.
- `TryCraft`: 재료를 빼고 결과를 넣습니다. 도중에 실패하면 만들기 전으로 되돌립니다.
- `GetRequiredItems`: 필요한 재료를 아이템별로 모읍니다. 두 재료가 같으면 수량을 더합니다.
- `GetMissingItems`: 모자란 재료와 그 수량을 알려 줍니다.
- `GetTotalItemCount`: 인벤토리와 창고에 있는 수량을 더해 알려 줍니다.

## 코드

- [CraftingService.cs](../../src/Assets/00_Scripts/Crafting/Process/CraftingService.cs)

## 관련 문서

- [제작 트리](../systems/recursive-crafting-tree.md)
