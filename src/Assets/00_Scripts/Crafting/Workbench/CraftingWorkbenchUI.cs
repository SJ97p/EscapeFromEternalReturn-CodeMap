using System;
using HBDinosaur_ER_Project.Crafting.UI;
using HBDinosaur_ER_Project.ItemData;
using HBDinosaur_ER_Project.StorageSystem;
using UnityEngine;

namespace HBDinosaur_ER_Project.Crafting
{
    /// <summary>작업대 화면에서 재료 나무를 보여 주고 제작을 실행한다.</summary>
    public class CraftingWorkbenchUI : MonoBehaviour
    {
        [SerializeField] private CraftRecipeDatabase recipeDatabase;
        [SerializeField] private CraftTreeRenderer treeRenderer;
        [SerializeField] private CraftSearchTable searchTable;
        [SerializeField] private CraftSelectView selectView;
        [SerializeField] private int defaultItemId;

        private CraftingStorageAdapter storageAdapter;
        private CraftingService craftingService;
        private CraftTreeNode currentRootNode;

        private CraftTreeBuilder treeBuilder;
        private int currentRootItemId;

        // 중요: 최초 1회 sub-UI들이 초기화되었는지 확인하는 플래그
        private bool isSubUIInitialized = false;

        // 화면이 열려 있는 동안 바뀜을 지켜보는 보관함들
        private Storage watchedInventory;
        private Storage watchedStorage;
        private bool isTreeDirty;

        private void Awake()
        {
            if (treeRenderer == null)
                treeRenderer = GetComponent<CraftTreeRenderer>();

            treeBuilder = new CraftTreeBuilder(recipeDatabase);
            // 캐싱용으로 미리 세팅
            currentRootItemId = defaultItemId;
        }
        private void OnEnable()
        {
            // 1. 패널이 열릴 때마다 싱글톤(StorageManager)의 최신 인스턴스를 가져옵니다.
            NewStorageManager storageManager = NewStorageManager.Instance;

            if (storageManager == null)
            {
                Debug.LogError("[CraftingWorkbenchUI] StorageManager.Instance를 찾을 수 없습니다! 타이밍을 확인하세요.", this);
                return;
            }

            // 2. 열릴 때마다 최신 인벤토리/창고 상태를 반영한 어댑터와 서비스 생성
            storageAdapter = new CraftingStorageAdapter(
                storageManager.PlayerInventory,
                storageManager.Storage);

            craftingService = new CraftingService(storageAdapter);

            Watch(storageManager.PlayerInventory, storageManager.Storage);

            // 3. 서브 UI 요소들(SelectView, SearchTable)은 딱 한 번만 콜백을 연결해 줍니다.
            if (!isSubUIInitialized)
            {
                if (selectView != null)
                    selectView.Initialize(OnClick_Craft);

                if (searchTable != null)
                    searchTable.Initialize(ShowTree, recipeDatabase);

                isSubUIInitialized = true;
            }

            // 4. 패널이 열렸을 때, 이전에 보던 아이템 ID 혹은 기본 아이템 ID로 트리 새로고침
            if (currentRootItemId > 0)
            {
                ShowTree(currentRootItemId);
            }
        }

        private void OnDisable()
        {
            Unwatch();
        }

        private void LateUpdate()
        {
            // 제작 한 번에 보관함이 여러 번 바뀌므로, 보유량은 그 프레임의 끝에 한 번만 다시 그린다.
            if (!isTreeDirty)
                return;

            isTreeDirty = false;

            if (currentRootNode != null)
                ShowCurrentTree();
        }

        private void Watch(Storage inventory, Storage storage)
        {
            Unwatch();

            watchedInventory = inventory;
            watchedStorage = storage;

            if (watchedInventory != null)
                watchedInventory.Changed += MarkTreeDirty;

            if (watchedStorage != null)
                watchedStorage.Changed += MarkTreeDirty;
        }

        private void Unwatch()
        {
            if (watchedInventory != null)
                watchedInventory.Changed -= MarkTreeDirty;

            if (watchedStorage != null)
                watchedStorage.Changed -= MarkTreeDirty;

            watchedInventory = null;
            watchedStorage = null;
            isTreeDirty = false;
        }

        private void MarkTreeDirty()
        {
            isTreeDirty = true;
        }

        /// <summary>해당 아이템의 재료 나무를 그리고 정보 창을 바꾼다.</summary>
        public void ShowTree(int rootItemId)
        {
            currentRootItemId = rootItemId;
            isTreeDirty = false;

            Func<int, int> getOwnedCount = null;
            if (storageAdapter != null)
                getOwnedCount = storageAdapter.GetTotalItemCount;

            currentRootNode = treeBuilder.BuildTree(rootItemId);
            treeRenderer.Render(currentRootNode, getOwnedCount, OnNodeClicked);
            if (selectView != null)
            {
                ItemDataStruct? data = ItemDatabase.Instance.GetItemByID(rootItemId);
                selectView.SetData(currentRootNode, data);
            }
        }

        private void OnNodeClicked(CraftTreeNode clickedNode)
        {
            if (clickedNode == null)
                return;

            ShowTree(clickedNode.ItemId);
        }

        /// <summary>마지막으로 고른 아이템의 재료 나무를 다시 그린다.</summary>
        public void ShowCurrentTree()
        {
            ShowTree(currentRootItemId);
        }
        /// <summary>재료가 충분하면 현재 아이템을 만든다. 바뀐 보유량은 보관함의 알림을 받아 다시 그린다.</summary>
        public void OnClick_Craft()
        {
            if (craftingService == null || currentRootNode == null)
                return;

            craftingService.TryCraft(currentRootNode);
        }
    }
}
