using System;
using UnityEngine;

namespace HBDinosaur_ER_Project.Crafting
{
    /// <summary>제작법에 쓰는 재료 하나의 아이템 번호와 수량을 담는다.</summary>
    [Serializable]
    public class CraftIngredient
    {
        [SerializeField] private int itemId;
        [SerializeField] private int amount = 1;

        public int ItemId => itemId;
        public int Amount => amount;
    }
}
