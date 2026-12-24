# 제작 트리

만들고 싶은 장비를 고르면 가장 아래 재료까지 한 화면에 펼쳐집니다. 재료마다 가진 수량과 필요한 수량이 붙어, 다음 탐험에서 무엇을 챙겨 올지 바로 정할 수 있습니다.

## 트리를 완성한 뒤에 그립니다

재료가 다시 만들어야 하는 아이템일 수 있어, 몇 단계까지 내려가야 할지 미리 알 수 없습니다. 찾으면서 그리면 덜 완성된 트리가 보입니다. 그래서 데이터를 끝까지 완성한 뒤 한 번에 그립니다.

```mermaid
flowchart TD
    Select[장비 고르기] --> Builder[CraftTreeBuilder]
    Recipes[CraftRecipeDatabase] -->|재료 두 가지| Builder
    Builder -->|완성된 트리| Node[CraftTreeNode]
    Node --> Layout[CraftTreeLayout]
    Layout -->|재료마다 놓일 자리| Renderer[CraftTreeRenderer]
    Node -->|만들 장비| Service[CraftingService]
    Service -->|필요한 재료와 모자란 재료| Requirements[CraftRequirements]
    Service --> Adapter[CraftingStorageAdapter]
    Adapter --> Storage[인벤토리와 창고]
```

- `CraftTreeBuilder`는 레시피를 따라 내려가며 재료 두 가지를 붙입니다. 지나온 길에 같은 아이템이 또 나오면 멈추므로, 레시피가 돌고 돌아도 끝납니다.
- `CraftTreeLayout`은 재료마다 놓일 자리를 계산합니다. 아래 재료가 많은 쪽에 폭을 더 주어 칸이 겹치지 않게 합니다. 폭을 나누는 계산은 `Core`의 `BinaryTreeLayout`에 있습니다.
- `CraftTreeRenderer`는 받은 트리와 자리대로 칸과 연결선을 그립니다.

제작대가 열려 있는 동안 인벤토리나 창고가 바뀌면 `CraftingWorkbenchUI`가 알림을 받아 트리와 수량을 다시 그립니다. 한 번 만들 때 칸이 여러 번 바뀌어도 그 프레임의 끝에 한 번만 그립니다.

## 만들기는 한 단계씩, 실패하면 처음으로

트리는 가장 아래 재료까지 보여 주지만, 만들기는 고른 장비의 바로 아래 재료 두 가지만 씁니다. 플레이어는 중간 재료부터 하나씩 만들어 올라갑니다. 필요한 수량과 모자란 수량은 `CraftRequirements`가 셉니다.

재료는 인벤토리와 창고를 합쳐 세고, 인벤토리에서 먼저 뺍니다. 결과는 인벤토리에 넣고, 자리가 없으면 창고에 넣습니다. 장비창에 낀 장비는 재료로 쓰지 않습니다.

`CraftingStorageAdapter.TryChange`는 두 곳의 칸을 복사해 둔 뒤 재료를 빼고 결과를 넣습니다. 도중에 하나라도 실패하면 복사해 둔 대로 되돌립니다. 결과를 넣을 자리가 없어도 재료는 그대로 남습니다.

## 남은 한계

- 장비를 고르거나 가진 재료가 바뀔 때마다 트리와 화면 칸을 새로 만듭니다.
- 만들기에 실패한 이유가 화면에 나오지 않습니다.
- 잘못 이어진 레시피를 편집 단계에서 찾아 주는 검사가 없습니다.

## 코드

- [CraftRecipe](../../src/Assets/00_Scripts/Crafting/Recipes/CraftRecipe.cs), [CraftRecipeDatabase](../../src/Assets/00_Scripts/Crafting/Recipes/CraftRecipeDatabase.cs): 장비마다 필요한 재료 두 가지
- [CraftTreeBuilder](../../src/Assets/00_Scripts/Crafting/Tree/CraftTreeBuilder.cs): 트리 만들기
- [CraftTreeLayout](../../src/Assets/00_Scripts/Crafting/Tree/CraftTreeLayout.cs): 자리 계산
- [CraftTreeRenderer](../../src/Assets/00_Scripts/Crafting/Tree/CraftTreeRenderer.cs): 그리기
- [CraftingService](../../src/Assets/00_Scripts/Crafting/Process/CraftingService.cs), [CraftingStorageAdapter](../../src/Assets/00_Scripts/Crafting/Process/CraftingStorageAdapter.cs): 재료 확인, 만들기, 되돌리기
- [CraftRequirements](../../src/Assets/00_Scripts/Crafting/Process/CraftRequirements.cs): 필요한 재료와 모자란 재료 세기
- [CraftingWorkbenchUI](../../src/Assets/00_Scripts/Crafting/Workbench/CraftingWorkbenchUI.cs): 고르기, 트리, 만들기를 잇는 제작대 화면
