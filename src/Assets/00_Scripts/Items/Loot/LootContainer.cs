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

        private bool hasStarted;

        private void Start()
        {
            hasStarted = true;

            // 씬에 바로 놓았거나 풀에서 처음 꺼낸 상자는 채워 주는 곳이 없어 스스로 채운다.
            if (lootStorage == null)
                Refill();
        }

        private void OnEnable()
        {
            // 풀에 돌아갔다 다시 나온 상자는 내용물이 비어 있어, 켜질 때 스스로 새로 채운다. 처음 켜질 때는 Start가 채운다.
            if (hasStarted && lootStorage == null)
                Refill();
        }

        private void OnDisable()
        {
            // 꺼지면 거리 확인도 함께 멈추므로, 이 상자를 보여 주던 창은 여기서 닫는다.
            checkPlayerDistance = null;

            if (lootStorage == null)
                return;

            if (NewUIManager.Instance != null)
            {
                TargetInventoryHud window = NewUIManager.Instance.Get<TargetInventoryHud>(UIPanelId.TargetInventory);
                if (window != null && window.TargetStorage == lootStorage)
                    window.Close();
            }

            // 스스로 꺼졌으면 풀에 돌아간 것이므로 내용물을 버린다. 구역과 함께 꺼진 상자는 내용물을 지킨다.
            if (!gameObject.activeSelf)
                lootStorage = null;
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

            foreach (var drop in items)
            {
                if (drop.ItemId < 0 || drop.Amount <= 0)
                    continue;

                int x = index % lootStorage.Width;
                int y = index / lootStorage.Width;

                if (!lootStorage.IsValidPosition(x, y))
                    break;

                lootStorage.SetItem(x, y, drop.ItemId, drop.Amount);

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
                    // 그 사이 다른 상자를 열었으면 그 상자의 창은 닫지 않는다.
                    TargetInventoryHud window = NewUIManager.Instance.Get<TargetInventoryHud>(UIPanelId.TargetInventory);
                    if (window != null && window.TargetStorage == lootStorage)
                        window.Close();

                    checkPlayerDistance = null;
                    yield break;
                }
                yield return null;
            }
        }
    }
}
