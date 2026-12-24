using System;
using System.Collections.Generic;
using UnityEngine;

namespace HBDinosaur_ER_Project.Core.Geometry
{
    /// <summary>이진 나무의 노드 위치를 잎 수에 비례해 폭을 나눠 계산하고, 부모와 두 자식을 잇는 선의 경로를 낸다.</summary>
    public static class BinaryTreeLayout
    {
        /// <summary>뿌리를 폭의 가운데 맨 위에 두고 모든 노드의 위치를 계산하며, 뿌리가 없으면 빈 표를 준다.</summary>
        public static Dictionary<TNode, Vector2> Calculate<TNode>(
            TNode root,
            Func<TNode, TNode> getLeft,
            Func<TNode, TNode> getRight,
            float width,
            float topY,
            Func<int, float> getRowSpacing) where TNode : class
        {
            var positions = new Dictionary<TNode, Vector2>();
            Place(root, getLeft, getRight, -width * 0.5f, width * 0.5f, topY, 0, getRowSpacing, positions);
            return positions;
        }

        /// <summary>깊이가 깊어질수록 일정 비율로 줄고 최소값 아래로는 내려가지 않는 줄 간격을 준다.</summary>
        public static float RowSpacing(int depth, float startSpacing, float falloff, float minSpacing)
        {
            return Mathf.Max(minSpacing, startSpacing * Mathf.Pow(falloff, depth));
        }

        /// <summary>부모의 아래 점에서 자식 높이까지 내려와 두 자식의 안쪽 점으로 갈라지는 선분 셋을 세로, 왼쪽 가로, 오른쪽 가로 순서로 준다.</summary>
        public static (Vector2 start, Vector2 end)[] BranchSegments(
            Vector2 parentBottom, Vector2 leftChildInner, Vector2 rightChildInner)
        {
            Vector2 joint = new Vector2(parentBottom.x, leftChildInner.y);

            return new[]
            {
                (parentBottom, joint),
                (leftChildInner, joint),
                (joint, rightChildInner)
            };
        }

        private static void Place<TNode>(
            TNode node,
            Func<TNode, TNode> getLeft,
            Func<TNode, TNode> getRight,
            float leftBound,
            float rightBound,
            float y,
            int depth,
            Func<int, float> getRowSpacing,
            Dictionary<TNode, Vector2> positions) where TNode : class
        {
            if (node == null)
                return;

            positions[node] = new Vector2((leftBound + rightBound) * 0.5f, y);

            TNode left = getLeft(node);
            TNode right = getRight(node);

            int leftLeafCount = CountLeaves(left, getLeft, getRight);
            int totalLeafCount = leftLeafCount + CountLeaves(right, getLeft, getRight);

            if (totalLeafCount == 0)
                return;

            // 잎이 많은 쪽에 폭을 더 주어 노드가 겹치지 않게 한다.
            float splitX = Mathf.Lerp(leftBound, rightBound, (float)leftLeafCount / totalLeafCount);
            float childY = y - getRowSpacing(depth);

            Place(left, getLeft, getRight, leftBound, splitX, childY, depth + 1, getRowSpacing, positions);
            Place(right, getLeft, getRight, splitX, rightBound, childY, depth + 1, getRowSpacing, positions);
        }

        private static int CountLeaves<TNode>(
            TNode node, Func<TNode, TNode> getLeft, Func<TNode, TNode> getRight) where TNode : class
        {
            if (node == null)
                return 0;

            TNode left = getLeft(node);
            TNode right = getRight(node);

            if (left == null && right == null)
                return 1;

            return CountLeaves(left, getLeft, getRight) + CountLeaves(right, getLeft, getRight);
        }
    }
}
