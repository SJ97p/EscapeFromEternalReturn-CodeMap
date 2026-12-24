using System;
using HBDinosaur_ER_Project.Database;
using HBDinosaur_ER_Project.ZoneSystem;
using UnityEngine;

namespace HBDinosaur_ER_Project.Player
{
    /// <summary>금지구역에 머무는 동안 플레이어의 남은 시간을 줄이고, 들어오고 나갈 때와 초가 바뀔 때, 시간이 다 됐을 때 알린다.</summary>
    public class RestrictedZoneCountdown
    {
        private int previousSeconds = -1;
        private bool isCounting;

        public event Action<float> OnRestrictZone;
        public event Action OnEnterRestrictZone;
        public event Action OnExitRestrictZone;

        /// <summary>현재 지역이 금지구역이면 남은 시간을 줄이고, 세기 시작하거나 멈출 때 한 번씩 알린다. 지역 밖에서는 멈춘다.</summary>
        public void Tick(Region currentRegion, PlayerStat stat, float deltaTime)
        {
            if (currentRegion == Region.None) return;
            if (RegionRestrictions.Current != null && RegionRestrictions.Current.IsRestricted(currentRegion) && stat.ZoneTimer > 0)
            {
                if (!isCounting)
                {
                    isCounting = true;
                    OnEnterRestrictZone?.Invoke();
                }

                stat.ZoneTimer -= deltaTime;
                if (stat.ZoneTimer <= 0)
                {
                    stat.ZoneTimer = 0;
                    StateEventBus.RaiseZoneTimerZero();
                }

                int currentSeconds = Mathf.CeilToInt(stat.ZoneTimer);
                if (currentSeconds != previousSeconds)
                {
                    previousSeconds = currentSeconds;
                    OnRestrictZone?.Invoke(stat.ZoneTimer);
                }
            }
            else if (isCounting)
            {
                isCounting = false;
                // 같은 초에 다시 들어와도 남은 시간을 바로 보이게 한다.
                previousSeconds = -1;
                OnExitRestrictZone?.Invoke();
            }
        }
    }
}
