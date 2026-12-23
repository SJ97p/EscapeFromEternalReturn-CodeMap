using HBDinosaur_ER_Project.InventoryData;
using HBDinosaur_ER_Project.ItemData;
using HBDinosaur_ER_Project.ItemData;
using UnityEngine;
namespace HBDinosaur_ER_Project.InventoryLogic
{
    /// <summary>다섯 부위의 장착 아이템을 관리한다.</summary>
    public class Equipment2 : IInteractable
    {
        // 슬롯 순서: 0=Weapon, 1=Armor, 2=Helmet, 3=Accessory, 4=Shoes
        public Item[] items { get; private set; }

        private static readonly EquipmentSlotType[] SlotTypes = new[]
        {
        EquipmentSlotType.WEAPON,
        EquipmentSlotType.ARMOR,
        EquipmentSlotType.HELMET,
        EquipmentSlotType.ACCESSORY,
        EquipmentSlotType.SHOES
        };

        public Equipment2()
        {
            items = new Item[SlotTypes.Length];
        }

        /// <summary>칸 번호가 받는 장비 부위를 알려 준다.</summary>
        public EquipmentSlotType GetSlotType(int slotIndex)
        {
            if (slotIndex < 0 || slotIndex >= SlotTypes.Length) return EquipmentSlotType.NONE;
            return SlotTypes[slotIndex];
        }

        // 해당 부위의 슬롯 인덱스 반환
        /// <summary>장비 부위의 칸 번호를 주고 없으면 -1을 준다.</summary>
        public int GetSlotIndex(EquipmentSlotType slotType)
        {
            for (int i = 0; i < SlotTypes.Length; i++)
                if (SlotTypes[i] == slotType) return i;
            return -1;
        }

        /// <summary>부위가 맞으면 아이템을 칸에 끼우고 장비 변경을 알린다.</summary>
        public bool Equip(Item item, int slotIndex)
        {
            if (!CanEquip(item, slotIndex)) return false;

            items[slotIndex] = item;
            InventoryEventBus.Instance.PublishSlotChanged(null, slotIndex); // Equipment는 별도 이벤트
            InventoryEventBus.Instance.PublishEquipmentChanged(slotIndex);
            return true;
        }

        /// <summary>칸의 장비를 빼서 돌려주고 없으면 빈값을 준다.</summary>
        public Item Unequip(int slotIndex)
        {
            if (slotIndex < 0 || slotIndex >= items.Length || items[slotIndex] == null) return null;

            var unequipped = items[slotIndex];
            items[slotIndex] = null;
            InventoryEventBus.Instance.PublishEquipmentChanged(slotIndex);
            return unequipped;
        }

        /// <summary>아이템의 부위가 칸과 맞는지 알려 준다.</summary>
        public bool CanEquip(Item item, int slotIndex)
        {
            if (item == null) return false;
            if (slotIndex < 0 || slotIndex >= items.Length) return false;
            return item.data.EquipmentSlotType == SlotTypes[slotIndex];
        }

        /// <summary>요청한 장착이나 해제를 할 수 있는지 알려 준다.</summary>
        public bool CanInteract(InteractContext context)
        {
            return context.interactType switch
            {
                InventoryInteractType.EQUIPITEM => CanEquip(context.item, context.toSlotIndex),
                InventoryInteractType.UNEQUIPITEM => context.fromSlotIndex >= 0 && context.fromSlotIndex < items.Length && items[context.fromSlotIndex] != null,
                _ => false
            };
        }

        /// <summary>요청에 따라 장비를 끼우거나 빼고 처리 완료를 알린다.</summary>
        public void Interact(InteractContext context)
        {
            if (!CanInteract(context)) return;

            switch (context.interactType)
            {
                case InventoryInteractType.EQUIPITEM:
                    Equip(context.item, context.toSlotIndex);
                    break;
                case InventoryInteractType.UNEQUIPITEM:
                    Unequip(context.fromSlotIndex);
                    break;
            }

            InventoryEventBus.Instance.PublishInteracted(context.interactType);
        }
    }
}
