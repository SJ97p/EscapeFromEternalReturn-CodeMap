using System.Collections.Generic;
using HBDinosaur_ER_Project.Database;
using HBDinosaur_ER_Project.InventoryLogic;
using HBDinosaur_ER_Project.ItemData;
using SingletonPattern_Scripts;
using UnityEngine;

namespace HBDinosaur_ER_Project.StorageSystem
{
    /// <summary>격자 칸에 아이템과 수량을 담고 더하기, 빼기, 저장 변환을 한다.</summary>
    public class Storage
    {
        public int Width { get; private set; }
        public int Height { get; private set; }
        private StorageSlot[,] slots;

        public StorageSlot[,] Slots => slots;

        public Storage(int width, int height)
        {
            Width = width;
            Height = height;

            slots = new StorageSlot[width, height];
            InitializeSlots();
        }
        private void InitializeSlots()
        {
            for (int x = 0; x < Width; x++)
            {
                for (int y = 0; y < Height; y++)
                {
                    slots[x, y] = new StorageSlot
                    {
                        X = x,
                        Y = y,
                        ItemId = -1,
                        Amount = 0
                    };
                }
            }
        }

        /// <summary>칸을 모두 비운 뒤 저장 자료의 아이템을 제자리에 채운다.</summary>
        public void LoadFromDB(List<StorageData> rows)
        {
            ClearAll();

            foreach (var row in rows)
            {
                if (!IsValidPosition(row.X, row.Y))
                    continue;

                slots[row.X, row.Y].SetItem(row.ItemId, row.Quantity);
            }
        }
        /// <summary>위치가 격자 범위 안인지 알려 준다.</summary>
        public bool IsValidPosition(int x, int y)
        {
            return x >= 0 && x < Width && y >= 0 && y < Height;
        }

        /// <summary>해당 칸을 주고 범위 밖이면 빈값을 준다.</summary>
        public StorageSlot GetSlot(int x, int y)
        {
            if (!IsValidPosition(x, y))
                return null;

            return slots[x, y];
        }
        /// <summary>범위 안의 칸에 아이템과 수량을 써넣는다.</summary>
        public void SetItem(int x, int y, int itemId, int amount)
        {
            if (!IsValidPosition(x, y))
                return;

            slots[x, y].SetItem(itemId, amount);
        }
        /// <summary>범위 안에 있는 칸의 아이템을 비운다.</summary>
        public void ClearSlot(int x, int y)
        {
            if (!IsValidPosition(x, y))
                return;

            slots[x, y].Clear();
        }
        /// <summary>모든 칸을 비운다.</summary>
        public void ClearAll()
        {
            foreach (StorageSlot slot in slots)
                slot.Clear();
        }

        /// <summary>모든 칸의 아이템과 수량을 복사해 둔다.</summary>
        public (int itemId, int amount)[,] CaptureItems()
        {
            var items = new (int itemId, int amount)[Width, Height];
            foreach (StorageSlot slot in slots)
                items[slot.X, slot.Y] = (slot.ItemId, slot.Amount);
            return items;
        }

        /// <summary>복사해 둔 아이템과 수량으로 모든 칸을 되돌린다.</summary>
        public void RestoreItems((int itemId, int amount)[,] items)
        {
            foreach (StorageSlot slot in slots)
                slot.SetItem(items[slot.X, slot.Y].itemId, items[slot.X, slot.Y].amount);
        }

