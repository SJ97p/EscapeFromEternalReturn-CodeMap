using HBDinosaur_ER_Project.StorageSystem;

namespace HBDinosaur_ER_Project.UI.DragDrop
{
    /// <summary>인벤토리, 창고, 상자, 장비창이 함께 따르는 보관함 약속이다.</summary>
    public interface IItemContainer
    {
        ItemContainerType ContainerType { get; }

        int Width { get; }  // 추가
        int Height { get; } // 추가

        /// <summary>해당 위치가 이 보관함에서 쓸 수 있는 칸인지 알려 준다.</summary>
        bool IsValidSlot(int x, int y);
        /// <summary>해당 칸이 비었는지 알려 준다.</summary>
        bool IsEmpty(int x, int y);

        /// <summary>해당 칸의 아이템 번호를 준다.</summary>
        int GetItemId(int x, int y);
        /// <summary>해당 칸의 아이템 수량을 준다.</summary>
        int GetAmount(int x, int y);

        /// <summary>칸에 아이템과 수량을 넣고 성공 여부를 알려 준다.</summary>
        bool SetSlot(int x, int y, int itemId, int amount);
        /// <summary>칸을 비우고 성공 여부를 알려 준다.</summary>
        bool ClearSlot(int x, int y);

        /// <summary>끌어온 아이템을 목표 칸에 놓을 수 있는지 알려 준다.</summary>
        bool CanDrop(UIDragPayload payload, int toX, int toY);
        /// <summary>끌어온 아이템을 목표 칸으로 옮기고 성공 여부를 알려 준다.</summary>
        bool HandleDrop(UIDragPayload payload, int toX, int toY);
        /// <summary>클릭한 칸의 아이템을 처리하고 성공 여부를 알려 준다.</summary>
        bool HandleClick(int x, int y);

        /// <summary>보관함 화면을 현재 내용으로 다시 그린다.</summary>
        void RefreshUI();
    }
}
