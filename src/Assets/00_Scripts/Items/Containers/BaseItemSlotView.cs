using HBDinosaur_ER_Project.ItemData;
using HBDinosaur_ER_Project.StorageSystem;
using HBDinosaur_ER_Project.UI.DragDrop;
using TMPro;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.UI;

namespace HBDinosaur_ER_Project.UI.Slots
{
    /// <summary>아이템 칸의 아이콘과 수량 그리기, 끌어 놓기, 클릭 처리를 맡는 공통 바탕이다.</summary>
    public abstract class BaseItemSlotView : MonoBehaviour,
        IBeginDragHandler, IDragHandler, IEndDragHandler, IDropHandler, IPointerClickHandler
    {
        [SerializeField] protected Image iconImage;

        // 수량을 보여 주지 않는 칸은 비워 둔다.
        [SerializeField] private TMP_Text amountText;

        protected int x;
        protected int y;

        private IItemContainer container;
        private bool isDragSource;

        private UIDragDropManager dragDropManager;

        protected virtual void Awake()
        {
            dragDropManager = GetComponentInParent<Canvas>().GetComponentInChildren<UIDragDropManager>(true);

            if (dragDropManager == null)
            {
                Debug.LogError($"[{nameof(BaseItemSlotView)}] UIDragDropManager not found in parents.");
            }
        }

        // 꺼진 물체는 끌기 끝 알림을 받지 못하므로, 끌려 나가던 칸이 꺼지면 여기서 끌기를 끝낸다.
        protected virtual void OnDisable()
        {
            if (!isDragSource)
                return;

            isDragSource = false;

            if (dragDropManager != null)
                dragDropManager.EndDrag();

            // 끌기를 시작할 때 숨긴 칸 아이콘을 되살린다.
            if (iconImage != null)
                iconImage.enabled = iconImage.sprite != null;
        }

        /// <summary>칸의 가로세로 위치와 이 칸이 보여 줄 보관함을 정한다.</summary>
        public void Initialize(int x, int y, IItemContainer container)
        {
            this.x = x;
            this.y = y;
            this.container = container;
        }

        /// <summary>아이템이 있으면 끌기를 시작하고 따라다니는 아이콘을 띄운다.</summary>
        public virtual void OnBeginDrag(PointerEventData eventData)
        {
            if (dragDropManager == null)
                return;

            if (container == null || container.IsEmpty(x, y))
                return;

            isDragSource = true;

            UIDragPayload payload = new UIDragPayload(container.ContainerType, x, y);

            dragDropManager.BeginDrag(
                container,
                payload,
                GetItemIcon(container.GetItemId(x, y)),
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

        /// <summary>끌기를 끝내고 끄는 동안 숨겼던 칸 아이콘을 현재 내용으로 다시 그린다.</summary>
        public virtual void OnEndDrag(PointerEventData eventData)
        {
            isDragSource = false;

            if (dragDropManager == null)
                return;

            dragDropManager.EndDrag();

            Refresh();
        }

        /// <summary>끌어온 아이템을 이 칸으로 옮길 수 있으면 옮긴다.</summary>
        public virtual void OnDrop(PointerEventData eventData)
        {
            if (dragDropManager == null)
                return;

            if (!dragDropManager.IsDragging)
                return;

            if (container == null)
                return;

            UIDragPayload payload = dragDropManager.CurrentPayload;

            if (container.CanDrop(payload, x, y))
                container.HandleDrop(payload, x, y);

            dragDropManager.EndDrag();
        }

        /// <summary>왼쪽 클릭한 아이템을 사용하거나 다른 보관함으로 빠르게 옮긴다. 끌다 놓은 것은 클릭으로 치지 않는다.</summary>
        public virtual void OnPointerClick(PointerEventData eventData)
        {
            if (eventData.dragging)
                return;

            if (eventData.button != PointerEventData.InputButton.Left)
                return;

            if (container == null || container.IsEmpty(x, y))
                return;

            container.HandleClick(x, y);
        }

        /// <summary>칸의 현재 아이템에 맞춰 아이콘과 두 개 이상일 때의 수량을 다시 그린다.</summary>
        public virtual void Refresh()
        {
            int itemId = container != null ? container.GetItemId(x, y) : -1;
            int amount = itemId >= 0 ? container.GetAmount(x, y) : 0;

            ItemDataStruct? itemData = null;
            if (itemId >= 0 && amount > 0)
                itemData = ItemDatabase.Instance.GetItemByID(itemId);

            Sprite icon = itemData.HasValue ? itemData.Value.Icon : null;

            iconImage.sprite = icon;
            iconImage.enabled = icon != null;

            if (amountText != null)
                amountText.text = itemData.HasValue && amount > 1 ? amount.ToString() : "";
        }

        private static Sprite GetItemIcon(int itemId)
        {
            if (itemId < 0)
                return null;

            ItemDataStruct? itemData = ItemDatabase.Instance.GetItemByID(itemId);
            return itemData.HasValue ? itemData.Value.Icon : null;
        }
    }
}
