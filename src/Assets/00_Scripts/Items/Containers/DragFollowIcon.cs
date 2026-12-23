using UnityEngine;
using UnityEngine.UI;

namespace HBDinosaur_ER_Project.StorageSystem
{
    /// <summary>끌고 있는 아이템의 아이콘이 마우스를 따라다니게 한다.</summary>
    public class DragFollowIcon : MonoBehaviour
    {
        [SerializeField] private Image IconImage;
        [SerializeField] private RectTransform rectTransform;
        [SerializeField] private Canvas parentCanvas;


        /// <summary>아이콘을 지정한 그림으로 화면 위치에 띄운다.</summary>
        public void Show(Sprite Icon, Vector2 screenPosition)
        {
            IconImage.sprite = Icon;
            gameObject.SetActive(true);
            Move(screenPosition);
        }

        /// <summary>아이콘을 화면 좌표에 해당하는 위치로 옮긴다.</summary>
        public void Move(Vector2 screenPosition)
        {
            Camera cam = null;

            if (parentCanvas.renderMode != RenderMode.ScreenSpaceOverlay)
                cam = parentCanvas.worldCamera;

            RectTransformUtility.ScreenPointToLocalPointInRectangle(
                parentCanvas.transform as RectTransform,
                screenPosition,
                cam,
                out Vector2 localPoint
            );

            rectTransform.localPosition = localPoint;
        }

        /// <summary>아이콘을 숨기고 그림을 비운다.</summary>
        public void Hide()
        {
            gameObject.SetActive(false);
            IconImage.sprite = null;
        }
    }



}
