using System.IO;
using SQLite;
using UnityEngine;
using System.Collections.Generic;
using System;

namespace HBDinosaur_ER_Project.Database
{
    /// <summary>StreamingAssets의 데이터베이스 파일에 연결하고 연결을 내준다.</summary>
    public class DBLoader : MonoBehaviour
    {
        public Dictionary<string, SQLiteConnection> dbConnections = new();
        private string[] _cachedDbFiles; // 경로 재탐색 방지를 위한 캐싱

        private string[] GetDatabaseFiles()
        {
            if (_cachedDbFiles != null && _cachedDbFiles.Length > 0)
                return _cachedDbFiles;

            string dbFolderPath = Path.Combine(Application.streamingAssetsPath, "DB");

            if (!Directory.Exists(dbFolderPath))
            {
                Debug.LogWarning("DB 폴더가 없습니다: " + dbFolderPath);
                return Array.Empty<string>();
            }

            _cachedDbFiles = Directory.GetFiles(dbFolderPath, "*.db", SearchOption.TopDirectoryOnly);

            foreach (string file in _cachedDbFiles)
            {
                Debug.Log("DB 파일 발견: " + file);
            }
            return _cachedDbFiles;
        }

        /// <summary>데이터베이스 폴더의 모든 파일에 연결하며, 이미 연결한 파일은 건너뛴다.</summary>
        public void ConnectSQLite()
        {
            string[] dbFiles = GetDatabaseFiles();
            foreach (string file in dbFiles)
            {
                string key = Path.GetFileNameWithoutExtension(file).ToLowerInvariant();
                if (dbConnections.ContainsKey(key))
                    continue;

                dbConnections[key] = new SQLiteConnection(file);
                Debug.Log($"DB 연결 완료: {key}");
            }
        }

        /// <summary>이름에 맞는 연결을 주고, 연결한 적이 없거나 이 객체가 파괴돼 닫혔으면 null을 준다.</summary>
        public SQLiteConnection GetConnection(string key)
        {
            key = key.ToLowerInvariant();

            if (dbConnections.TryGetValue(key, out var connection))
                return connection;

            Debug.LogWarning($"[DBLoader] 해당 키의 DB 연결이 없습니다: {key}");
            return null;
        }

        // 연결은 이 객체가 열고 이 객체가 닫는다.
        private void OnDestroy()
        {
            foreach (var connection in dbConnections.Values)
            {
                connection?.Close();
            }

            dbConnections.Clear();
        }
    }
}
