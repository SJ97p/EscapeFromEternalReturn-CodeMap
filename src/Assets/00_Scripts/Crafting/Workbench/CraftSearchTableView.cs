using System;
using HBDinosaur_ER_Project.ItemData;
using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace HBDinosaur_ER_Project.Crafting
{
    /// <summary>제작 목록의 아이템 한 칸을 보여 주고 누름을 알린다.</summary>
    public class CraftSearchITableView : MonoBehaviour
    {
        [SerializeField] private Image backgroundImage;
        [SerializeField] private Image iconImage;
        [SerializeField] private TMP_Text nameText;
        [SerializeField] private Button button;

        private int itemId;
        private Action<int> onClicked;

        private void Awake()
        {
            if (button != null)
                button.onClick.AddListener(Click);
        }

        /// <summary>아이콘과 이름, 등급 색을 채우며 정보가 없으면 -1을 쓴다.</summary>
        public void SetData(int itemId, ItemDataStruct? data, ItemGradeColorPalette gradeColorPalette, Action<int> onClicked)
        {
            this.itemId = itemId;
            this.onClicked = onClicked;

            if (data.HasValue)
            {
                ItemDataStruct itemData = data.Value;

                nameText.text = itemData.itemName;
                iconImage.sprite = itemData.Icon;
                iconImage.enabled = itemData.Icon != null;

                if (backgroundImage != null && gradeColorPalette != null)
                    backgroundImage.color = gradeColorPalette.GetColor(itemData.Grade);
            }
            else
            {
                nameText.text = $"{-1}";
                iconImage.sprite = null;
                iconImage.enabled = false;

                if (backgroundImage != null)
                    backgroundImage.color = Color.white;
            }
        }

        private void Click()
        {
            onClicked?.Invoke(itemId);
        }
    }
}
