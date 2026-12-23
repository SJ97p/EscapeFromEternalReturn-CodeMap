using HBDinosaur_ER_Project.StorageSystem;
using HBDinosaur_ER_Project.UI.DragDrop;
using SingletonPattern_Scripts;
using UnityEngine;

namespace HBDinosaur_ER_Project.UI
{
    /// <summary>아이템을 끄는 동안의 출발 보관함과 내용, 아이콘을 관리한다.</summary>
    public class UIDragDropManager : MonoBehaviour
    {
        [SerializeField] private DragFollowIcon dragFollowIcon;

        public bool IsDragging { get; private set; }
        public UIDragPayload CurrentPayload { get; private set; }
        public IItemContainer SourceContainer { get; private set; }

        /// <summary>출발 보관함과 옮길 내용을 기억하고 따라다니는 아이콘을 띄운다.</summary>
        public void BeginDrag(IItemContainer sourceContainer, UIDragPayload payload, Sprite icon, Vector2 screenPosition)
        {
            IsDragging = true;
            SourceContainer = sourceContainer;
            CurrentPayload = payload;

            if (dragFollowIcon != null && icon != null)
                dragFollowIcon.Show(icon, screenPosition);
        }

        /// <summary>끄는 중이면 아이콘을 새 화면 위치로 옮긴다.</summary>
        public void UpdateDrag(Vector2 screenPosition)
        {
            if (!IsDragging) return;
            if (dragFollowIcon != null)
                dragFollowIcon.Move(screenPosition);
        }

        /// <summary>끌기 정보를 지우고 따라다니는 아이콘을 숨긴다.</summary>
        public void EndDrag()
        {
            IsDragging = false;
            SourceContainer = null;
            CurrentPayload = default;

            if (dragFollowIcon != null)
                dragFollowIcon.Hide();
        }
    }
}
