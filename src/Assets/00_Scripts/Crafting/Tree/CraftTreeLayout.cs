using System.Collections.Generic;
using UnityEngine;

namespace HBDinosaur_ER_Project.Crafting.UI
{
    /// <summary>제작 트리의 각 재료가 화면 어디에 놓일지 계산한다.</summary>
    public class CraftTreeLayout
    {
        private readonly float rootWidth;
        private readonly float topPadding;
        private readonly float startVerticalSpacing;
        private readonly float verticalSpacingFalloff;
        private readonly float minVerticalSpacing;

        public CraftTreeLayout(
            float rootWidth,
            float topPadding,
            float startVerticalSpacing,
            float verticalSpacingFalloff,
            float minVerticalSpacing)
        {
            this.rootWidth = rootWidth;
            this.topPadding = topPadding;
            this.startVerticalSpacing = startVerticalSpacing;
            this.verticalSpacingFalloff = verticalSpacingFalloff;
            this.minVerticalSpacing = minVerticalSpacing;
        }

        /// <summary>트리의 모든 노드 위치를 위쪽 가운데를 기준으로 계산한다.</summary>
        public IReadOnlyDictionary<CraftTreeNode, Vector2> Calculate(CraftTreeNode rootNode)
        {
            var positions = new Dictionary<CraftTreeNode, Vector2>();
            Place(rootNode, -rootWidth * 0.5f, rootWidth * 0.5f, -topPadding, 0, positions);
            return positions;
        }

        private void Place(
            CraftTreeNode node,
            float leftBound,
            float rightBound,
            float y,
            int depth,
            Dictionary<CraftTreeNode, Vector2> positions)
        {
            if (node == null)
                return;

            positions[node] = new Vector2((leftBound + rightBound) * 0.5f, y);

            int leftLeafCount = GetLeafCount(node.Left);
            int totalLeafCount = leftLeafCount + GetLeafCount(node.Right);

            if (totalLeafCount == 0)
                return;

            // 맨 아래 재료가 많은 쪽에 폭을 더 주어 노드가 겹치지 않게 한다.
            float splitX = Mathf.Lerp(leftBound, rightBound, (float)leftLeafCount / totalLeafCount);
            float childY = y - GetVerticalSpacing(depth);

            Place(node.Left, leftBound, splitX, childY, depth + 1, positions);
            Place(node.Right, splitX, rightBound, childY, depth + 1, positions);
        }

        private static int GetLeafCount(CraftTreeNode node)
        {
            if (node == null)
                return 0;

            if (node.Left == null && node.Right == null)
                return 1;

            return GetLeafCount(node.Left) + GetLeafCount(node.Right);
        }

        private float GetVerticalSpacing(int depth)
        {
            float spacing = startVerticalSpacing * Mathf.Pow(verticalSpacingFalloff, depth);
            return Mathf.Max(minVerticalSpacing, spacing);
        }
    }
}
