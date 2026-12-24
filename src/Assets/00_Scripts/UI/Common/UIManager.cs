using System.Collections.Generic;
using HBDinosaur_ER_Project.InventoryView;
using HBDinosaur_ER_Project.StorageSystem;
using SingletonPattern_Scripts;
using UnityEngine;
using UnityEngine.SceneManagement;

namespace HBDinosaur_ER_Project.UI
{
    /// <summary>씬 설정대로 창을 켜고 끄고 대상 보관함 창을 여닫는 이전 관리자다.</summary>
    public class UIManager : Singleton<UIManager>
    {
        [SerializeField] private List<UIPanel> panels = new();

        private Dictionary<UIPanelId, UIPanel> panelMap;
        private readonly HashSet<UIPanel> openedPanels = new();

        public bool IsWorldInputBlocked => openedPanels.Count > 0;


        //리팩토링 대상
        [SerializeField] private List<UISceneProfile> sceneProfiles = new();

        [Header("Target Inventory")]
        [SerializeField] private UIPanel targetInventoryPanel;
        [SerializeField] private TargetInventoryHud targetInventoryHud;

        public Storage TargetInventory { get; private set; }

        protected override void Awake()
        {
            base.Awake();
            if (IsDuplicate) return;

            BuildPanelMap();
            SceneManager.sceneLoaded += OnSceneLoaded;
        }
        private void OnDestroy()
        {
            SceneManager.sceneLoaded -= OnSceneLoaded;
        }

        private void OnSceneLoaded(Scene scene, LoadSceneMode mode)
        {
            ApplyProfile(scene.name);
        }

        private void BuildPanelMap()
        {
            panelMap = new Dictionary<UIPanelId, UIPanel>();

            for (int i = 0; i < panels.Count; i++)
            {
                UIPanel panel = panels[i];
                if (panel == null)
                    continue;

                panelMap[panel.PanelId] = panel;
            }
        }
        private void ApplyProfile(string sceneName)
        {
            UISceneProfile profile = FindProfile(sceneName);

            if (profile == null)
            {
                Debug.LogWarning($"[UIManager] No UI profile for scene: {sceneName}");
                return;
            }

            foreach (UIPanelState state in profile.PanelStates)
            {
                if (!panelMap.TryGetValue(state.PanelId, out UIPanel panel) || panel == null)
                    continue;

                if (state.Active)
                    panel.Open();
                else
                    panel.Close();
            }
        }
        private UISceneProfile FindProfile(string sceneName)
        {
            for (int i = 0; i < sceneProfiles.Count; i++)
            {
                if (sceneProfiles[i] != null && sceneProfiles[i].SceneName == sceneName)
                    return sceneProfiles[i];
            }

            return null;
        }

        /// <summary>창을 열린 목록에 넣어 조작 차단 여부에 반영한다.</summary>
        public void RegisterOpened(UIPanel panel)
        {
            if (panel != null)
                openedPanels.Add(panel);
        }

        /// <summary>창을 열린 목록에서 뺀다.</summary>
        public void RegisterClosed(UIPanel panel)
        {
            if (panel != null)
                openedPanels.Remove(panel);
        }

        /// <summary>대상 보관함을 기억하고 그 내용을 보여 주는 창을 연다.</summary>
        public void OpenStorage(Storage storage)
        {
            if (storage == null)
                return;

            TargetInventory = storage;

            if (targetInventoryPanel != null)
                targetInventoryPanel.Open();

            if (targetInventoryHud != null)
                targetInventoryHud.Bind(storage);
        }

        /// <summary>대상 보관함 연결을 풀고 창을 닫는다.</summary>
        public void CloseTargetInventory()
        {
            TargetInventory = null;

            if (targetInventoryHud != null)
                targetInventoryHud.Unbind();

            if (targetInventoryPanel != null)
                targetInventoryPanel.Close();
        }
    }
}
