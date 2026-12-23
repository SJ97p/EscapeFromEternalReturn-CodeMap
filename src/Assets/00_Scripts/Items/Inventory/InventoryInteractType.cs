using UnityEngine;
using System.Collections;

namespace HBDinosaur_ER_Project.InventoryData
{
    // A 007 
    /// <summary>장착, 해제, 가져오기, 버리기, 맞바꾸기의 조작 종류를 나눈다.</summary>
    public enum InventoryInteractType
    {
        EQUIPITEM,
        UNEQUIPITEM,
        TAKEITEM,
        DROPITEM,
        SWAPITEM
    }
}
