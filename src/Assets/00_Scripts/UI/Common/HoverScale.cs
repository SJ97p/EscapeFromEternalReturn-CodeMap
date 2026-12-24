using DG.Tweening;
using UnityEngine;
using UnityEngine.EventSystems;

namespace HBDinosaur_ER_Project.UI
{
    /// <summary>버튼에 마우스를 올리거나 누를 때 크기를 부드럽게 바꾼다.</summary>
    public class HoverScale : MonoBehaviour, IPointerEnterHandler, IPointerExitHandler, IPointerDownHandler, IPointerUpHandler
    {
        // 원래 크기는 시작할 때의 크기에서 읽는다.
        private Vector3 normalScale;
        [SerializeField] private Vector3 hoverScale = new Vector3(1.05f, 1.05f, 1f);
        [SerializeField] private Vector3 pressedScale = new Vector3(0.98f, 0.98f, 1f);

        [SerializeField] private float hoverDuration = 0.12f;
        [SerializeField] private float pressDuration = 0.06f;
        [SerializeField] private Ease hoverEase = Ease.OutQuad;
        [SerializeField] private Ease pressEase = Ease.OutQuad;

        private Tween scaleTween;
        private bool isHovering;

        private void Awake()
        {
            normalScale = transform.localScale;
        }

        /// <summary>마우스가 올라오면 버튼을 살짝 키운다.</summary>
        public void OnPointerEnter(PointerEventData eventData)
        {
            isHovering = true;
            ScaleTo(hoverScale, hoverDuration, hoverEase);
        }

        /// <summary>버튼을 원래 크기로 되돌린다.</summary>
        public void OnPointerExit(PointerEventData eventData)
        {
            isHovering = false;
            ScaleTo(normalScale, hoverDuration, hoverEase);
        }

        /// <summary>버튼을 살짝 줄여 눌린 느낌을 준다.</summary>
        public void OnPointerDown(PointerEventData eventData)
        {
            ScaleTo(pressedScale, pressDuration, pressEase);
        }

        /// <summary>마우스가 위에 있으면 키운 크기로, 아니면 원래 크기로 되돌린다.</summary>
        public void OnPointerUp(PointerEventData eventData)
        {
            ScaleTo(isHovering ? hoverScale : normalScale, hoverDuration, hoverEase);
        }

        private void ScaleTo(Vector3 targetScale, float duration, Ease ease)
        {
            scaleTween?.Kill();
            scaleTween = transform
                .DOScale(targetScale, duration)
                .SetEase(ease)
                .SetUpdate(true);
        }

        private void OnDisable()
        {
            scaleTween?.Kill();
            transform.localScale = normalScale;
            isHovering = false;
        }

        private void OnDestroy()
        {
            scaleTween?.Kill();
        }
    }
}
