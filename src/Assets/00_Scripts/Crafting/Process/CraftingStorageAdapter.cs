using System;
using HBDinosaur_ER_Project.StorageSystem;

using UnityEngine;

namespace HBDinosaur_ER_Project.Crafting
{
    /// <summary>제작할 때 인벤토리와 창고를 하나의 재료 보관함처럼 다룬다.</summary>
    public class CraftingStorageAdapter
    {
        private readonly Storage inventory;
        private readonly Storage storage;

        public CraftingStorageAdapter(Storage inventory, Storage storage)
        {
            this.inventory = inventory;
            this.storage = storage;

            Debug.Log(
    $"[CraftingStorageAdapter] Created. " +
    $"inventory={(inventory != null ? "OK" : "NULL")}, " +
    $"storage={(storage != null ? "OK" : "NULL")}");
        }

        /// <summary>인벤토리와 창고에 있는 해당 아이템 수를 합해 준다.</summary>
        public int GetTotalItemCount(int itemId)
        {
            Debug.Log($"[CraftingStorageAdapter] GetTotalItemCount itemId={itemId}");

            int count = 0;

            if (inventory != null)
            {
                int inventoryCount = inventory.GetItemCount(itemId);
                Debug.Log($"[CraftingStorageAdapter] inventoryCount={inventoryCount}");
                count += inventoryCount;
            }
            else
            {
                Debug.LogWarning("[CraftingStorageAdapter] inventory is NULL.");
            }

            if (storage != null)
            {
                int storageCount = storage.GetItemCount(itemId);
                Debug.Log($"[CraftingStorageAdapter] storageCount={storageCount}");
                count += storageCount;
            }
            else
            {
                Debug.LogWarning("[CraftingStorageAdapter] storage is NULL.");
            }

            Debug.Log($"[CraftingStorageAdapter] totalCount={count}");
            return count;
        }
        /// <summary>합계 수량이 요청한 만큼 있는지 알려 준다.</summary>
        public bool HasItem(int itemId, int amount)
        {
            return GetTotalItemCount(itemId) >= amount;
        }
        /// <summary>인벤토리부터 빼고 모자라면 창고에서 빼며 합계가 부족하면 거짓을 준다.</summary>
        public bool RemoveItem(int itemId, int amount)
        {
            if (!HasItem(itemId, amount))
                return false;

            int remaining = amount;

            if (inventory != null)
                remaining -= inventory.RemoveItemUpTo(itemId, remaining);

            if (remaining > 0 && storage != null)
                remaining -= storage.RemoveItemUpTo(itemId, remaining);

            return remaining <= 0;
        }
        /// <summary>전부 들어가는 인벤토리나 창고에 넣고 둘 다 안 되면 거짓을 준다.</summary>
        public bool AddItem(int itemId, int amount)
        {
            return TryAddWhole(inventory, itemId, amount) || TryAddWhole(storage, itemId, amount);
        }

        /// <summary>인벤토리와 창고를 함께 바꾸는 일을 하고, 실패하면 둘 다 하기 전으로 되돌린다.</summary>
        public bool TryChange(Func<bool> change)
        {
            var inventoryItems = inventory?.CaptureItems();
            var storageItems = storage?.CaptureItems();

            if (change())
                return true;

            inventory?.RestoreItems(inventoryItems);
            storage?.RestoreItems(storageItems);
            return false;
        }

        // 수량을 다 넣지 못하면 일부만 남기지 않고 되돌린다.
        private static bool TryAddWhole(Storage target, int itemId, int amount)
        {
            if (target == null)
                return false;

            var items = target.CaptureItems();
            if (target.AddItem(itemId, amount))
                return true;

            target.RestoreItems(items);
            return false;
        }
    }

}
