# CraftTreeBuilder

고른 장비에서 가장 아래 재료까지 따라 내려가 제작 트리를 완성합니다.

아이템의 레시피를 찾아 재료 두 가지를 붙이고, 재료마다 같은 일을 되풀이합니다. 필요한 수량은 내려가면서 곱합니다. 지나온 길에 같은 아이템이 또 나오면 멈춰서, 레시피가 돌고 돌아도 끝납니다.

## 구조

```mermaid
classDiagram
    class CraftTreeBuilder {
        -CraftRecipeDatabase recipeDatabase
        +CraftTreeBuilder(recipeDatabase)
        +BuildTree(rootItemId, needAmount) CraftTreeNode
        -BuildNode(itemId, needAmount, visited) CraftTreeNode
    }
    CraftTreeBuilder --> CraftTreeNode
```

## 주요 구성

- `recipeDatabase`: 아이템 ID로 레시피를 찾는 목록입니다.
- `CraftTreeBuilder`: 사용할 레시피 목록을 받습니다.
- `BuildTree`: 고른 장비와 수량으로 트리를 만들어 돌려줍니다. 수량은 따로 정하지 않으면 한 개입니다.
- `BuildNode`: 아이템 하나에 재료 두 가지를 붙이고, 그 재료의 재료로 내려갑니다.

## 코드

- [CraftTreeBuilder.cs](../../src/Assets/00_Scripts/Crafting/Tree/CraftTreeBuilder.cs)

## 관련 문서

- [제작 트리](../systems/recursive-crafting-tree.md)
