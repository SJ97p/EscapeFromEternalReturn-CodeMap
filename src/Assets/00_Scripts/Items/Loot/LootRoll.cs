using System;
using System.Collections.Generic;
using HBDinosaur_ER_Project.Core.Sampling;

namespace HBDinosaur_ER_Project.StorageSystem
{
    /// <summary>굴려서 나온 전리품 하나의 아이템 번호와 개수를 담는다.</summary>
    public readonly struct LootDrop
    {
        /// <summary>나온 아이템의 번호.</summary>
        public int ItemId { get; }

        /// <summary>나온 개수.</summary>
        public int Amount { get; }

        /// <summary>아이템 번호와 개수로 전리품 하나를 만든다.</summary>
        public LootDrop(int itemId, int amount)
        {
            ItemId = itemId;
            Amount = amount;
        }
    }

    /// <summary>전리품 후보마다 확률을 굴리고 통과한 후보의 개수를 범위에서 뽑는다.</summary>
    public static class LootRoll
    {
        /// <summary>후보 목록에서 이번에 나온 전리품을 후보 순서대로 주며, 후보가 없으면 빈 목록을 준다. 난수는 0 이상 1 이하의 값을 주는 함수로 받는다.</summary>
        public static List<LootDrop> Roll(IReadOnlyList<LootEntry> entries, Func<float> nextUnitRandom)
        {
            List<LootDrop> drops = new();

            if (entries == null)
                return drops;

            foreach (LootEntry entry in entries)
            {
                if (!ChanceRoll.Passes(entry.DropChance, nextUnitRandom()))
                    continue;

                int amount = ChanceRoll.PickInRange(entry.MinAmount, entry.MaxAmount, nextUnitRandom());
                drops.Add(new LootDrop(entry.itemId, amount));
            }

            return drops;
        }
    }
}
