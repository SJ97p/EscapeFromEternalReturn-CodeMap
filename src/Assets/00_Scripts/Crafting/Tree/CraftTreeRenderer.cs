using System;
using System.Collections.Generic;
using HBDinosaur_ER_Project.Core.Geometry;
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

        private Action<CraftTreeNode> onNodeClicked;

        /// <summary>이전 그림을 지우고 나무의 칸과 보유량, 연결선을 새로 그린다. 보유량 함수가 없으면 수량 글은 쓰지 않는다.</summary>
        public void Render(CraftTreeNode rootNode, Func<int, int> getOwnedCount, Action<CraftTreeNode> onNodeClicked = null)
        {
            this.onNodeClicked = onNodeClicked;

            Clear();

            if (rootNode == null)
                return;

            CraftTreeLayout layout = new CraftTreeLayout(
                rootWidth, topPadding, startVerticalSpacing, verticalSpacingFalloff, minVerticalSpacing);

            CreateNodeRecursive(rootNode, getOwnedCount, layout.Calculate(rootNode));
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
            Func<int, int> getOwnedCount,
            IReadOnlyDictionary<CraftTreeNode, Vector2> positions)
        {
            if (node == null)
                return null;

            CraftTreeNodeView nodeView = Instantiate(nodePrefab, rootContainer);
            ItemDataStruct? data = ItemDatabase.Instance.GetItemByID(node.ItemId);
            var palatte = ItemDatabase.Instance.colorPalette;
            nodeView.SetData(node, data, palatte, onNodeClicked);
            nodeView.RectTransform.anchoredPosition = positions[node];

            if (getOwnedCount != null)
                nodeView.SetCountText(getOwnedCount(node.ItemId), node.NeedAmount);

            CraftTreeNodeView leftView = CreateNodeRecursive(node.Left, getOwnedCount, positions);
            CraftTreeNodeView rightView = CreateNodeRecursive(node.Right, getOwnedCount, positions);

            // 제작법은 재료가 늘 둘이라 자식은 둘 다 있거나 둘 다 없다.
            if (leftView != null && rightView != null)
                CreateBranch(nodeView.RectTransform, leftView.RectTransform, rightView.RectTransform);

            return nodeView;
        }

        private void CreateBranch(RectTransform parent, RectTransform leftChild, RectTransform rightChild)
        {
            Vector2 parentBottom = RectEdges.Bottom(parent.anchoredPosition, parent.rect.size, parent.pivot);

            // 왼쪽 자식은 오른쪽 변, 오른쪽 자식은 왼쪽 변에 선을 붙인다.
            Vector2 leftAttach = RectEdges.Right(leftChild.anchoredPosition, leftChild.rect.size, leftChild.pivot);
            Vector2 rightAttach = RectEdges.Left(rightChild.anchoredPosition, rightChild.rect.size, rightChild.pivot);

            (Vector2 start, Vector2 end)[] segments =
                BinaryTreeLayout.BranchSegments(parentBottom, leftAttach, rightAttach);

            CreateVerticalLine(segments[0].start, segments[0].end);
            CreateHorizontalLine(segments[1].start, segments[1].end);
            CreateHorizontalLine(segments[2].start, segments[2].end);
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
    }
}
