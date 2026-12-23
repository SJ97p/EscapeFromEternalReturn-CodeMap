using HBDinosaur_ER_Project.ItemData;
using HBDinosaur_ER_Project.ItemData;
using HBDinosaur_ER_Project.InventoryLogic;
using HBDinosaur_ER_Project.StorageSystem;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.UI;

namespace HBDinosaur_ER_Project.InventoryView
{
    /// <summary>끌어 놓기가 되는 인벤토리 칸 버튼의 공통 바탕이다.</summary>
    [RequireComponent(typeof(Image))]
    public abstract class InventoryButton : MonoBehaviour,
        IBeginDragHandler, IDragHandler, IEndDragHandler, IDropHandler
    {
        [SerializeField] protected Image IconImage;
        
        public Item CurrentItem { get; protected set; }
        public int SlotIndex { get; protected set; }
        public abstract InventoryOwnerType OwnerType { get; }

        protected DragFollowIcon dragFollowIcon;
        protected InventoryUI inventoryUI;

        private Color originColor;
        private Image image;


        protected virtual void Awake()
        {
            originColor = GetComponent<Image>().color;
            image = GetComponent<Image>();
            Image[] images = GetComponentsInChildren<Image>(includeInactive: true);
            IconImage = images.Length > 1 ? images[1] : null;
        }

        protected virtual void OnEnable()
        {
            dragFollowIcon = FindAnyObjectByType<DragFollowIcon>(FindObjectsInactive.Include);
            inventoryUI = GetComponentInParent<InventoryUI>();
        }

        /// <summary>칸에 아이템의 아이콘과 등급 색을 보여 주고 없으면 비운다.</summary>
        public virtual void UpdateDisplay(Item item)
        {
            CurrentItem = item;
            

            if (item != null && item.data.Icon != null)
            {
                IconImage.sprite = item.data.Icon;
                var c = IconImage.color;
                c.a = 1f;
                IconImage.color = c;
                IconImage.enabled = true;
               
                image.color = item.data.Grade.ToColor(); // 아이템이 들어왔을 때
            }
            else
            {
                IconImage.sprite = null;
                var c = IconImage.color;
                c.a = 0f;
                IconImage.color = c;
                IconImage.enabled = false;

                image.color = originColor; // 아이템이 떠났을 때 인벤토리 기본 색상으로
            }
        }

        /// <summary>아이템이 있으면 끌기를 시작하고 칸 아이콘을 숨긴다.</summary>
        public void OnBeginDrag(PointerEventData eventData)
        {
            if (CurrentItem == null) return;
            dragFollowIcon.Show(CurrentItem.data.Icon, eventData.position);
            inventoryUI.RegisterDragStart(new DragPayload(CurrentItem, SlotIndex, OwnerType));

            IconImage.enabled = false; // 드래그를 시작할 떄 시작 위치 아이콘 비활성화
        }

        /// <summary>끄는 동안 아이콘을 마우스 위치로 옮긴다.</summary>
        public void OnDrag(PointerEventData eventData)
        {
            if (CurrentItem == null) return;
            dragFollowIcon.Move(eventData.position);
        }

        /// <summary>끌기를 끝내고 아이콘을 숨긴 뒤 칸 그림을 되살린다.</summary>
        public void OnEndDrag(PointerEventData eventData)
        {
            dragFollowIcon.Hide();
            inventoryUI.HandleDragEnd();

            if (CurrentItem != null)
                IconImage.enabled = true; // 드래그가 끝났을 때, 현재 위치의 아이템이 null이 아니라면 활성화
        }

        /// <summary>끌어 놓은 곳이 이 칸임을 인벤토리 화면에 넘긴다.</summary>
        public void OnDrop(PointerEventData eventData)
        {
            inventoryUI.HandleDrop(this);
        }

        /// <summary>끌어온 아이템을 받는 처리를 하위 버튼이 정한다.</summary>
        public abstract void OnReceiveDrop(DragPayload payload);
        /// <summary>끌어온 아이템을 받을 수 있는지 알려 주며 기본은 참이다.</summary>
        public virtual bool CanAcceptDrop(DragPayload payload) => true;
    }
}
