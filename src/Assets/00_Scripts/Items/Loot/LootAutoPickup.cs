using System.Collections;
using HBDinosaur_ER_Project.InventoryRewrite;
using HBDinosaur_ER_Project.ItemData;
using HBDinosaur_ER_Project.StorageSystem;
using HBDinosaur_ER_Project.UI.DragDrop;
using UnityEngine;
using UnityEngine.UI;

namespace HBDinosaur_ER_Project.InventoryView
{
    /// <summary>상자를 연 뒤 추출할 수 있는 아이템을 시간 간격을 두고 하나씩 인벤토리로 옮긴다.</summary>
    public class LootAutoPickup
    {
        private const float FirstPickupDelay = 1f;
        private const float NextPickupDelay = 0.2f;

        // 상자 창이 꺼지면 줍기도 함께 멈추도록 코루틴을 창에서 돌린다.
        private readonly MonoBehaviour lootWindow;
        private readonly Image progressImage;

        private Coroutine pickupCoroutine;

        public LootAutoPickup(MonoBehaviour lootWindow, Image progressImage)
        {
            this.lootWindow = lootWindow;
            this.progressImage = progressImage;
        }

        /// <summary>하던 줍기를 멈추고 이 상자에서 새로 줍기 시작한다.</summary>
        public void Start(Storage lootStorage)
        {
            Stop();
            pickupCoroutine = lootWindow.StartCoroutine(PickUpAll(lootStorage));
        }

        /// <summary>줍기를 멈추고 진행 표시를 비운다.</summary>
        public void Stop()
        {
            if (pickupCoroutine != null)
            {
                lootWindow.StopCoroutine(pickupCoroutine);
                pickupCoroutine = null;
            }

            ShowProgress(0f);
        }

        private IEnumerator PickUpAll(Storage lootStorage)
        {
            if (!HasExtractableItem(lootStorage))
                yield break;

            float timer = 0f;

            while (timer <= FirstPickupDelay)
            {
                timer += Time.deltaTime;
                ShowProgress(timer / FirstPickupDelay);
                yield return null;
            }

            ShowProgress(0f);

            // 일부만 합쳐지고 남은 수량도 이어서 줍도록 매번 상자를 처음부터 다시 훑는다.
            while (TryPickUpNext(lootStorage))
            {
                timer = 0f;

                while (timer <= NextPickupDelay)
                {
                    timer += Time.deltaTime;
                    ShowProgress(timer / NextPickupDelay);
                    yield return null;
                }

                ShowProgress(0f);
            }

            pickupCoroutine = null;
        }

        private static bool TryPickUpNext(Storage lootStorage)
        {
            for (int y = 0; y < lootStorage.Height; y++)
            {
                for (int x = 0; x < lootStorage.Width; x++)
                {
                    if (!IsExtractable(lootStorage.GetSlot(x, y)))
                        continue;

                    if (!TryFindInventorySlot(x, y, out int toX, out int toY))
                        continue;

                    if (UIItemMoveManager.Instance.TryMove(
                        ItemContainerType.Loot, x, y,
                        ItemContainerType.Inventory, toX, toY))
                        return true;
                }
            }

            return false;
        }

        private static bool HasExtractableItem(Storage lootStorage)
        {
            foreach (StorageSlot slot in lootStorage.Slots)
            {
                if (IsExtractable(slot))
                    return true;
            }

            return false;
        }

        private static bool IsExtractable(StorageSlot slot)
        {
            if (slot == null || slot.IsEmpty)
                return false;

            var itemData = ItemDatabase.Instance.GetItemByID(slot.ItemId);
            return itemData.HasValue && itemData.Value.IsExtractable;
        }

        private static bool TryFindInventorySlot(int fromX, int fromY, out int toX, out int toY)
        {
            toX = -1;
            toY = -1;

            IItemContainer inventory = UIItemMoveManager.Instance.GetContainer(ItemContainerType.Inventory);
            if (inventory == null)
                return false;

            for (int y = 0; y < inventory.Height; y++)
            {
                for (int x = 0; x < inventory.Width; x++)
                {
                    if (UIItemMoveManager.Instance.CanMove(
                        ItemContainerType.Loot, fromX, fromY,
                        ItemContainerType.Inventory, x, y))
                    {
                        toX = x;
                        toY = y;
                        return true;
                    }
                }
            }

            return false;
        }

        private void ShowProgress(float ratio)
        {
            if (progressImage != null)
                progressImage.fillAmount = ratio;
        }
    }
}
