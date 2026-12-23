using HBDinosaur_ER_Project.Core;
using SingletonPattern_Scripts;
using UnityEngine;

namespace HBDinosaur_ER_Project.UI
{
    /// <summary>화면 창 하나를 켜고 끄며 열림 상태를 관리자에게 알린다.</summary>
    public class UIPanel : MonoBehaviour
    {
        [SerializeField] private UIPanelId panelId;
        //[SerializeField] private bool blocksWorldInput = true;

        //public bool BlocksWorldInput => blocksWorldInput;
        public UIPanelId PanelId => panelId;
        public bool IsOpen => gameObject.activeSelf;

        /// <summary>창 객체를 켜서 화면에 보인다.</summary>
        public virtual void Open()
        {
            gameObject.SetActive(true);
        }

        /// <summary>창 객체를 꺼서 화면에서 숨긴다.</summary>
        public virtual void Close()
        {
            gameObject.SetActive(false);
        }

        /// <summary>창이 열려 있으면 닫고 닫혀 있으면 연다.</summary>
        public void Toggle()
        {
            if (IsOpen)
                Close();
            else
                Open();
        }

        private void OnEnable()
        {
            if (Singleton<NewUIManager>.IsQuitting)
                return;

            NewUIManager.Instance?.RegisterOpened(this);
        }

        private void OnDisable()
        {
            if (Singleton<NewUIManager>.IsQuitting)
                return;

            NewUIManager.Instance?.RegisterClosed(this);
        }
        /// <summary>아무 일도 하지 않으며, 창마다 다시 그리기를 덮어쓰는 자리다.</summary>
        public virtual void RefreshAll()
        {
            // 기본 동작이 필요 없다면 비워두거나 기본 로그 작성
        }
    }
}
