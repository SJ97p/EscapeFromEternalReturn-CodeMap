using UnityEngine;

namespace HBDinosaur_ER_Project.ItemData
{
    // A 006 장비 아이템인지? 아닌지?, 장비라면 어떤 슬롯인지?
    /// <summary>장비를 착용하는 부위의 종류를 정한다.</summary>
    public enum EquipmentSlotType
    {
        NONE,       // 장비가 아닌 아이템 (소모품 등)
        WEAPON,
        ARMOR,
        HELMET,
        ACCESSORY,
        SHOES
    }
}
