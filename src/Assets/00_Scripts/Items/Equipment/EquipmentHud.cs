using HBDinosaur_ER_Project.StorageSystem;
using HBDinosaur_ER_Project.UI;
using UnityEngine;

namespace HBDinosaur_ER_Project.InventoryRewrite
{
    /// <summary>장비창의 칸을 만들고 장비 보관함이 바뀌면 새로 그린다.</summary>
    public class EquipmentHud : UIPanel
    {
        [SerializeField] private Transform slotRoot;
        [SerializeField] private EquipmentSlotView slotPrefab;

        private EquipmentSlotView[] slotViews;

        public Storage Equipment { get; private set; }
        public EquipmentAdapter ContainerAdapter { get; private set; }
        private bool initialized;

        /// <summary>장비 보관함을 연결해 칸을 만들고 낀 장비의 능력치를 반영한다.</summary>
        public void Init(Storage storage)
        {
            if (initialized)
            {
                RefreshAll();
                return;
            }

            Equipment = storage;
            ContainerAdapter = new EquipmentAdapter(storage, this);

            UIItemMoveManager.Instance.RegisterContainer(ContainerAdapter, this);

            CreateSlotsIfNeeded();
            BindSlots();
            RefreshAll();

            if (Equipment != null)
                Equipment.Changed += RefreshAll;

            ContainerAdapter.ApplyInitialEquippedStats();
            initialized = true;
        }

        private void CreateSlotsIfNeeded()
        {
            if (Equipment == null) return;
            if (slotViews != null) return;

            int count = Equipment.Width;
            slotViews = new EquipmentSlotView[count];

            for (int i = 0; i < count; i++)
            {
                var view = Instantiate(slotPrefab, slotRoot);
                slotViews[i] = view;
            }
        }

        private void BindSlots()
        {
            if (Equipment == null || ContainerAdapter == null || slotViews == null) return;

            for (int i = 0; i < slotViews.Length; i++)
            {
                int x = i;
                int y = 0;

                slotViews[i].Init(x, y, ContainerAdapter);
            }
        }

        /// <summary>장비 칸을 모두 다시 그린다.</summary>
        public override void RefreshAll()
        {
            if (slotViews == null) return;

            for (int i = 0; i < slotViews.Length; i++)
            {
                slotViews[i].Refresh();
            }
        }

        // 씬이 바뀌며 열린 채 사라져도, 없는 보관함으로 아이템이 옮겨 가지 않게 한다.
        private void OnDestroy()
        {
            if (Equipment != null)
                Equipment.Changed -= RefreshAll;

            if (UIItemMoveManager.Instance != null)
                UIItemMoveManager.Instance.ReleaseContainer(ContainerAdapter);
        }
    }
}
