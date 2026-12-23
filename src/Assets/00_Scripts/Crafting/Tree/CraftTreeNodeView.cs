using System;
using HBDinosaur_ER_Project.Crafting;
using HBDinosaur_ER_Project.ItemData;
using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace HBDinosaur_ER_Project.Crafting.UI
{
    /// <summary>제작 나무의 아이템 한 칸을 화면에 그리고 누름을 알린다.</summary>
    public class CraftTreeNodeView : MonoBehaviour
    {
        [SerializeField] private Image backgroundImage;
        [SerializeField] private Image iconImage;
        [SerializeField] private TMP_Text itemIdText;
        [SerializeField] private Button button;
        [SerializeField] private TMP_Text countText;

        private CraftTreeNode node;
        private Action<CraftTreeNode> onClicked;

        public RectTransform RectTransform { get; private set; }

        private void Awake()
        {
            RectTransform = GetComponent<RectTransform>();

            if (button != null)
                button.onClick.AddListener(OnClick_TryCraft);
        }

        /// <summary>아이콘과 이름, 등급 색을 채우고 눌렀을 때 할 일을 정한다.</summary>
        public void SetData(CraftTreeNode node,ItemDataStruct? data,ItemGradeColorPalette gradeColorPalette, Action<CraftTreeNode> onClicked)
        {
            this.node = node;
            this.onClicked = onClicked;

            if (data.HasValue)
            {
                ItemDataStruct itemData = data.Value;

                itemIdText.text = itemData.itemName;
                iconImage.sprite = itemData.Icon;
                iconImage.enabled = itemData.Icon != null;

                if (backgroundImage != null && gradeColorPalette != null)
                    backgroundImage.color = gradeColorPalette.GetColor(itemData.Grade);
            }
            else
            {
                itemIdText.text = $"Item {node.ItemId}";
                iconImage.sprite = null;
                iconImage.enabled = false;

                if (backgroundImage != null)
                    backgroundImage.color = Color.white;
            }
        }
        /// <summary>보유량과 필요량을 쓰고 모자라면 보유량을 빨갛게 표시한다.</summary>
        public void SetCountText(int ownedCount, int requiredCount)
        {
            if (countText == null) return;

            // 재료가 충분하면 흰색(또는 초록색), 부족하면 빨간색
            string colorHex = (ownedCount >= requiredCount) ? "#FFFFFF" : "#FF5555";

            countText.text = $"<color={colorHex}>{ownedCount}</color>/{requiredCount}";
        }

        /// <summary>제작은 하지 않고 눌린 항목을 등록된 함수에 넘긴다.</summary>
        public void OnClick_TryCraft()
        {
            if (node == null)
                return;

            onClicked?.Invoke(node);
        }
    }
}
