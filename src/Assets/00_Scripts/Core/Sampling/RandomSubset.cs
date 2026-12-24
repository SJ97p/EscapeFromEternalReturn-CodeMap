using System;
using System.Collections.Generic;

namespace HBDinosaur_ER_Project.Core.Sampling
{
    /// <summary>밖에서 받은 난수원으로 목록에서 겹치지 않는 몇 개를 고른다.</summary>
    public static class RandomSubset
    {
        /// <summary>목록에서 겹치지 않게 정해진 수만큼 골라 새 목록으로 준다. 목록보다 많이 청하면 전부를 섞어 준다. 난수원은 부를 때마다 0 이상 1 이하의 값을 준다.</summary>
        public static List<T> Pick<T>(IReadOnlyList<T> items, int count, Func<float> nextUnitRandom)
        {
            List<T> pool = new List<T>();
            if (items == null || count <= 0)
                return pool;

            pool.AddRange(items);
            if (count > pool.Count)
                count = pool.Count;

            // 앞에서부터 한 칸씩, 남은 칸 가운데 하나와 자리를 바꿔 채운다.
            for (int i = 0; i < count; i++)
            {
                int remaining = pool.Count - i;
                int offset = (int)(nextUnitRandom() * remaining);
                if (offset < 0)
                    offset = 0;
                if (offset >= remaining)
                    offset = remaining - 1;

                T picked = pool[i + offset];
                pool[i + offset] = pool[i];
                pool[i] = picked;
            }

            pool.RemoveRange(count, pool.Count - count);
            return pool;
        }
    }
}
