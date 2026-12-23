using System.Collections.Generic;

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

            CraftTreeNode leftNode = BuildNode(
                recipe.IngredientA.ItemId,
                recipe.IngredientA.Amount * needAmount,
                new HashSet<int>(visited));

            CraftTreeNode rightNode = BuildNode(
                recipe.IngredientB.ItemId,
                recipe.IngredientB.Amount * needAmount,
                new HashSet<int>(visited));

            node.SetChildren(leftNode, rightNode);
            return node;
        }
    }
}
