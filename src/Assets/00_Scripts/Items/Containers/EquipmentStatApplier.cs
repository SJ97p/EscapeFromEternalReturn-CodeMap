using System.Collections.Generic;
using HBDinosaur_ER_Project.ItemData;
using HBDinosaur_ER_Project.itemData;
using HBDinosaur_ER_Project.Player;
using UnityEngine;

namespace HBDinosaur_ER_Project.InventoryRewrite
{
    /// <summary>장비를 끼고 벗을 때 그 장비의 능력치를 플레이어에게 더하고 뺀다.</summary>
    public class EquipmentStatApplier
    {
        /// <summary>벗은 장비의 능력치를 빼고 새로 낀 장비의 능력치를 더한다. 없는 쪽은 -1로 준다.</summary>
        public void Replace(int oldItemId, int newItemId)
        {
            if (oldItemId == newItemId) return;

            var playerStat = FindPlayerStat();
            if (playerStat == null) return;

            if (TryGetEquipmentData(oldItemId, out EquipmentItemData oldEquipment))
                playerStat.RemoveEquipmentStats(oldEquipment);

            if (TryGetEquipmentData(newItemId, out EquipmentItemData newEquipment))
                playerStat.ApplyEquipmentStats(newEquipment);
        }

        /// <summary>이미 끼고 있는 장비들의 능력치를 한꺼번에 더한다.</summary>
        public void ApplyAll(IEnumerable<int> equippedItemIds)
        {
            var playerStat = FindPlayerStat();
            if (playerStat == null) return;

            foreach (int itemId in equippedItemIds)
            {
                if (TryGetEquipmentData(itemId, out EquipmentItemData equipment))
                    playerStat.ApplyEquipmentStats(equipment);
            }
        }

        private static PlayerStat FindPlayerStat()
        {
            var playerObj = GameObject.FindWithTag("Player");
            return playerObj != null ? playerObj.GetComponent<PlayerStat>() : null;
        }

        private static bool TryGetEquipmentData(int itemId, out EquipmentItemData equipment)
        {
            equipment = default;
            if (itemId < 0) return false;

            var itemData = ItemDatabase.Instance.GetItemByID(itemId);
            if (!itemData.HasValue || !itemData.Value.IsEquippable) return false;

            equipment = itemData.Value.EquipmentData;
            return true;
        }
    }
}
