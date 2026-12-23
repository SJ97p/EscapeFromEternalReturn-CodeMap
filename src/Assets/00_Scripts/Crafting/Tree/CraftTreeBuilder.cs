using System.Collections.Generic;
using UnityEngine;

namespace HBDinosaur_ER_Project.Crafting
{
    /// <summary>제작법을 따라 내려가며 아이템의 재료 나무를 만든다.</summary>
    public class CraftTreeBuilder
    {
        private readonly CraftRecipeDatabase recipeDatabase;

        public CraftTreeBuilder(CraftRecipeDatabase recipeDatabase)
        {
            this.recipeDatabase = recipeDatabase;
        }

        /// <summary>아이템의 재료를 끝까지 펼친 제작 나무의 맨 위 항목을 준다.</summary>
        public CraftTreeNode BuildTree(int rootItemId, int needAmount = 1)
        {
            return BuildNode(rootItemId, needAmount, new HashSet<int>());
        }

        private CraftTreeNode BuildNode(int itemId, int needAmount, HashSet<int> visited)
        {
            CraftTreeNode node = new CraftTreeNode(itemId, needAmount);

            if (visited.Contains(itemId))
                return node;

            if (!recipeDatabase.TryGetRecipeByResultItemId(itemId, out CraftRecipe recipe))
                return node;

            visited.Add(itemId);

            // 한 번에 여러 개가 나오는 제작법은 필요한 수량을 채울 만큼만 되풀이한다.
            int amountPerCraft = Mathf.Max(1, recipe.ResultAmount);
            int craftCount = Mathf.CeilToInt((float)needAmount / amountPerCraft);

            CraftTreeNode leftNode = BuildNode(
                recipe.IngredientA.ItemId,
                recipe.IngredientA.Amount * craftCount,
                new HashSet<int>(visited));

            CraftTreeNode rightNode = BuildNode(
                recipe.IngredientB.ItemId,
                recipe.IngredientB.Amount * craftCount,
                new HashSet<int>(visited));

            node.SetChildren(leftNode, rightNode, craftCount * amountPerCraft);
            return node;
        }
    }
}
