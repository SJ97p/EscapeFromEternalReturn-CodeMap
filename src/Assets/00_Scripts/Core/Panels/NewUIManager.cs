using System.Collections.Generic;
using HBDinosaur_ER_Project.StorageSystem;
using HBDinosaur_ER_Project.UI;
using SingletonPattern_Scripts;
using UnityEngine;
using UnityEngine.SceneManagement;

namespace HBDinosaur_ER_Project.Core
{
    /// <summary>씬의 화면 창을 모아 번호로 열고 닫고, 열린 창을 기억한다.</summary>
    public class NewUIManager : Singleton<NewUIManager>
    {
        private Dictionary<UIPanelId, UIPanel> panelMap = new();
        private readonly HashSet<UIPanel> openedPanels = new();

        protected override void Awake()
        {
            base.Awake();
            if (IsDuplicate) return;

            SceneManager.sceneLoaded += OnSceneLoaded;
        }

        private void Start()
        {
            if (IsDuplicate) return;

            RebuildPanelMap();
        }

        private void OnDestroy()
        {
            SceneManager.sceneLoaded -= OnSceneLoaded;
        }

        private void OnSceneLoaded(Scene scene, LoadSceneMode mode)
        {
            RebuildPanelMap();
        }

        private void RebuildPanelMap()
        {
            panelMap.Clear();

            UIPanel[] panels = Resources.FindObjectsOfTypeAll<UIPanel>();

            foreach (UIPanel panel in panels)
            {
                if (panel == null)
                    continue;

                if (!panel.gameObject.scene.IsValid())
                    continue;

                UIPanelId id = panel.PanelId;

                if (panelMap.ContainsKey(id))
                {
                    Debug.LogWarning($"[UIManager] Duplicate UIPanelId detected : {id}");
                    continue;
                }

                panelMap.Add(id, panel);

                Debug.Log($"[UIManager] Registered Panel : {id}");
            }
        }

        /// <summary>번호에 해당하는 창을 열고, 없으면 아무것도 하지 않는다.</summary>
        public void Open(UIPanelId id)
        {
            if (panelMap.TryGetValue(id, out UIPanel panel))
            {
                panel.Open();
            }
        }

        /// <summary>번호에 해당하는 창을 닫고, 없으면 아무것도 하지 않는다.</summary>
        public void Close(UIPanelId id)
        {
            if (panelMap.TryGetValue(id, out UIPanel panel))
            {
                panel.Close();
            }
        }

        /// <summary>번호에 해당하는 창이 열려 있으면 닫고 닫혀 있으면 연다.</summary>
        public void Toggle(UIPanelId id)
        {
            if (panelMap.TryGetValue(id, out UIPanel panel))
            {
                panel.Toggle();
            }
        }

        /// <summary>번호에 해당하는 창을 원하는 형식으로 주고, 없으면 null을 준다.</summary>
        public T Get<T>(UIPanelId id) where T : UIPanel
        {
            if (panelMap.TryGetValue(id, out UIPanel panel))
            {
                return panel as T;
            }

            return null;
        }

        /// <summary>번호에 해당하는 창이 열려 있는지 알려 준다.</summary>
        public bool IsOpened(UIPanelId id)
        {
            if (panelMap.TryGetValue(id, out UIPanel panel))
            {
                return panel.IsOpen;
            }

            return false;
        }

        /// <summary>창을 열린 목록에 넣어 게임 화면 조작이 막히게 한다.</summary>
        public void RegisterOpened(UIPanel panel)
        {
            if (panel != null)
                openedPanels.Add(panel);
        }

        /// <summary>창을 열린 목록에서 빼고, 남은 창이 없으면 조작이 풀리게 한다.</summary>
        public void RegisterClosed(UIPanel panel)
        {
            if (panel != null)
                openedPanels.Remove(panel);
        }
        /// <summary>창을 먼저 연 뒤 받을 수 있는 창이면 데이터를 넘긴다.</summary>
        public void Open<TData>(UIPanelId id, TData data)
        {
            if (panelMap.TryGetValue(id, out UIPanel panel))
            {
                // 1. 패널을 먼저 엽니다 (GameObject가 Active 상태가 됨)
                panel.Open();

                // 2. 그 다음 데이터를 주입합니다 (이제 코루틴이 정상 작동함)
                if (panel is IDataInjectable<TData> injectable)
                {
                    injectable.InjectData(data);
                }
            }
        }
        public bool IsWorldInputBlocked => openedPanels.Count > 0;
    }
}
