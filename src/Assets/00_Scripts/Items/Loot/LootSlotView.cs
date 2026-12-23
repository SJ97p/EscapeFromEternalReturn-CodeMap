using HBDinosaur_ER_Project.InventoryRewrite;
using HBDinosaur_ER_Project.UI.DragDrop;
using HBDinosaur_ER_Project.UI.Slots;
using HBDinosaur_ER_Project.ItemData;
using TMPro;
using UnityEngine;

namespace HBDinosaur_ER_Project.InventoryRewrite
{
    /// <summary>상자 창 한 칸의 아이콘과 수량을 보여 준다.</summary>
    public class LootSlotView : BaseItemSlotView
    {
        [SerializeField] private TMP_Text amountText;

        private TargetInventoryContainerAdapter containerAdapter;

        /// <summary>칸 위치와 상자 보관함을 연결하고 바로 그린다.</summary>
        public void Init(int x, int y, TargetInventoryContainerAdapter adapter)
        {
            Initialize(x, y);
            containerAdapter = adapter;
            Refresh();
        }

        protected override IItemContainer GetContainer()
        {
            return containerAdapter;
        }

        protected override bool HasItem()
        {
            if (containerAdapter == null) return false;
            return !containerAdapter.IsEmpty(x, y);
        }

        protected override Sprite GetSlotIcon()
        {
            if (containerAdapter == null) return null;

            int itemId = containerAdapter.GetItemId(x, y);
            if (itemId < 0) return null;

            var itemData = ItemDatabase.Instance.GetItemByID(itemId);
            if (itemData == null) return null;

            return itemData.Value.Icon;
        }

        /// <summary>칸의 아이템 아이콘과 두 개 이상일 때의 수량을 그린다.</summary>
        public override void Refresh()
        {
            if (containerAdapter == null)
            {
                iconImage.sprite = null;
                iconImage.enabled = false;
                amountText.text = "";
                return;
            }

            int itemId = containerAdapter.GetItemId(x, y);
            int amount = containerAdapter.GetAmount(x, y);

            if (itemId < 0 || amount <= 0)
            {
                iconImage.sprite = null;
                iconImage.enabled = false;
                amountText.text = "";
                return;
            }

            var itemData = ItemDatabase.Instance.GetItemByID(itemId);
            if (itemData == null)
            {
                iconImage.sprite = null;
                iconImage.enabled = false;
                amountText.text = "";
                return;
            }

            iconImage.sprite = itemData.Value.Icon;
            iconImage.enabled = itemData.Value.Icon != null;
            amountText.text = amount > 1 ? amount.ToString() : "";
        }
    }
}
