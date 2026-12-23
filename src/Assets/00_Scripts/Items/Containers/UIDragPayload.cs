using UnityEngine;

namespace HBDinosaur_ER_Project.StorageSystem
{
    public enum ItemContainerType
    {
        Inventory,
        Storage,
        Loot,
        Equipment
    }

    /// <summary>끌고 있는 아이템의 보관함 종류, 칸 위치, 번호, 수량을 담는다.</summary>
    public struct UIDragPayload
    {
        public ItemContainerType ContainerType;
        public int X;
        public int Y;
        public int ItemId;
        public int Amount;

        public UIDragPayload(ItemContainerType containerType, int x, int y, int itemId, int amount)
        {
            ContainerType = containerType;
            X = x;
            Y = y;
            ItemId = itemId;
            Amount = amount;
        }
    }
}
