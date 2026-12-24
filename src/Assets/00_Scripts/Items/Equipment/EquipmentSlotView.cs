using HBDinosaur_ER_Project.UI.Slots;
using UnityEngine;

namespace HBDinosaur_ER_Project.InventoryRewrite
{
    /// <summary>장비창 한 칸의 아이콘을 보여 주고 끌기와 클릭을 받는다.</summary>
    public class EquipmentSlotView : BaseItemSlotView
    {
        /// <summary>칸 위치와 장비 보관함을 연결하고 바로 그린다.</summary>
        public void Init(int x, int y, EquipmentAdapter adapter)
        {
            Initialize(x, y, adapter);
            Refresh();
        }

        /// <summary>장착한 장비의 아이콘을 보여 주고 없으면 숨기며, 아이콘 색은 늘 원래 색으로 둔다.</summary>
        public override void Refresh()
        {
            base.Refresh();
            iconImage.color = Color.white;
        }
    }
}
