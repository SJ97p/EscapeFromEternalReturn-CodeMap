using SQLite;

namespace HBDinosaur_ER_Project.Database
{
    /// <summary>보관 데이터베이스 표의 한 줄을 그대로 담는다.</summary>
    public class StorageItem
    {
        [PrimaryKey, AutoIncrement]
        public int Id { get; set; }

        public int SaveId { get; set; }

        public int StorageType { get; set; }
        public int ItemId { get; set; }
        public int Quantity { get; set; }

        public int X { get; set; }

        public int Y { get; set; }

    }
}
