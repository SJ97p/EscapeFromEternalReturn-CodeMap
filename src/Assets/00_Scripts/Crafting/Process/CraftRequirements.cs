using System;
using System.Collections.Generic;

namespace HBDinosaur_ER_Project.Crafting
{
    /// <summary>제작 나무 한 항목의 바로 아래 재료 필요량과 보유량에 견준 부족분을 계산한다.</summary>
    public static class CraftRequirements
    {
        /// <summary>바로 아래 두 재료의 번호별 필요 수량을 모아 주며, 같은 재료는 합친다.</summary>
        public static Dictionary<int, int> GetDirect(CraftTreeNode node)
        {
            Dictionary<int, int> required = new();

            if (node == null)
                return required;

            Add(node.Left, required);
            Add(node.Right, required);
            return required;
        }

        /// <summary>필요 수량에서 보유 수량을 뺀 부족분을 모자란 재료만 모아 준다.</summary>
        public static Dictionary<int, int> GetMissing(
            IReadOnlyDictionary<int, int> required, Func<int, int> getOwnedCount)
        {
            Dictionary<int, int> missing = new();

            foreach (var pair in required)
            {
                int ownedAmount = getOwnedCount(pair.Key);

                if (ownedAmount < pair.Value)
                    missing.Add(pair.Key, pair.Value - ownedAmount);
            }

            return missing;
        }

        private static void Add(CraftTreeNode ingredient, Dictionary<int, int> required)
        {
            if (ingredient == null)
                return;

            required.TryGetValue(ingredient.ItemId, out int amount);
            required[ingredient.ItemId] = amount + ingredient.NeedAmount;
        }
    }
}
