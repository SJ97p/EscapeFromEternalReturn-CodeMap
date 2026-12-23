using System;
using CampWorkbench_Scripts.RecipeData;
using HBDinosaur_ER_Project.ItemData;
using UnityEngine;

namespace HBDinosaur_ER_Project.Crafting
{
    /// <summary>제작법이 있는 아이템 목록을 보여 주고 선택을 알린다.</summary>
    public class CraftSearchTable : MonoBehaviour
    {
        [SerializeField] private Transform contentRoot;
        [SerializeField] private CraftSearchITableView itemViewPrefab;

        private CraftRecipeDatabase recipeDatabase;
        private Action<int> onItemSelected;

        /// <summary>선택 때 할 일과 제작법 목록을 받아 화면 목록을 채운다.</summary>
        public void Initialize(Action<int> onItemSelected, CraftRecipeDatabase recipeDatabase)
        {
            this.recipeDatabase = recipeDatabase;
            this.onItemSelected = onItemSelected;
            Refresh();
        }
        /// <summary>목록을 지우고 제작법마다 아이템 칸을 다시 만든다.</summary>
        public void Refresh()
        {
            Clear();

            if (recipeDatabase == null)
                return;

            var recipes = recipeDatabase.GetAllRecipes();

            for (int i = 0; i < recipes.Count; i++)
            {
                CraftRecipe recipe = recipes[i];
                if (recipe == null)
                    continue;

                int itemId = recipe.ResultItemId;

                CraftSearchITableView view = Instantiate(itemViewPrefab, contentRoot);

                ItemDataStruct? itemData = ItemDatabase.Instance.GetItemByID(itemId);
                var palatte = ItemDatabase.Instance.colorPalette;
                view.SetData(itemId, itemData, palatte, OnClickedItem);
            }
        }
        private void OnClickedItem(int itemId)
        {
            onItemSelected?.Invoke(itemId);
        }

        private void Clear()
        {
            if (contentRoot == null)
                return;

            for (int i = contentRoot.childCount - 1; i >= 0; i--)
            {
                Destroy(contentRoot.GetChild(i).gameObject);
            }
        }

    }
}
