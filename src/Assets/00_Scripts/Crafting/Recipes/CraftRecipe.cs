using System.Collections.Generic;
using UnityEngine;

namespace HBDinosaur_ER_Project.Crafting
{
    /// <summary>두 재료로 만드는 결과 아이템과 수량을 담는 제작법 자산이다.</summary>
    [CreateAssetMenu(fileName = "CraftRecipe", menuName = "HBDinosaur/Crafting/Recipe")]
    public class CraftRecipe : ScriptableObject
    {
        [Header("Result")]
        [SerializeField] private int resultItemId;
        [SerializeField] private int resultAmount = 1;

        [Header("Ingredients")]
        [SerializeField] private CraftIngredient ingredientA;
        [SerializeField] private CraftIngredient ingredientB;

        public int ResultItemId => resultItemId;
        public int ResultAmount => resultAmount;

        public CraftIngredient IngredientA => ingredientA;
        public CraftIngredient IngredientB => ingredientB;
    }
}
