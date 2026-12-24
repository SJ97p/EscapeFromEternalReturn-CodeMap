using System.Collections;
using System.Collections.Generic;
using HBDinosaur_ER_Project.Core;
using HBDinosaur_ER_Project.Database;
using HBDinosaur_ER_Project.InventoryRewrite;
using SingletonPattern_Scripts;
using UnityEngine;
using System.Linq;

namespace HBDinosaur_ER_Project.StorageSystem
{
    /// <summary>인벤토리, 장비, 창고를 만들어 가지고 저장 자료에서 읽어 채운다.</summary>
    public class NewStorageManager : Singleton<NewStorageManager>
    {
        private Storage playerInventory;
        private Storage equipmentStorage;
        private Storage storage;

        private bool storagesCreated;
        private bool storageLoaded;

        public Storage PlayerInventory => playerInventory;
        public Storage EquipmentStorage => equipmentStorage;
        public Storage Storage => storage;

        public bool IsStorageLoaded => storageLoaded;

        /// <summary>보관함을 저장 자료에서 실제로 읽어 채웠는지 알려 준다. 읽지 못했으면 저장으로 파일을 덮지 않게 하는 데 쓴다.</summary>
        public bool IsLoadedFromSave { get; private set; }

        protected override void Awake()
        {
            base.Awake();

            // 씬마다 놓여 곧 파괴될 중복 객체는 보관함을 만들지 않는다.
            if (IsDuplicate)
                return;

            CreateStoragesIfNeeded();
        }

        private IEnumerator Start()
        {
            if (IsDuplicate)
                yield break;

            yield return LoadStorageFromDBWhenReady();
        }

        private void CreateStoragesIfNeeded()
        {
            if (storagesCreated)
                return;

            storage = new Storage(7, 10);
            playerInventory = new Storage(5, 2);
            equipmentStorage = new Storage(EquipmentSlotRule.SlotCount, 1);

            storagesCreated = true;
        }

        private IEnumerator LoadStorageFromDBWhenReady()
        {
            if (storageLoaded)
                yield break;

            while (GameDataStore.Instance == null)
                yield return null;

            // 최초 로드 시 DB에서 읽어온 데이터를 각 가방에 분배
            List<StorageData> rows = SaveManager.Instance.LoadSave(0);

            if (rows != null)
            {
                RefreshAllFromDB_Direct(rows);
                IsLoadedFromSave = true;
            }

            // 읽지 못했어도 빈 보관함으로 화면은 뜨게 한다. 저장은 IsLoadedFromSave가 막는다.
            storageLoaded = true;
        }

        /// <summary>
        /// 각 가방(Storage)들로부터 현재 배치된 최신 아이템 정보를 추출하여 하나의 리스트로 취합합니다.
        /// </summary>
        public List<StorageData> PrepareCurrentStorageData(int currentSaveId)
        {
            List<StorageData> collectedData = new List<StorageData>();

            // 1. 플레이어 인벤토리 데이터 추출 및 추가
            var inventoryData = playerInventory.ExportToStorageData(StorageType.Inventory, currentSaveId);
            collectedData.AddRange(inventoryData);

            // 2. 일반 창고 데이터 추출 및 추가
            var storageData = storage.ExportToStorageData(StorageType.Storage, currentSaveId);
            collectedData.AddRange(storageData);

            // 3. 장착 장비 창고 데이터 추출 및 추가
            var equipmentData = equipmentStorage.ExportToStorageData(StorageType.EquipmentStorage, currentSaveId);
            collectedData.AddRange(equipmentData);

            Debug.Log($"[NewStorageManager] 인게임 배치 데이터 취합 완료. 총 {collectedData.Count}개 아이템.");
            return collectedData;
        }

        /// <summary>
        /// 전달받은 원본 데이터를 기준으로 인게임 가방(UI 및 드래그 상태)을 실시간 리로드합니다.
        /// </summary>
        public void RefreshAllFromDB_Direct(List<StorageData> sourceData)
        {
            if (sourceData == null) return;

            // 각각의 가방 타입에 맞게 필터링하여 분배 데이터 주입
            playerInventory.LoadFromDB(sourceData.Where(x => x.StorageType == StorageType.Inventory).ToList());
            storage.LoadFromDB(sourceData.Where(x => x.StorageType == StorageType.Storage).ToList());
            equipmentStorage.LoadFromDB(sourceData.Where(x => x.StorageType == StorageType.EquipmentStorage).ToList());

            Debug.Log("[NewStorageManager] 모든 인게임 저장소 가방이 최신 메모리 데이터로 동기화(리로드)되었습니다.");
        }

        /// <summary>몸에 지닌 인벤토리와 장비를 모두 비운다. 창고는 그대로 둔다.</summary>
        public void LoseCarriedItems()
        {
            playerInventory.ClearAll();
            equipmentStorage.ClearAll();
        }
    }
}
