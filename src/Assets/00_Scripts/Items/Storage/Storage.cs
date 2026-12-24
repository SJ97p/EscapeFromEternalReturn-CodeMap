using System;
using System.Collections.Generic;
using HBDinosaur_ER_Project.Database;
using HBDinosaur_ER_Project.ItemData;
using UnityEngine;

namespace HBDinosaur_ER_Project.StorageSystem
{
    /// <summary>격자 칸에 아이템과 수량을 담고 더하기, 빼기, 저장 변환을 하며 내용이 바뀌면 알린다.</summary>
    public class Storage
    {
        public int Width { get; private set; }
        public int Height { get; private set; }
        private StorageSlot[,] slots;

        /// <summary>칸의 내용이 바뀐 뒤에 알린다. 보관함을 보여 주는 화면이 받아 다시 그린다.</summary>
        public event Action Changed;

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
                    slots[x, y] = new StorageSlot(x, y);
                }
            }
        }

        /// <summary>칸을 모두 비운 뒤 저장 자료의 아이템을 제자리에 채운다.</summary>
        public void LoadFromDB(List<StorageData> rows)
        {
            foreach (StorageSlot slot in slots)
                slot.Clear();

            foreach (var row in rows)
            {
                if (!IsValidPosition(row.X, row.Y))
                    continue;

                slots[row.X, row.Y].SetItem(row.ItemId, row.Quantity);
            }

            Changed?.Invoke();
        }
        /// <summary>위치가 격자 범위 안인지 알려 준다.</summary>
        public bool IsValidPosition(int x, int y)
        {
            return x >= 0 && x < Width && y >= 0 && y < Height;
        }

        /// <summary>해당 칸을 주고 범위 밖이면 빈값을 준다. 내용은 읽기만 하고, 바꿀 때는 보관함의 메서드를 쓴다.</summary>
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
            Changed?.Invoke();
        }
        /// <summary>범위 안에 있는 칸의 아이템을 비운다.</summary>
        public void ClearSlot(int x, int y)
        {
            if (!IsValidPosition(x, y))
                return;

            slots[x, y].Clear();
            Changed?.Invoke();
        }
        /// <summary>모든 칸을 비운다.</summary>
        public void ClearAll()
        {
            foreach (StorageSlot slot in slots)
                slot.Clear();

            Changed?.Invoke();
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

            Changed?.Invoke();
        }

        /// <summary>모든 칸에 있는 해당 아이템 수를 합해 준다.</summary>
        public int GetItemCount(int itemId)
        {
            int count = 0;

            foreach (StorageSlot slot in slots)
            {
                if (slot.ItemId == itemId)
                    count += slot.Amount;
            }

            return count;
        }
        /// <summary>요청 수량까지 있는 만큼 빼고 실제로 뺀 수를 준다.</summary>
        public int RemoveItemUpTo(int itemId, int amount)
        {
            if (itemId < 0 || amount <= 0)
                return 0;

            int remaining = amount;
            int removed = 0;

            for (int y = 0; y < Height && remaining > 0; y++)
            {
                for (int x = 0; x < Width && remaining > 0; x++)
                {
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

            if (removed > 0)
                Changed?.Invoke();

            return removed;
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
            (int itemId, int amount)[] contents = CaptureInScanOrder();

            while (remaining > 0)
            {
                int index = ReceivingSlotPicker.Pick(contents, itemId, maxStack);
                if (index < 0)
                    break;

                int heldAmount = contents[index].itemId == itemId ? contents[index].amount : 0;
                int addAmount = Mathf.Min(maxStack - heldAmount, remaining);

                contents[index] = (itemId, heldAmount + addAmount);
                slots[index % Width, index / Width].SetItem(itemId, heldAmount + addAmount);
                remaining -= addAmount;
            }

            if (remaining < amount)
                Changed?.Invoke();

            return remaining <= 0;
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

        // 받을 칸을 고르는 순서(윗줄부터, 줄 안에서는 왼쪽부터)대로 칸의 내용을 늘어놓는다.
        private (int itemId, int amount)[] CaptureInScanOrder()
        {
            var contents = new (int itemId, int amount)[Width * Height];

            for (int y = 0; y < Height; y++)
            {
                for (int x = 0; x < Width; x++)
                    contents[y * Width + x] = (slots[x, y].ItemId, slots[x, y].Amount);
            }

            return contents;
        }
    }
}
