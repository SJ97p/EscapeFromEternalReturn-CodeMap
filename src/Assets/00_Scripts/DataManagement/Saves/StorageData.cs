using UnityEngine;
namespace HBDinosaur_ER_Project.Database
{
    /// <summary>보관 중인 아이템 하나의 저장 칸, 위치, 개수를 담는다.</summary>
    public class StorageData
    {
        public int Id { get; }

        public int SaveId { get; }

        public StorageType StorageType { get; }
        public int ItemId { get; }
        public int Quantity { get; }

        public int X { get; }
        public int Y { get; }

        public StorageData(int type,
            int saveId,
            int item_id, 
            int quantity,
            int x, int y)
        {
            StorageType = (StorageType)type;
            SaveId = saveId;
            ItemId = item_id;
            Quantity = quantity;
            X = x;
            Y = y;
        }
    }
}
