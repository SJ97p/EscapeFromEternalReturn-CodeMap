using System.Collections;
using HBDinosaur_ER_Project.Core;
using HBDinosaur_ER_Project.Database;
using HBDinosaur_ER_Project.InventoryRewrite;
using HBDinosaur_ER_Project.Player;
using HBDinosaur_ER_Project.StorageSystem;
using HBDinosaur_ER_Project.UI;
using HBDinosaur_ER_Project.ZoneSystem;
using System.Collections.Generic;
using UnityEngine;

namespace HBDinosaur_ER_Project.SceneSystem
{
    /// <summary>탐험 씬을 시작하며 시간을 흐르게 하고 금지구역을 만들며, 플레이어가 죽으면 소지품을 비워 저장한다.</summary>
    public class InGameSceneController : SceneController
    {
        [SerializeField] private EquipmentHud equipHud;
        [SerializeField] private PlayerInventoryHud inventoryHud;

        [Header("금지구역 관련")]
        [SerializeField] private List<Region> excludeRegions = new() { Region.None, Region.Laboratory };
        [SerializeField] private int restrictedCountPerCycle = 1;
        [SerializeField] private int escapeableRegionsCount = 5;
        private bool isEntered = false;

        private RegionRestrictions regions;

        private bool isQuitting;

        private void OnEnable()
        {
            Application.wantsToQuit += OnWantsToQuit;
            AnimationEventBus.OnDead += HandlePlayerDead;
            TimeManager.Instance.OnStateChanged += regions.RestrictMore;
        }

        private void OnDisable()
        {
            Application.wantsToQuit -= OnWantsToQuit;
            AnimationEventBus.OnDead -= HandlePlayerDead;
            if (TimeManager.Instance != null)
                TimeManager.Instance.OnStateChanged -= regions.RestrictMore;
        }

        // 죽는 순간 바로 저장해야, 로비로 돌아가기 전에 게임을 꺼도 잃은 아이템이 되돌아오지 않는다.
        private void HandlePlayerDead()
        {
            // 이미 탈출해 로비로 넘어가는 중이면 살아서 나간 것이다.
            if (GameSceneManager.Instance != null && GameSceneManager.Instance.IsChangingScene)
                return;

            NewStorageManager.Instance.LoseCarriedItems();
            SaveManager.Instance.SaveCurrentSave();
        }

        private bool OnWantsToQuit()
        {
            if (isQuitting)
                return true;

            StartCoroutine(QuitRoutine());
            return false; // 일단 종료 막기
        }
        private IEnumerator QuitRoutine()
        {
            isQuitting = true;

            // 종료 전에 실행할 함수

            yield return new WaitForSeconds(0.1f); // 필요하면 저장/연출 대기

            Application.Quit();
        }

        // 탐험 한 판의 금지구역과 시간은 이 씬 담당자가 있는 동안만 돈다.
        private void Awake()
        {
            regions = new RegionRestrictions(excludeRegions, restrictedCountPerCycle, escapeableRegionsCount);
            regions.Begin();

            TimeManager.Instance.BeginRun();
        }

        private void OnDestroy()
        {
            regions.End();

            if (TimeManager.Instance != null)
                TimeManager.Instance.EndRun();
        }

        private IEnumerator Start()
        {
            // 실제 게임 흐름(다른 씬에서 진입)이라면 Enter()가 먼저 실행되어 isEntered가 true가 됩니다.
            // 하지만 에디터에서 바로 시작했다면 Enter()가 호출되지 않아 기동되지 않으므로, 
            // 한 프레임만 쉬고 스스로 Enter()를 때려줍니다.
            yield return null;

            NewUIManager.Instance.Close(UIPanelId.HyperloopUI);
            NewUIManager.Instance.Close(UIPanelId.Minimap);

            if (!isEntered)
            {
                Debug.Log("[InGameSceneController] 에디터 직시작 감지 - 스스로 Enter()를 호출합니다.");
                Enter();
            }
        }

        /// <summary>보관 데이터를 기다렸다가 장비창과 인벤토리를 연결하며 한 번만 동작한다.</summary>
        public override void Enter()
        {
            // 중복 실행 방지 (Start에서 호출했든, 외부 매니저가 호출했든 최초 1회만 수행)
            if (isEntered) return;
            isEntered = true;

            base.Enter();

            StartCoroutine(StorageHudBinding.BindWhenReady(equipHud, inventoryHud));
        }

        /// <summary>지금 상태를 저장하고 로비 씬으로 넘어간다.</summary>
        public void LoadLobby()
        {
            SaveManager.Instance.SaveCurrentSave();
            GameSceneManager.Instance.ChangeScene(GameScene.Lobby);
        }

        /// <summary>지금 상태를 저장하고 게임을 끝낸다.</summary>
        public void QuitGame()
        {
            SaveManager.Instance.SaveCurrentSave();
            GameSceneManager.Instance.QuitGame();
        }
    }
}
