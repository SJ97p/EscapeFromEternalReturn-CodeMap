using HBDinosaur_ER_Project.ItemData;
using UnityEngine;

namespace HBDinosaur_ER_Project.InventoryRewrite
{
    /// <summary>장비 칸 하나의 부위와 아이템 번호를 담는다.</summary>
    [System.Serializable]
    public class EquipmentSlotData
    {
        [SerializeField] private EquipmentSlotType slotType;
        [SerializeField] private int itemId = -1;

        public EquipmentSlotType SlotType => slotType;

        public int ItemId
        {
            get => itemId;
            set => itemId = value;
        }

        public bool IsEmpty => itemId < 0;
        /// <summary>칸의 아이템 번호를 -1로 되돌려 비운다.</summary>
        public void Clear()
        {
            itemId = -1;
        }
    }
}
