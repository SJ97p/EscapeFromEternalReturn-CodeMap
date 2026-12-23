using System.Collections;
using System.Collections.Generic;
using HBDinosaur_ER_Project.Player;
using HBDinosaur_ER_Project.StorageSystem;
using HBDinosaur_ER_Project.UI;
using UnityEngine;
using HBDinosaur_ER_Project.Database;
using HBDinosaur_ER_Project.Common;
using HBDinosaur_ER_Project.Core;
using HBDinosaur_ER_Project.InventoryView;

namespace HBDinosaur_ER_Project.ItemLogic
{
    /// <summary>전리품 상자의 내용물을 채우고 플레이어가 열게 한다.</summary>
    public class LootContainer : MonoBehaviour
    {
        [SerializeField] private float rootDist = 2f;
        [SerializeField] private ContainerType _containerType;

        private GameObject player;
        private Storage lootStorage;
        private Coroutine checkPlayerDistance;
        private LootRuntime _lootRuntime;

        private void Start()
        {
            // 씬에 바로 놓은 상자는 채워 주는 곳이 없어 스스로 채운다.
            if (lootStorage == null)
                Refill();
        }

        private void OnDisable()
        {
            // 꺼지면 거리 확인도 함께 멈추므로, 이 상자를 보여 주던 창은 여기서 닫는다.
            checkPlayerDistance = null;

            if (lootStorage == null || NewUIManager.Instance == null)
                return;

            TargetInventoryHud window = NewUIManager.Instance.Get<TargetInventoryHud>(UIPanelId.TargetInventory);
            if (window != null && window.TargetStorage == lootStorage)
                window.Close();
        }

        /// <summary>상자를 생성 지점에 놓고 그 종류의 전리품으로 채운다.</summary>
        public void Initialize(ItemContainerSpawnPointData spawnpoint)
        {
            _containerType = spawnpoint.ContainerType;
            SetTransform(spawnpoint);
            Refill();
        }

        /// <summary>앞의 내용물을 버리고 전리품을 새로 뽑아 채운다.</summary>
        public void Refill()
        {
            player = GameObject.FindGameObjectWithTag("Player");
            lootStorage = new Storage(4, 3);
            FillStorageFromLootRuntime();
        }

        private void FillStorageFromLootRuntime()
        {
            _lootRuntime = GetComponent<LootRuntime>();
            if (_lootRuntime == null)
            {
                Debug.LogWarning("LootRuntime 없음");
                return;
            }

            var items = _lootRuntime.GetLootEntries(_containerType);
            if (items == null)
            {
                Debug.LogWarning("LootEntries 없음");
                return;
            }

            int index = 0;

            foreach (var entry in items)
            {
                if (entry.itemId < 0 || entry.amount <= 0)
                    continue;

                int x = index % lootStorage.Width;
                int y = index / lootStorage.Width;

                if (!lootStorage.IsValidPosition(x, y))
                    break;

                var slot = lootStorage.GetSlot(x, y);
                if (slot == null)
                    continue;

                slot.ItemId = entry.itemId;
                slot.Amount = entry.amount;

                index++;
            }
        }

        private void SetTransform(ItemContainerSpawnPointData spawnpoint)
        {
            gameObject.transform.SetPositionAndRotation(spawnpoint.Position, spawnpoint.Rotation);
            gameObject.transform.localScale = spawnpoint.Scale;
        }

        /// <summary>상자 창과 소리를 열고 플레이어가 멀어지면 창을 닫는다.</summary>
        public void Interact()
        {
            float dist = Vector3.Distance(gameObject.transform.position, player.transform.position);

            if (dist > 200f) return;

            if (lootStorage == null)
            {
                Debug.LogWarning("lootStorage가 null입니다.");
                return;
            }
            SFXManager.Instance.PlaySFX3D(Sound.SFXType.Box_Open, transform.position);
            NewUIManager.Instance.Open<Storage>(UIPanelId.TargetInventory, lootStorage);

            if (checkPlayerDistance == null)
                checkPlayerDistance = StartCoroutine(CheckPlayerDistance());

        }

        private IEnumerator CheckPlayerDistance() // 멀어지면 타겟 인벤토리 닫힘
        {
            float dist;
            while (true)
            {
                dist = Vector3.Distance(gameObject.transform.position, player.transform.position);
                if (dist > rootDist)
                {
                    NewUIManager.Instance.Close(UIPanelId.TargetInventory);
                    checkPlayerDistance = null;
                    yield break;
                }
                yield return null;
            }
        }
    }
}
