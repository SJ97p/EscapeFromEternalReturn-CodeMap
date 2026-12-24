using UnityEngine;
using HBDinosaur_ER_Project.StorageSystem;
using HBDinosaur_ER_Project.UI;

namespace HBDinosaur_ER_Project.InventoryRewrite
{
    /// <summary>플레이어 인벤토리의 칸을 만들고 인벤토리가 바뀌면 새로 그린다.</summary>
    public class PlayerInventoryHud : UIPanel
    {
        [SerializeField] private Transform slotRoot;
        [SerializeField] private InventorySlotView slotPrefab;

        private InventorySlotView[] slotViews;
        private Storage inventory;

        public InventoryContainerAdapter ContainerAdapter { get; private set; }
        private bool initialized;


        /// <summary>인벤토리를 연결해 칸을 만들고 이동 관리자에 등록한다.</summary>
        public void Init(Storage storage)
        {
            if (initialized)
            {
                RefreshAll();
                return;
            }

            inventory = storage;
            ContainerAdapter = new InventoryContainerAdapter(storage);
            UIItemMoveManager.Instance.RegisterContainer(ContainerAdapter, this);
            CreateSlots(storage.Width, storage.Height);
            RefreshAll();

            inventory.Changed += RefreshAll;
            initialized = true;
        }

        private void CreateSlots(int width, int height)
        {
            slotViews = new InventorySlotView[width * height];

            for (int i = 0; i < slotViews.Length; i++)
            {
                var view = Instantiate(slotPrefab, slotRoot);

                int x = i % width;
                int y = i / width;

                view.Initialize(x, y, ContainerAdapter);
                slotViews[i] = view;
            }
        }

        // 씬이 바뀌며 열린 채 사라져도, 없는 보관함으로 아이템이 옮겨 가지 않게 한다.
        private void OnDestroy()
        {
            if (inventory != null)
                inventory.Changed -= RefreshAll;

            if (UIItemMoveManager.Instance != null)
                UIItemMoveManager.Instance.ReleaseContainer(ContainerAdapter);
        }

        /// <summary>인벤토리의 모든 칸을 다시 그린다.</summary>
        public override void RefreshAll()
        {
            if (slotViews == null) return;

            for (int i = 0; i < slotViews.Length; i++)
                slotViews[i].Refresh();
        }
    }
}
