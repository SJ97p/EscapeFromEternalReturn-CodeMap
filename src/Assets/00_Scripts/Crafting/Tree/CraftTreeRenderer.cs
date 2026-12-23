using System;
using System.Collections.Generic;
using HBDinosaur_ER_Project.ItemData;
using UnityEngine;

namespace HBDinosaur_ER_Project.Crafting.UI
{
    /// <summary>제작 나무의 칸들과 연결선을 화면에 배치해 그린다.</summary>
    public class CraftTreeRenderer : MonoBehaviour
    {
        [Header("Containers")]
        [SerializeField] private RectTransform rootContainer;
        [SerializeField] private RectTransform lineContainer;

        [Header("Prefabs")]
        [SerializeField] private CraftTreeNodeView nodePrefab;
        [SerializeField] private RectTransform linePrefab;

        [Header("Tree Layout")]
        [SerializeField] private float rootWidth = 1400f;
        [SerializeField] private float topPadding = 80f;
        [SerializeField] private float startVerticalSpacing = 220f;
        [SerializeField] private float verticalSpacingFalloff = 0.8f;
        [SerializeField] private float minVerticalSpacing = 90f;

        [Header("Branch Line")]
        [SerializeField] private float lineThickness = 4f;
        [SerializeField] private float childConnectOffset = 25f;

        private Action<CraftTreeNode> onNodeClicked;

        /// <summary>이전 그림을 지우고 나무의 칸과 보유량, 연결선을 새로 그린다.</summary>
        public void Render(CraftTreeNode rootNode, CraftingService craftingService, Action<CraftTreeNode> onNodeClicked = null)
        {
            this.onNodeClicked = onNodeClicked;

            Clear();

            if (rootNode == null)
                return;

            CraftTreeLayout layout = new CraftTreeLayout(
                rootWidth, topPadding, startVerticalSpacing, verticalSpacingFalloff, minVerticalSpacing);

            CreateNodeRecursive(rootNode, craftingService, layout.Calculate(rootNode));
        }

        private void Clear()
        {
            if (rootContainer != null)
            {
                for (int i = rootContainer.childCount - 1; i >= 0; i--)
                {
                    Destroy(rootContainer.GetChild(i).gameObject);
                }
            }

            if (lineContainer != null)
            {
                for (int i = lineContainer.childCount - 1; i >= 0; i--)
                {
                    Destroy(lineContainer.GetChild(i).gameObject);
                }
            }
        }

        private CraftTreeNodeView CreateNodeRecursive(
            CraftTreeNode node,
            CraftingService craftingService,
            IReadOnlyDictionary<CraftTreeNode, Vector2> positions)
        {
            if (node == null)
                return null;

            CraftTreeNodeView nodeView = Instantiate(nodePrefab, rootContainer);
            ItemDataStruct? data = ItemDatabase.Instance.GetItemByID(node.ItemId);
            var palatte = ItemDatabase.Instance.colorPalette;
            nodeView.SetData(node, data, palatte, onNodeClicked);
            nodeView.RectTransform.anchoredPosition = positions[node];

            if (craftingService != null)
            {
                // 서비스의 GetTotalItemCount를 호출하여 총 보유량을 가져옵니다.
                int ownedCount = craftingService.GetTotalItemCount(node.ItemId);
                int requiredCount = node.NeedAmount;

                nodeView.SetCountText(ownedCount, requiredCount);
            }

            CraftTreeNodeView leftView = CreateNodeRecursive(node.Left, craftingService, positions);
            CraftTreeNodeView rightView = CreateNodeRecursive(node.Right, craftingService, positions);

            CreateBranch(nodeView.RectTransform, leftView ? leftView.RectTransform : null, rightView ? rightView.RectTransform : null);

            return nodeView;
        }

