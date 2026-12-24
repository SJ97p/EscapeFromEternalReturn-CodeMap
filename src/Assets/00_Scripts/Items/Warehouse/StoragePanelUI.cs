using HBDinosaur_ER_Project.InventoryRewrite;
using HBDinosaur_ER_Project.UI;
using UnityEngine;

namespace HBDinosaur_ER_Project.StorageSystem
{
    /// <summary>창고 창의 칸을 만들고 열고 닫으며 창고가 바뀌면 새로 그린다.</summary>
    public class StoragePanelUI : UIPanel
    {
        [SerializeField] private Transform slotRoot;
        [SerializeField] private StorageSlotView slotPrefab;

        private StorageSlotView[,] slotViews;
        private Storage storage;

        public StorageContainerAdapter ContainerAdapter { get; private set; }
        private bool initialized;

        /// <summary>창고 창을 켜고, 처음 열 때 칸을 만들어 내용을 그린다.</summary>
        public override void Open()
        {
            base.Open();
            InitializeIfNeeded();
        }

        // 씬이 바뀌며 열린 채 사라져도, 없는 보관함으로 아이템이 옮겨 가지 않게 한다.
        private void OnDestroy()
        {
            if (storage != null)
                storage.Changed -= RefreshAll;

            if (UIItemMoveManager.Instance != null)
                UIItemMoveManager.Instance.ReleaseContainer(ContainerAdapter);
        }

        private void InitializeIfNeeded()
        {
            if (initialized)
                return;

            if (NewStorageManager.Instance == null)
            {
                Debug.LogError("[StoragePanelUI] StorageManager is null.");
                return;
            }

            storage = NewStorageManager.Instance.Storage;

            if (storage == null)
            {
                Debug.LogError("[StoragePanelUI] Storage is null.");
                return;
            }

            ContainerAdapter = new StorageContainerAdapter(storage);
            UIItemMoveManager.Instance.RegisterContainer(ContainerAdapter, this);

            CreateSlots();
            RefreshAll();

            storage.Changed += RefreshAll;
            initialized = true;
        }

        private void CreateSlots()
        {
            slotViews = new StorageSlotView[storage.Width, storage.Height];

            for (int y = 0; y < storage.Height; y++)
            {
                for (int x = 0; x < storage.Width; x++)
                {
                    StorageSlotView view = Instantiate(slotPrefab, slotRoot);
                    view.Init(x, y, ContainerAdapter);

                    slotViews[x, y] = view;
                }
            }
        }

        /// <summary>창고의 모든 칸을 다시 그린다.</summary>
        public override void RefreshAll()
        {
            if (storage == null || slotViews == null) return;

            for (int y = 0; y < storage.Height; y++)
            {
                for (int x = 0; x < storage.Width; x++)
                {
                    slotViews[x, y].Refresh();
                }
            }
        }
    }
}
