using System.Collections.Generic;
using HBDinosaur_ER_Project.Core.Geometry;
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
            return BinaryTreeLayout.Calculate(
                rootNode,
                node => node.Left,
                node => node.Right,
                rootWidth,
                -topPadding,
                GetVerticalSpacing);
        }

        private float GetVerticalSpacing(int depth)
        {
            return BinaryTreeLayout.RowSpacing(depth, startVerticalSpacing, verticalSpacingFalloff, minVerticalSpacing);
        }
    }
}
