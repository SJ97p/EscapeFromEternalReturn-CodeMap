using HBDinosaur_ER_Project.InventoryLogic;
using HBDinosaur_ER_Project.InventoryView;
using HBDinosaur_ER_Project.ItemData;
using HBDinosaur_ER_Project.ItemData;
using HBDinosaur_ER_Project.InventoryLogic;
using UnityEngine;
using UnityEngine.EventSystems;

namespace HBDinosaur_ER_Project.InventoryView
{
    /// <summary>이전 방식의 상대 보관함 칸 버튼으로 클릭해 가져온다.</summary>
    public class TargetInventoryButton : InventoryButton, IPointerClickHandler
    {
        public override InventoryOwnerType OwnerType => InventoryOwnerType.TARGET_INVEN;

        private Inventory targetInventory;

        /// <summary>칸 번호와 상대 보관함, 상위 인벤토리 화면을 연결한다.</summary>
        public void Init(int slotIndex, Inventory inventory)
        {
            SlotIndex = slotIndex;
            targetInventory = inventory;
            inventoryUI = GetComponentInParent<InventoryUI>();
        }

        /// <summary>왼쪽 클릭하면 아이템을 가져오고 자리가 없으면 되돌린다.</summary>
        public void OnPointerClick(PointerEventData eventData)
        {
            if (eventData.button != PointerEventData.InputButton.Left) return;
            if (CurrentItem == null) return;

            var playerInventory = inventoryUI.PlayerInventory; // Instance 대신 inventoryUI 필드
            if (playerInventory == null) return;

            var taken = targetInventory.TakeItem(SlotIndex);
            if (taken == null) return;

            bool added = playerInventory.AddItem(taken);
            if (!added)
            {
                targetInventory.items[SlotIndex] = taken;
                InventoryEventBus.Instance.PublishSlotChanged(targetInventory, SlotIndex);
                Debug.Log("플레이어 인벤토리가 가득 찼습니다.");
            }
        }

        /// <summary>끌어온 아이템은 받지 않는다고 답한다.</summary>
        public override bool CanAcceptDrop(DragPayload payload) => false;

        /// <summary>상대 칸은 놓기를 받지 않으므로 아무 일도 하지 않는다.</summary>
        public override void OnReceiveDrop(DragPayload payload) { }
    }
}
