using HBDinosaur_ER_Project.InventoryLogic;
using HBDinosaur_ER_Project.InventoryView;
using HBDinosaur_ER_Project.ItemData;
using System.Collections;
using UnityEngine;

namespace HBDinosaur_ER_Project.InventoryView
{
    /// <summary>장비 버튼 다섯 개를 장착 목록에 맞춰 보여 준다.</summary>
    public class EquipmentHud2 : MonoBehaviour
    {
        // 인스펙터에서 5개 슬롯 버튼 연결 (순서: Weapon, Armor, Helmet, Accessory, Shoes)
        [SerializeField] private EquipmentButton[] slotButtons; // 5개

        private Equipment2 equipment;

        /// <summary>버튼을 장착 목록에 연결하고 장비가 바뀌면 새로 그리게 한다.</summary>
        public void Init(Equipment2 equipment)
        {
            this.equipment = equipment;

            for (int i = 0; i < slotButtons.Length; i++)
                slotButtons[i].Init(i, equipment);

            InventoryEventBus.Instance.OnEquipmentChanged += OnEquipmentChanged;

            Refresh();
        }

        private void OnDestroy()
        {
            InventoryEventBus.Instance.OnEquipmentChanged -= OnEquipmentChanged;
        }

        private void OnEquipmentChanged(int slotIndex)
        {
            slotButtons[slotIndex].UpdateDisplay(equipment.items[slotIndex]);
        }

        private void Refresh()
        {
            for (int i = 0; i < slotButtons.Length; i++)
                slotButtons[i].UpdateDisplay(equipment.items[i]);
        }
    }
}
