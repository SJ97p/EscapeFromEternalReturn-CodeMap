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
    /// <summary>탐험 씬을 시작하며 금지구역을 만들고, 플레이어가 죽으면 소지품을 비워 저장한다.</summary>
    public class InGameSceneController : SceneController
    {
        public override GameScene SceneType { get => GameScene.InGame; }

        [SerializeField] private EquipmentHud equipHud;
        [SerializeField] private PlayerInventoryHud inventoryHud;

        [Header("금지구역 관련")]
        [SerializeField] private List<Region> excludeRegions = new() { Region.None, Region.Laboratory };
        [SerializeField] private int restrictedCountPerCycle = 1;
        [SerializeField] private int escapeableRegionsCount = 5;
        private bool isUIInitialized = false;
        private bool isEntered = false;

        private RegionRestrictions regions;

        private bool isQuitting;

        private void OnEnable()
        {
            Application.wantsToQuit += OnWantsToQuit;
            AnimationEventBus.OnDead += HandlePlayerDead;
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

            inventoryHud.RefreshAll();
            equipHud.RefreshAll();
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

        private void Awake()
        {
            regions = new RegionRestrictions(excludeRegions, restrictedCountPerCycle, escapeableRegionsCount);
            regions.Begin();
        }

        private void OnDestroy()
        {
            regions.End();
        }

        private IEnumerator Start()
        {
            // 실제 게임 흐름(다른 씬에서 진입)이라면 Enter()가 먼저 실행되어 isEntered가 true가 됩니다.
            // 하지만 에디터에서 바로 시작했다면 Enter()가 호출되지 않아 기동되지 않으므로, 
            // 한 프레임만 쉬고 스스로 Enter()를 때려줍니다.
            yield return null;

            // 씬이 열릴 때 나오는 첫 알림은 단계가 바뀐 것이 아니므로, 그 뒤부터 받는다.
            TimeManager.Instance.OnStateChanged += regions.RestrictMore;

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

            // 씬에 들어왔을 때, 기존에 켜져 있던 플래그를 초기화 (씬 재진입 대비)
            isUIInitialized = false;

            // 데이터가 준비될 때까지 기다렸다가 UI를 켜는 코루틴을 StartCoroutine으로 실행
            StartCoroutine(WaitAndInitUI());
        }
        private IEnumerator WaitAndInitUI()
        {
            // 1. 스토리지 데이터가 준비될 때까지 안전하게 대기
            yield return WaitUntilStorageReady();

            // 2. 준비 완료 후 초기화 실행
            InitUI();
        }

        private IEnumerator WaitUntilStorageReady()
        {
            while (NewStorageManager.Instance == null ||
                   !NewStorageManager.Instance.IsStorageLoaded)
            {
                yield return null;
            }
        }

        private void InitUI()
        {
            if (isUIInitialized)
                return;

            equipHud.Init(NewStorageManager.Instance.EquipmentStorage);
            inventoryHud.Init(NewStorageManager.Instance.PlayerInventory);

            isUIInitialized = true;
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
