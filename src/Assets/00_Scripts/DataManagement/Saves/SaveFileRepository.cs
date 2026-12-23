using System.Collections.Generic;
using System.Linq;
using System.Runtime.CompilerServices;
using SQLite;
using UnityEngine;

namespace HBDinosaur_ER_Project.Database
{
    /// <summary>저장 파일 데이터베이스 연결을 들고만 있고 아직 기능은 없다.</summary>
    public class SaveFileRepository
    {
        private readonly SQLiteConnection db;
        public SaveFileRepository(SQLiteConnection db)
        {
            this.db = db;
        }
    }
}
