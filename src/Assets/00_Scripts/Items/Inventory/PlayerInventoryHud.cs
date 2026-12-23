using HBDinosaur_ER_Project.InventoryLogic;
using UnityEngine;
using HBDinosaur_ER_Project.StorageSystem;
using HBDinosaur_ER_Project.UI;

namespace HBDinosaur_ER_Project.InventoryRewrite
{
    /// <summary>플레이어 인벤토리 칸 열 개를 만들고 새로 그린다.</summary>
    public class PlayerInventoryHud : UIPanel
    {
        [SerializeField] private Transform slotRoot;
        [SerializeField] private InventorySlotView slotPrefab;

        private InventorySlotView[] slotViews;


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

            ContainerAdapter = new InventoryContainerAdapter(storage, this);
            UIItemMoveManager.Instance.RegisterContainer(ContainerAdapter);
            CreateSlots(10);
            RefreshAll();

            initialized = true;
            //  초기화가 끝난 시점에 만약 이 UI가 이미 켜져 있는 상태라면 매니저에 확실히 등록해 줌
            if (gameObject.activeInHierarchy)
            {
                UIItemMoveManager.Instance.SetUIActive(ContainerAdapter.ContainerType, true);
            }
        }

        private void CreateSlots(int count)
        {
            slotViews = new InventorySlotView[count];

            for (int i = 0; i < count; i++)
            {
                var view = Instantiate(slotPrefab, slotRoot);

                int x = i % 5;
                int y = i / 5;

                view.Initialize(x, y);
                slotViews[i] = view;
            }
        }

        // 씬이 바뀌며 열린 채 사라져도, 없는 보관함으로 아이템이 옮겨 가지 않게 한다.
        private void OnDestroy()
        {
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
