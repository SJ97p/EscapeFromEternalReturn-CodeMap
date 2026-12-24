using System.Collections.Generic;

namespace HBDinosaur_ER_Project.Core.Sampling
{
    /// <summary>밖에서 받은 0 이상 1 이하의 난수로 가중치에 비례해 칸 하나를 고른다.</summary>
    public static class WeightedPick
    {
        /// <summary>가중치가 클수록 잘 뽑히게 칸 번호를 고른다. 0 이하인 가중치는 건너뛰고, 고를 칸이 없으면 -1을 준다.</summary>
        public static int Index(IReadOnlyList<int> weights, float unitRandom)
        {
            if (weights == null)
                return -1;

            int total = 0;
            for (int i = 0; i < weights.Count; i++)
            {
                if (weights[i] > 0)
                    total += weights[i];
            }

            if (total <= 0)
                return -1;

            int roll = (int)(unitRandom * total);
            if (roll < 0)
                roll = 0;
            if (roll >= total)
                roll = total - 1;

            for (int i = 0; i < weights.Count; i++)
            {
                if (weights[i] <= 0)
                    continue;

                if (roll < weights[i])
                    return i;

                roll -= weights[i];
            }

            return -1;
        }
    }
}
