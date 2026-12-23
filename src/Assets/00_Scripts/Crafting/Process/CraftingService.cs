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

            Dictionary<int, int> requiredItems = GetRequiredItems(rootNode);

            foreach (var pair in requiredItems)
            {
                if (!storageAdapter.HasItem(pair.Key, pair.Value))
                    return false;
            }

            return true;
        }

        /// <summary>재료를 소모하고 결과 아이템을 넣으며 실패하면 되돌리고 거짓을 준다.</summary>
        public bool TryCraft(CraftTreeNode rootNode)
        {
            if (!CanCraft(rootNode))
                return false;

            Dictionary<int, int> requiredItems = GetRequiredItems(rootNode);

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

        private void CollectDirectRequirements(CraftTreeNode rootNode, Dictionary<int, int> result)
        {
            if (rootNode == null)
                return;

            AddRequirement(rootNode.Left, result);
            AddRequirement(rootNode.Right, result);
        }
        private void AddRequirement(CraftTreeNode node, Dictionary<int, int> result)
        {
            if (node == null)
                return;

            if (result.ContainsKey(node.ItemId))
                result[node.ItemId] += node.NeedAmount;
            else
                result.Add(node.ItemId, node.NeedAmount);
        }
        /// <summary>바로 아래 두 재료의 번호별 필요 수량을 모아 준다.</summary>
        public Dictionary<int, int> GetRequiredItems(CraftTreeNode rootNode)
        {
            Dictionary<int, int> requiredItems = new();

            if (rootNode == null)
                return requiredItems;

            CollectDirectRequirements(rootNode, requiredItems);
            return requiredItems;
        }

        /// <summary>모자란 재료의 번호와 부족한 수량만 모아 준다.</summary>
        public Dictionary<int, int> GetMissingItems(CraftTreeNode rootNode)
        {
            Dictionary<int, int> missingItems = new();

            if (rootNode == null || storageAdapter == null)
                return missingItems;

            Dictionary<int, int> requiredItems = GetRequiredItems(rootNode);

            foreach (var pair in requiredItems)
            {
                int itemId = pair.Key;
                int requiredAmount = pair.Value;
                int ownedAmount = storageAdapter.GetTotalItemCount(itemId);

                if (ownedAmount < requiredAmount)
                    missingItems.Add(itemId, requiredAmount - ownedAmount);
            }

            return missingItems;
        }
        /// <summary>인벤토리와 창고에 있는 해당 아이템의 합계를 준다.</summary>
        public int GetTotalItemCount(int itemId)
        {
            if (storageAdapter == null)
                return 0;

            return storageAdapter.GetTotalItemCount(itemId);
        }
    }
}
