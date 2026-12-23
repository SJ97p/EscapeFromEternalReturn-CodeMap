using System.Collections.Generic;
using System.Linq;
using System.Runtime.CompilerServices;
using SQLite;
using UnityEngine;

namespace HBDinosaur_ER_Project.Database
{
    /// <summary>보관 아이템을 데이터베이스에서 읽고 추가하고 지운다.</summary>
    public class StorageRepository : IRepository<StorageData>
    {
        private readonly DBLoader _dbLoader;
        private readonly string _dbKey = "playerstoragedb"; // 연결할 DB 키값

        // ❌기존: SQLiteConnection을 받던 것을 ⭕변경: DBLoader를 받도록 수정
        public StorageRepository(DBLoader dbLoader)
        {
            _dbLoader = dbLoader;
        }

        /// <summary>모든 슬롯의 보관 아이템을 읽어 주고, 연결이 없으면 빈 목록을 준다.</summary>
        public IEnumerable<StorageData> GetAll()
        {
            var db = _dbLoader.GetConnection(_dbKey);
            if (db == null) return new List<StorageData>();

            var rows = db.Table<StorageItem>().ToList();

            List<StorageData> storage = new();
            foreach (var row in rows)
            {
                storage.Add(MapFromRow(row));
            }

            return storage;
        }

        /// <summary>저장 번호가 아닌 아이템 번호가 같은 첫 항목을 주고, 없으면 null을 준다.</summary>
        public StorageData GetById(int id)
        {
            var db = _dbLoader.GetConnection(_dbKey);
            if (db == null) return null;

            var row = db.Table<StorageItem>().Where(x => x.ItemId == id).FirstOrDefault();
            return row == null ? null : MapFromRow(row);
        }

        /// <summary>데이터베이스 한 줄을 보관 데이터로 바꿔 주며 저장 번호는 빠진다.</summary>
        public StorageData MapFromRow(StorageItem row)
        {
            if (row == null)
                return null;

            return new StorageData(
                row.StorageType,
                row.SaveId,
                row.ItemId,
                row.Quantity,
                row.X,
                row.Y);
        }

        /// <summary>아무 일도 하지 않는 빈 구현이다.</summary>
        public void Update(StorageData data) { }

        /// <summary>아무 일도 하지 않는 빈 구현이다.</summary>
        public void Delete(int data) { }

        /// <summary>해당 저장 슬롯의 보관 아이템을 모두 지운다.</summary>
        public void DeleteAllBySaveId(int saveId)
        {
            var db = _dbLoader.GetConnection(_dbKey);
            if (db == null) return;

            var rows = db.Table<StorageItem>().Where(x => x.SaveId == saveId).ToList();
            foreach (var row in rows)
            {
                db.Delete(row);
            }
        }

        /// <summary>보관 아이템 하나를 데이터베이스에 새 줄로 넣는다.</summary>
        public void Add(StorageData data)
        {
            var db = _dbLoader.GetConnection(_dbKey);
            if (db == null) return;

            var row = new StorageItem
            {
                StorageType = (int)data.StorageType,
                SaveId = data.SaveId,
                ItemId = data.ItemId,
                Quantity = data.Quantity,
                X = data.X,
                Y = data.Y
            };
            db.Insert(row);
        }

        // ★ [추가] 특정 세이브 슬롯(SaveId)의 데이터만 가져오는 메서드
        /// <summary>해당 저장 슬롯의 보관 아이템을 읽어 주고, 연결이 없으면 빈 목록을 준다.</summary>
        public IEnumerable<StorageData> GetBySaveId(int saveId)
        {
            var db = _dbLoader.GetConnection(_dbKey);
            if (db == null) return new List<StorageData>();

            var rows = db.Table<StorageItem>().Where(x => x.SaveId == saveId).ToList();
            List<StorageData> storage = new();
            foreach (var row in rows)
            {
                storage.Add(MapFromRow(row));
            }
            return storage;
        }
    }
}
