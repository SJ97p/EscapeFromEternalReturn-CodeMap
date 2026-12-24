using System.Collections.Generic;
using System.Linq;
using HBDinosaur_ER_Project.Database;
using HBDinosaur_ER_Project.StorageSystem;
using SingletonPattern_Scripts;
using UnityEngine;

namespace HBDinosaur_ER_Project.Core
{
    /// <summary>저장 칸의 보관함 자료를 SQLite에서 읽어 주고, 지금 보관함 내용을 SQLite에 저장한다.</summary>
    public class SaveManager : Singleton<SaveManager>
    {
        private GameRepositories _repos;
        private int _currentSlotId = 0;

        /// <summary>저장에 사용할 저장소 묶음을 받아 둔다. 처음 받은 것만 쓰고 뒤에 온 것은 받지 않는다.</summary>
        public void Initialize(GameRepositories repos)
        {
            // 씬마다 새로 생겼다가 곧 파괴되는 중복 객체의 연결로 갈아 끼우지 않는다.
            if (_repos != null)
                return;

            _repos = repos;
        }

        /// <summary>해당 저장 칸을 현재 칸으로 정하고 그 칸의 보관 자료를 읽어 준다. 저장소가 없어 읽지 못하면 null을 준다.</summary>
        public List<StorageData> LoadSave(int slotId)
        {
            if (_repos == null)
            {
                Debug.LogError("[SaveManager] 레포지토리가 초기화되지 않았습니다.");
                return null;
            }

            _currentSlotId = slotId;

            // SQLite DB에서 해당 SaveId를 가진 데이터만 조회해서 리스트로 보관
            List<StorageData> rows = _repos.Storages.GetBySaveId(slotId).ToList();

            Debug.Log($"[SaveManager] {slotId}번 슬롯 창고 데이터 로드 완료. 아이템 개수: {rows.Count}");
            return rows;
        }

        /// <summary>지금 보관함 내용으로 현재 저장 칸을 한 번에 바꿔 넣고 성공 여부를 준다. 보관함을 저장 자료에서 읽기 전에는 저장하지 않는다.</summary>
        public bool SaveCurrentSave()
        {
            if (_repos == null)
                return false;

            NewStorageManager storageManager = NewStorageManager.Instance;

            // 읽기 전의 빈 보관함으로 저장 파일을 덮지 않는다.
            if (storageManager == null || !storageManager.IsLoadedFromSave)
            {
                Debug.LogWarning("[SaveManager] 보관함을 저장 자료에서 읽기 전이라 저장하지 않았습니다.");
                return false;
            }

            List<StorageData> rows = storageManager.PrepareCurrentStorageData(_currentSlotId);

            if (!_repos.Storages.ReplaceAllBySaveId(_currentSlotId, rows))
            {
                Debug.LogWarning($"[SaveManager] {_currentSlotId}번 슬롯 DB 저장에 실패했습니다.");
                return false;
            }

            Debug.Log($"[SaveManager] {_currentSlotId}번 슬롯 DB 최종 저장 완료.");
            return true;
        }
    }
}
