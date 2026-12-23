using System.Collections.Generic;
using System.Linq;
using System.Runtime.CompilerServices;
using SQLite;
using UnityEngine;

namespace HBDinosaur_ER_Project.Database
{
    /// <summary>몬스터 생성 위치를 데이터베이스에서 읽어 준다.</summary>
    public class MonsterSpawnPointRepository : IReadOnlyRepository<MonsterSpawnPointData>
    {
        private readonly SQLiteConnection db;

        public MonsterSpawnPointRepository(SQLiteConnection db)
        {
            this.db = db;
        }

        /// <summary>표에 있는 모든 몬스터 생성 위치를 준다.</summary>
        public IEnumerable<MonsterSpawnPointData> GetAll()
        {
            var rows = db.Table<MonsterSpawnDataDB>().ToList();

            List<MonsterSpawnPointData> items = new();
            foreach (var row in rows)
            {
                items.Add(MapFromRow(row));
            }

            return items;
        }

        /// <summary>번호가 같은 몬스터 생성 위치를 주고, 없으면 null을 준다.</summary>
        public MonsterSpawnPointData GetById(int id)
        {
            var row = db.Table<MonsterSpawnDataDB>().Where(x => x.id == id).FirstOrDefault();
            return row == null ? null : MapFromRow(row);
        }

        /// <summary>데이터베이스 한 줄을 몬스터 생성 위치로 바꿔 주고, 빈 줄이면 null을 준다.</summary>
        public MonsterSpawnPointData MapFromRow(MonsterSpawnDataDB row)
        {
            if (row == null)
                return null;

            return new MonsterSpawnPointData(
                row.id, 
                row.monster_type,
                row.region_id,
                row.pos_x, row.pos_y, row.pos_z, 
                row.rot_x, row.rot_y, row.rot_z, 
                row.scale_x, row.scale_y, row.scale_z);
        }
    }
}
