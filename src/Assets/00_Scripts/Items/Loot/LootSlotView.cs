using HBDinosaur_ER_Project.UI.Slots;

namespace HBDinosaur_ER_Project.InventoryRewrite
{
    /// <summary>상자 창 한 칸의 아이콘과 수량을 보여 준다.</summary>
    public class LootSlotView : BaseItemSlotView
    {
        /// <summary>칸 위치와 상자 보관함을 연결하고 바로 그린다.</summary>
        public void Init(int x, int y, TargetInventoryContainerAdapter adapter)
        {
            Initialize(x, y, adapter);
            Refresh();
        }
    }
}
