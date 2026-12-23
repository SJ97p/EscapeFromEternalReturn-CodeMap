using HBDinosaur_ER_Project.InventoryRewrite;
using HBDinosaur_ER_Project.StorageSystem;
using HBDinosaur_ER_Project.UI;
using UnityEngine;
using UnityEngine.UI;

namespace HBDinosaur_ER_Project.InventoryView
{
    /// <summary>연 상자의 내용을 보여 주고 자동 줍기를 시작하고 멈춘다.</summary>
    public class TargetInventoryHud : UIPanel, IDataInjectable<Storage>
    {
        [Header("Grid")]
        [SerializeField] private LootSlotView slotPrefab;
        [SerializeField] private Transform slotRoot;

        [Header("UI")]
        [SerializeField] private Image imageCooldownProgress;

        private int width = 4;
        private int height = 3;
        private LootSlotView[] slotViews;
        private TargetInventoryContainerAdapter containerAdapter;
        private Storage _targetStorage;
        private LootAutoPickup autoPickup;
        private bool slotsCreated;

        public TargetInventoryContainerAdapter ContainerAdapter => containerAdapter;
        public Storage TargetStorage => _targetStorage;

        // 인스펙터에서 연결한 이미지가 필요해 필드 초기화 대신 처음 쓸 때 만든다.
        private LootAutoPickup AutoPickup => autoPickup ??= new LootAutoPickup(this, imageCooldownProgress);

        /// <summary>상자 보관함을 연결해 칸을 그리고 자동 줍기를 시작한다.</summary>
        public void Bind(Storage storage)
        {
            if (storage == null)
                return;

            // 1. 기존에 등록된 것이 있다면 확실하게 언바인드 및 매니저 해제 유도
            Unbind();

            _targetStorage = storage;

            // 이 레이아웃의 고정 크기(width, height) 대신 실제 storage의 크기를 따라가도록 수정하는 것이 안전합니다.
            containerAdapter = new TargetInventoryContainerAdapter(_targetStorage, this, _targetStorage.Width, _targetStorage.Height);

            // 2. 매니저에 확실하게 등록
            UIItemMoveManager.Instance.RegisterContainer(containerAdapter);

            CreateSlots();
            BindSlots();
            AutoPickup.Start(_targetStorage);
            RefreshAll();
        }

        /// <summary>자동 줍기를 멈추고 상자 보관함 연결과 등록을 지운다.</summary>
        public void Unbind()
        {
            AutoPickup.Stop();

            // 3. 안전하게 매니저에서 제거 (Instance가 살아있는지 검증)
            if (UIItemMoveManager.Instance != null)
            {
                UIItemMoveManager.Instance.UnregisterContainer(ItemContainerType.Loot);
            }

            _targetStorage = null;
            containerAdapter = null;

            RefreshAll();
        }
        protected virtual void OnEnable()
        {
            // UI가 화면에 켜질 때 매니저에게 "나 지금 열렸어!" 라고 알림
            if (UIItemMoveManager.Instance != null)
            {
                UIItemMoveManager.Instance.SetUIActive(ItemContainerType.Loot, true);
            }
        }

        /// <summary>창을 닫으면서 자동 줍기를 멈추고 상자 연결을 끊는다.</summary>
        public override void Close()
        {
            // Close가 호출될 때도 확실하게 꺼짐 상태 전파 및 언바인드
            if (UIItemMoveManager.Instance != null)
            {
                UIItemMoveManager.Instance.SetUIActive(ItemContainerType.Loot, false);
            }
            Unbind();
            base.Close();
        }

        // 씬이 바뀌며 열린 채 사라져도, 없는 보관함으로 아이템이 옮겨 가지 않게 한다.
        private void OnDestroy()
        {
            if (UIItemMoveManager.Instance == null)
                return;

            UIItemMoveManager.Instance.ReleaseContainer(containerAdapter);
            UIItemMoveManager.Instance.SetUIActive(ItemContainerType.Loot, false);
        }

        private void CreateSlots()
        {
            if (slotsCreated)
                return;

            int count = width * height;
            slotViews = new LootSlotView[count];

            for (int i = 0; i < count; i++)
            {
                LootSlotView view = Instantiate(slotPrefab, slotRoot);

                int x = i % width;
                int y = i / width;

                view.Init(x, y, containerAdapter);
                slotViews[i] = view;
            }

            slotsCreated = true;
        }

        private void BindSlots()
        {
            if (slotViews == null)
                return;

            for (int i = 0; i < slotViews.Length; i++)
            {
                int x = i % width;
                int y = i / width;
                slotViews[i].Init(x, y, containerAdapter);
            }
        }

        /// <summary>전달받은 상자 보관함을 창에 연결한다.</summary>
        public void InjectData(Storage data)
        {
            // 상자나 몬스터의 저장소 데이터를 바인딩합니다.
            Bind(data);
        }

        /// <summary>상자 창의 모든 칸을 다시 그린다.</summary>
        public override void RefreshAll()
        {
            if (slotViews == null)
                return;

            for (int i = 0; i < slotViews.Length; i++)
                slotViews[i].Refresh();
        }
    }
}
