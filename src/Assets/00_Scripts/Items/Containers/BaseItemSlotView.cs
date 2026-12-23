using HBDinosaur_ER_Project.StorageSystem;
using HBDinosaur_ER_Project.UI.DragDrop;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.UI;

namespace HBDinosaur_ER_Project.UI.Slots
{
    /// <summary>아이템 칸의 끌어 놓기와 클릭 처리를 맡는 공통 바탕이다.</summary>
    public abstract class BaseItemSlotView : MonoBehaviour,
        IBeginDragHandler, IDragHandler, IEndDragHandler, IDropHandler, IPointerClickHandler
    {
        [SerializeField] protected Image iconImage;

        protected int x;
        protected int y;

        private bool wasDragging;

        private UIDragDropManager dragDropManager;

        protected virtual void Awake()
        {
            dragDropManager = GetComponentInParent<Canvas>().GetComponentInChildren<UIDragDropManager>(true);

            if (dragDropManager == null)
            {
                Debug.LogError($"[{nameof(BaseItemSlotView)}] UIDragDropManager not found in parents.");
            }
        }

        /// <summary>칸의 가로세로 위치를 정하고 하위 칸의 준비 작업을 실행한다.</summary>
        public void Initialize(int x, int y)
        {
            this.x = x;
            this.y = y;

            OnInitialized();
        }

        protected virtual void OnInitialized() { }

        protected abstract IItemContainer GetContainer();
        protected abstract Sprite GetSlotIcon();
        protected abstract bool HasItem();

        /// <summary>아이템이 있으면 끌기를 시작하고 따라다니는 아이콘을 띄운다.</summary>
        public virtual void OnBeginDrag(PointerEventData eventData)
        {
            if (dragDropManager == null)
                return;

            var container = GetContainer();

            if (container == null || !HasItem())
                return;

            wasDragging = true;

            UIDragPayload payload = new UIDragPayload(
                container.ContainerType,
                x,
                y,
                container.GetItemId(x, y),
                container.GetAmount(x, y)
            );

            dragDropManager.BeginDrag(
                container,
                payload,
                GetSlotIcon(),
                eventData.position
            );

            if (iconImage != null)
                iconImage.enabled = false;
        }

        /// <summary>끄는 동안 아이콘을 마우스 위치로 옮긴다.</summary>
        public virtual void OnDrag(PointerEventData eventData)
        {
            if (dragDropManager == null)
                return;

            if (!dragDropManager.IsDragging)
                return;

            dragDropManager.UpdateDrag(eventData.position);
        }

        /// <summary>끌기를 끝내고 칸 아이콘을 되살린 뒤 화면을 새로 그린다.</summary>
        public virtual void OnEndDrag(PointerEventData eventData)
        {
            if (dragDropManager == null)
                return;

            if (iconImage != null)
                iconImage.enabled = true;

            dragDropManager.EndDrag();

            GetContainer()?.RefreshUI();
        }

        /// <summary>끌어온 아이템을 이 칸으로 옮길 수 있으면 옮긴다.</summary>
        public virtual void OnDrop(PointerEventData eventData)
        {
            Debug.Log("Drop");
            if (dragDropManager == null)
                return;

            if (!dragDropManager.IsDragging)
                return;

            var targetContainer = GetContainer();

            if (targetContainer == null)
                return;

            UIDragPayload payload = dragDropManager.CurrentPayload;

            if (targetContainer.CanDrop(payload, x, y))
            {
                bool success = targetContainer.HandleDrop(payload, x, y);

                if (success)
                {
                    dragDropManager.SourceContainer?.RefreshUI();
                    targetContainer.RefreshUI();
                }
            }

            dragDropManager.EndDrag();
        }

        /// <summary>왼쪽 클릭한 아이템을 사용하거나 다른 보관함으로 빠르게 옮긴다.</summary>
        public virtual void OnPointerClick(PointerEventData eventData)
        {
            if (wasDragging)
            {
                wasDragging = false;
                return;
            }

            if (eventData.button != PointerEventData.InputButton.Left)
                return;

            if (!HasItem())
                return;

            var container = GetContainer();

            if (container == null)
                return;

            bool moved = container.HandleClick(x, y);

            if (moved)
                container.RefreshUI();
        }

        /// <summary>칸의 현재 아이템에 맞춰 화면을 다시 그린다.</summary>
        public abstract void Refresh();
    }
}