        /// <summary>모든 칸에 있는 해당 아이템 수를 합해 준다.</summary>
        public int GetItemCount(int itemId)
        {
            int count = 0;

            for (int x = 0; x < Width; x++)
            {
                for (int y = 0; y < Height; y++)
                {
                    StorageSlot slot = slots[x, y];

                    if (slot.ItemId == itemId)
                    {
                        Debug.Log($"[Storage] Found itemId={itemId} at ({x},{y}), amount={slot.Amount}");
                        count += slot.Amount;
                    }
                }
            }

            Debug.Log($"[Storage] GetItemCount itemId={itemId}, total={count}");
            return count;
        }
        /// <summary>해당 아이템이 요청한 수량 이상 있는지 알려 준다.</summary>
        public bool HasItem(int itemId, int amount)
        {
            if (amount <= 0)
                return true;

            return GetItemCount(itemId) >= amount;
        }
        /// <summary>요청 수량까지 있는 만큼 빼고 실제로 뺀 수를 준다.</summary>
        public int RemoveItemUpTo(int itemId, int amount)
        {
            if (itemId < 0 || amount <= 0)
                return 0;

            int remaining = amount;
            int removed = 0;

            for (int y = 0; y < Height; y++)
            {
                for (int x = 0; x < Width; x++)
                {
                    if (remaining <= 0)
                        return removed;

                    StorageSlot slot = slots[x, y];

                    if (slot.ItemId != itemId || slot.Amount <= 0)
                        continue;

                    int removeAmount = Mathf.Min(slot.Amount, remaining);
                    int nextAmount = slot.Amount - removeAmount;

                    if (nextAmount <= 0)
                        slot.Clear();
                    else
                        slot.SetItem(itemId, nextAmount);

                    remaining -= removeAmount;
                    removed += removeAmount;
                }
            }

            return removed;
        }
        /// <summary>수량이 충분할 때만 빼고 성공 여부를 알려 준다.</summary>
        public bool RemoveItem(int itemId, int amount)
        {
            if (!HasItem(itemId, amount))
                return false;

            return RemoveItemUpTo(itemId, amount) == amount;
        }

        /// <summary>기존 묶음부터 채워 넣고 다 못 넣으면 일부를 남긴 채 거짓을 준다.</summary>
        public bool AddItem(int itemId, int amount)
        {
            if (itemId < 0 || amount <= 0)
                return false;

            ItemDataStruct? data = ItemDatabase.Instance.GetItemByID(itemId);
            if (!data.HasValue)
                return false;

            int maxStack = Mathf.Max(1, data.Value.MaxStack);
            int remaining = amount;

            // 1. 기존 같은 아이템 스택부터 채우기
            for (int y = 0; y < Height; y++)
            {
                for (int x = 0; x < Width; x++)
                {
                    StorageSlot slot = slots[x, y];

                    if (slot.ItemId != itemId)
                        continue;

                    if (slot.Amount >= maxStack)
                        continue;

                    int addAmount = Mathf.Min(maxStack - slot.Amount, remaining);
                    slot.SetItem(itemId, slot.Amount + addAmount);

                    remaining -= addAmount;

                    if (remaining <= 0)
                        return true;
                }
            }

            // 2. 빈 슬롯에 새로 넣기
            for (int y = 0; y < Height; y++)
            {
                for (int x = 0; x < Width; x++)
                {
                    StorageSlot slot = slots[x, y];

                    if (slot.ItemId != -1 || slot.Amount > 0)
                        continue;

                    int addAmount = Mathf.Min(maxStack, remaining);
                    slot.SetItem(itemId, addAmount);

                    remaining -= addAmount;

                    if (remaining <= 0)
                        return true;
                }
            }

            return false;
        }
        /// <summary>아이템이 든 칸들을 저장용 자료 목록으로 바꿔 준다.</summary>
        public List<StorageData> ExportToStorageData(StorageType storageType, int saveId)
        {
            List<StorageData> exportedData = new List<StorageData>();

            for (int y = 0; y < Height; y++)
            {
                for (int x = 0; x < Width; x++)
                {
                    StorageSlot slot = slots[x, y];

                    //  중요: 아이템이 들어있는 유효한 슬롯만 추출합니다.
                    if (slot != null && !slot.IsEmpty)
                    {
                        // StorageData 생성자의 시그니처에 맞게 객체를 생성합니다.
                        // (현재 가지고 계신 StorageData 생성자 구조에 맞춰 변수명을 대입하세요)
                        StorageData data = new StorageData(
                            (int)storageType, // 본인의 타입 (Inventory, Storage, EquipmentStorage 등)
                            saveId,      // 현재 저장할 세이브 슬롯 번호
                            slot.ItemId, // 아이템 ID
                            slot.Amount, // 수량
                            x,           // X 좌표
                            y            // Y 좌표
                        );

                        exportedData.Add(data);
                    }
                }
            }

            return exportedData;
        }

    }
}
