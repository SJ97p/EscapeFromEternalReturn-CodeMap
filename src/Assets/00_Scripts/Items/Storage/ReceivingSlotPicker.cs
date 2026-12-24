using System.Collections.Generic;

namespace HBDinosaur_ER_Project.StorageSystem
{
    /// <summary>아이템을 받을 칸을 덜 찬 같은 묶음, 빈 칸 순서로 고른다.</summary>
    public static class ReceivingSlotPicker
    {
        /// <summary>훑는 순서로 늘어놓은 칸들에서 받을 칸의 순번을 주고, 받을 칸이 없으면 -1을 준다.</summary>
        public static int Pick(IReadOnlyList<(int itemId, int amount)> slots, int itemId, int stackLimit)
        {
            int firstEmpty = -1;

            for (int i = 0; i < slots.Count; i++)
            {
                (int slotItemId, int slotAmount) = slots[i];

                if (slotItemId < 0 || slotAmount <= 0)
                {
                    if (firstEmpty < 0)
                        firstEmpty = i;

                    continue;
                }

                if (slotItemId == itemId && slotAmount < stackLimit)
                    return i;
            }

            return firstEmpty;
        }
    }
}
