using System.Collections.Generic;

namespace HBDinosaur_ER_Project.Crafting
{
    /// <summary>제작 나무의 바로 아래 재료를 확인하고 소모해 아이템을 만든다.</summary>
    public class CraftingService
    {
        private readonly CraftingStorageAdapter storageAdapter;

        public CraftingService(CraftingStorageAdapter storageAdapter)
        {
            this.storageAdapter = storageAdapter;
        }

        /// <summary>바로 아래 재료가 인벤토리와 창고를 합쳐 충분한지 알려 주며 제작법이 없으면 거짓이다.</summary>
        public bool CanCraft(CraftTreeNode rootNode)
        {
            if (rootNode == null || storageAdapter == null)
                return false;

            // 레시피가 없는 가장 아래 재료는 필요한 재료가 비어 있어, 막지 않으면 공짜로 생긴다.
            if (!rootNode.IsCraftable)
                return false;

            Dictionary<int, int> requiredItems = CraftRequirements.GetDirect(rootNode);
            return CraftRequirements.GetMissing(requiredItems, storageAdapter.GetTotalItemCount).Count == 0;
        }

        /// <summary>재료를 소모하고 결과 아이템을 넣으며 실패하면 되돌리고 거짓을 준다.</summary>
        public bool TryCraft(CraftTreeNode rootNode)
        {
            if (!CanCraft(rootNode))
                return false;

            Dictionary<int, int> requiredItems = CraftRequirements.GetDirect(rootNode);

            return storageAdapter.TryChange(() =>
            {
                foreach (var pair in requiredItems)
                {
                    if (!storageAdapter.RemoveItem(pair.Key, pair.Value))
                        return false;
                }

                return storageAdapter.AddItem(rootNode.ItemId, rootNode.ResultAmount);
            });
        }
    }
}