        private void CreateBranch(RectTransform parent, RectTransform leftChild, RectTransform rightChild)
        {
            if (parent == null)
                return;

            if (leftChild == null && rightChild == null)
                return;

            if (leftChild != null && rightChild != null)
            {
                CreateDoubleChildBranch(parent, leftChild, rightChild);
                return;
            }

            RectTransform singleChild = leftChild != null ? leftChild : rightChild;
            CreateSingleChildBranch(parent, singleChild);
        }

        private void CreateDoubleChildBranch(RectTransform parent, RectTransform leftChild, RectTransform rightChild)
        {
            Vector2 parentBottom = GetBottomCenter(parent);

            Vector2 leftAttach = GetRightCenter(leftChild);   // 왼쪽 자식 오른쪽 면
            Vector2 rightAttach = GetLeftCenter(rightChild);  // 오른쪽 자식 왼쪽 면

            // 자식들이 놓인 높이 기준으로 bus 생성
            float branchY = leftAttach.y;

            // 부모에서 아래로 내려오는 수직선
            CreateVerticalLine(
                parentBottom,
                new Vector2(parentBottom.x, branchY));

            // 왼쪽 자식 -> 부모 stem x 까지 수평선
            CreateHorizontalLine(
                leftAttach,
                new Vector2(parentBottom.x, branchY));

            // 부모 stem x -> 오른쪽 자식 까지 수평선
            CreateHorizontalLine(
                new Vector2(parentBottom.x, branchY),
                rightAttach);
        }

        private void CreateSingleChildBranch(RectTransform parent, RectTransform child)
        {
            if (child == null)
                return;

            Vector2 parentBottom = GetBottomCenter(parent);
            Vector2 childTop = GetTopCenter(child);

            CreateVerticalLine(
                parentBottom,
                new Vector2(parentBottom.x, childTop.y + childConnectOffset));

            CreateHorizontalLine(
                new Vector2(parentBottom.x, childTop.y + childConnectOffset),
                new Vector2(childTop.x, childTop.y + childConnectOffset));

            CreateVerticalLine(
                new Vector2(childTop.x, childTop.y + childConnectOffset),
                childTop);
        }

        private void CreateHorizontalLine(Vector2 start, Vector2 end)
        {
            RectTransform line = Instantiate(linePrefab, lineContainer);

            float width = Mathf.Abs(end.x - start.x);
            float centerX = (start.x + end.x) * 0.5f;
            float centerY = start.y;

            line.anchoredPosition = new Vector2(centerX, centerY);
            line.sizeDelta = new Vector2(width, lineThickness);
            line.localRotation = Quaternion.identity;
            line.localScale = Vector3.one;
        }

        private void CreateVerticalLine(Vector2 start, Vector2 end)
        {
            RectTransform line = Instantiate(linePrefab, lineContainer);

            float height = Mathf.Abs(end.y - start.y);
            float centerX = start.x;
            float centerY = (start.y + end.y) * 0.5f;

            line.anchoredPosition = new Vector2(centerX, centerY);
            line.sizeDelta = new Vector2(lineThickness, height);
            line.localRotation = Quaternion.identity;
            line.localScale = Vector3.one;
        }

        private Vector2 GetTopCenter(RectTransform rect)
        {
            Vector2 pos = rect.anchoredPosition;
            float topY = pos.y - (rect.rect.height * (1f - rect.pivot.y));
            return new Vector2(pos.x, topY);
        }

        private Vector2 GetBottomCenter(RectTransform rect)
        {
            Vector2 pos = rect.anchoredPosition;
            float bottomY = pos.y - (rect.rect.height * rect.pivot.y);
            return new Vector2(pos.x, bottomY);
        }

        private Vector2 GetLeftCenter(RectTransform rect)
        {
            Vector2 pos = rect.anchoredPosition;
            float x = pos.x - (rect.rect.width * rect.pivot.x);
            return new Vector2(x, pos.y);
        }

        private Vector2 GetRightCenter(RectTransform rect)
        {
            Vector2 pos = rect.anchoredPosition;
            float x = pos.x + (rect.rect.width * (1f - rect.pivot.x));
            return new Vector2(x, pos.y);
        }
    }
}
