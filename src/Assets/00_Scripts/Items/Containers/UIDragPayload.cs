namespace HBDinosaur_ER_Project.StorageSystem
{
    public enum ItemContainerType
    {
        Inventory,
        Storage,
        Loot,
        Equipment
    }

    /// <summary>끌고 있는 아이템이 나온 보관함 종류와 칸 위치를 담는다.</summary>
    public struct UIDragPayload
    {
        public ItemContainerType ContainerType;
        public int X;
        public int Y;

        public UIDragPayload(ItemContainerType containerType, int x, int y)
        {
            ContainerType = containerType;
            X = x;
            Y = y;
        }
    }
}
