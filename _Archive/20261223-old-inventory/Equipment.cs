using UnityEngine;

namespace HBDinosaur_ER_Project.InventoryRewrite
{
    /// <summary>장비 칸 자료 배열을 가지고 번호로 꺼내 준다.</summary>
    public class Equipment : MonoBehaviour
    {
        [SerializeField] private EquipmentSlotData[] slots;

        public int SlotCount => slots.Length;

        /// <summary>번호에 해당하는 장비 칸 자료를 주고 범위 밖이면 빈값을 준다.</summary>
        public EquipmentSlotData GetSlot(int index)
        {
            if (index < 0 || index >= slots.Length) return null;
            return slots[index];
        }

        /// <summary>번호가 장비 칸 범위 안인지 알려 준다.</summary>
        public bool IsValidIndex(int index)
        {
            return index >= 0 && index < slots.Length;
        }
    }
}
