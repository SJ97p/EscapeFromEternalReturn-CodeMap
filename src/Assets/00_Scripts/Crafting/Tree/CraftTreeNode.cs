namespace HBDinosaur_ER_Project.Crafting
{
    /// <summary>제작 나무의 한 항목으로 아이템과 필요 수량, 두 재료를 가진다.</summary>
    public class CraftTreeNode
    {
        public int ItemId { get; private set; }
        public int NeedAmount { get; private set; }

        /// <summary>필요한 만큼 만들었을 때 실제로 나오는 수량. 제작법이 없으면 0이다.</summary>
        public int ResultAmount { get; private set; }

        public CraftTreeNode Left { get; private set; }
        public CraftTreeNode Right { get; private set; }

        public bool IsCraftable => Left != null || Right != null;

        public CraftTreeNode(int itemId, int needAmount)
        {
            ItemId = itemId;
            NeedAmount = needAmount;
        }

        /// <summary>이 항목의 왼쪽과 오른쪽 재료, 만들면 나오는 수량을 정한다.</summary>
        public void SetChildren(CraftTreeNode left, CraftTreeNode right, int resultAmount)
        {
            ResultAmount = resultAmount;
            Left = left;
            Right = right;
        }
    }
}
