using SQLite;

namespace HBDinosaur_ER_Project.Database
{
    /// <summary>아이템 상자 생성 위치 표의 한 줄을 그대로 담는다.</summary>
    public class ItemContainerSpawnDataDB
    {
        [PrimaryKey, AutoIncrement]
        public int id { get; set; }
        public int container_type { get; set; }
        public int region_id { get; set; }
        public float pos_x { get; set; }
        public float pos_y { get; set; }
        public float pos_z { get; set; }
        public float rot_x { get; set; }
        public float rot_y { get; set; }
        public float rot_z { get; set; }
        public float scale_x { get; set; }
        public float scale_y { get; set; }
        public float scale_z { get; set; }

    }
}
