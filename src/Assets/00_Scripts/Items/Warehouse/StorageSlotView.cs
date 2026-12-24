using HBDinosaur_ER_Project.UI.Slots;

namespace HBDinosaur_ER_Project.StorageSystem
{
    /// <summary>창고 창 한 칸의 아이콘과 수량을 보여 준다.</summary>
    public class StorageSlotView : BaseItemSlotView
    {
        /// <summary>칸 위치와 창고 보관함을 연결하며 그리기는 하지 않는다.</summary>
        public void Init(int x, int y, StorageContainerAdapter adapter)
        {
            Initialize(x, y, adapter);
        }
    }
}
