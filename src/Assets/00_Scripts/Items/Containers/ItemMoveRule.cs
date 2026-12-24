using HBDinosaur_ER_Project.StorageSystem;

namespace HBDinosaur_ER_Project.InventoryRewrite
{
    /// <summary>한 칸의 아이템을 다른 칸으로 옮길 때 일어나는 일의 종류다.</summary>
    public enum ItemMoveKind
    {
        None,
        Merge,
        Swap,
        MoveToEmpty,
        EquipOne
    }

    /// <summary>이동 판정에 쓰는 한 칸의 값이다. 아이템에 딸린 값은 칸이 비었으면 쓰지 않는다.</summary>
    public readonly struct ItemMoveSlot
    {
        /// <summary>칸이 속한 보관함 종류.</summary>
        public ItemContainerType ContainerType { get; }

        /// <summary>칸의 가로 위치.</summary>
        public int X { get; }

        /// <summary>칸의 세로 위치.</summary>
        public int Y { get; }

        /// <summary>칸에 든 아이템 번호. 비었으면 -1이다.</summary>
        public int ItemId { get; }

        /// <summary>칸에 든 수량.</summary>
        public int Amount { get; }

        /// <summary>이 아이템을 한 칸에 겹칠 수 있는 수. 겹치지 않는 아이템은 1이다.</summary>
        public int StackLimit { get; }

        /// <summary>이 아이템의 부위에 맞는 장비 칸 번호. 맞는 칸이 없으면 -1이다.</summary>
        public int EquipSlotIndex { get; }

        /// <summary>이 아이템이 장비인지 여부.</summary>
        public bool IsEquipment { get; }

        /// <summary>칸이 비었는지 여부.</summary>
        public bool IsEmpty => ItemId < 0 || Amount <= 0;

        /// <summary>한 칸에서 읽은 값으로 판정용 칸을 만든다.</summary>
        public ItemMoveSlot(
            ItemContainerType containerType, int x, int y,
            int itemId, int amount, int stackLimit, int equipSlotIndex, bool isEquipment)
        {
            ContainerType = containerType;
            X = x;
            Y = y;
            ItemId = itemId;
            Amount = amount;
            StackLimit = stackLimit;
            EquipSlotIndex = equipSlotIndex;
            IsEquipment = isEquipment;
        }
    }

    /// <summary>두 칸의 값만 보고 겹치기, 맞바꾸기, 빈 칸 이동, 한 개 끼우기 가운데 어느 이동인지 정한다.</summary>
    public static class ItemMoveRule
    {
        /// <summary>출발 칸의 아이템을 도착 칸으로 옮길 때의 이동 종류를 주고, 옮길 수 없으면 None을 준다.</summary>
        public static ItemMoveKind Decide(in ItemMoveSlot from, in ItemMoveSlot to)
        {
            if (from.IsEmpty)
                return ItemMoveKind.None;

            bool sameContainer = from.ContainerType == to.ContainerType;

            if (sameContainer && from.X == to.X && from.Y == to.Y)
                return ItemMoveKind.None;

            bool toEquipment = to.ContainerType == ItemContainerType.Equipment;
            bool fromEquipment = from.ContainerType == ItemContainerType.Equipment;

            // 장비 칸은 한 개만 담으므로 겹칠 수 없다.
            if (!toEquipment && !to.IsEmpty && from.ItemId == to.ItemId && to.Amount < from.StackLimit)
                return ItemMoveKind.Merge;

            if (sameContainer)
                return ItemMoveKind.Swap;

            if (toEquipment && from.EquipSlotIndex != to.X)
                return ItemMoveKind.None;

            if (to.IsEmpty)
            {
                // 겹친 장비는 한 개만 끼우고 나머지는 원래 칸에 남긴다.
                return toEquipment && from.Amount > 1 ? ItemMoveKind.EquipOne : ItemMoveKind.MoveToEmpty;
            }

            if (fromEquipment && to.EquipSlotIndex != from.X)
                return ItemMoveKind.None;

            // 장비 칸은 한 개만 담으므로, 겹친 장비와 맞바꾸면 나머지가 사라진다.
            if ((toEquipment && from.Amount > 1) || (fromEquipment && to.Amount > 1))
                return ItemMoveKind.None;

            // 찬 칸끼리는 인벤토리와 장비창 사이에서만, 장비창으로 들어가는 쪽이 장비일 때 맞바꾼다.
            if (from.ContainerType == ItemContainerType.Inventory && toEquipment)
                return from.IsEquipment ? ItemMoveKind.Swap : ItemMoveKind.None;

            if (fromEquipment && to.ContainerType == ItemContainerType.Inventory)
                return to.IsEquipment ? ItemMoveKind.Swap : ItemMoveKind.None;

            return ItemMoveKind.None;
        }

        /// <summary>겹칠 때 도착 칸으로 넘어가는 수량을 준다. 도착 칸의 남은 자리까지만 넘긴다.</summary>
        public static int GetMergeAmount(int fromAmount, int toAmount, int stackLimit)
        {
            int space = stackLimit - toAmount;
            return fromAmount < space ? fromAmount : space;
        }
    }
}
