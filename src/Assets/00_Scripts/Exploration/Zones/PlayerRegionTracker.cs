using System;
using HBDinosaur_ER_Project.Database;
using HBDinosaur_ER_Project.ZoneSystem;
using UnityEngine;

namespace HBDinosaur_ER_Project.Player
{
    /// <summary>발밑 바닥으로 플레이어가 있는 지역을 알아내고, 지역이 바뀌면 알린다.</summary>
    public class PlayerRegionTracker : MonoBehaviour
    {
        [SerializeField] private Region _region;
        public Region CurrentRegion { get; private set; }

        public event Action<Region> OnRegionChanged;

        /// <summary>금지구역 남은 시간. 다른 컴포넌트가 Awake 순서와 상관없이 구독할 수 있게 생성과 함께 만든다.</summary>
        public RestrictedZoneCountdown RestrictedZoneCountdown { get; } = new();

        [SerializeField] private Transform feetPoint;
        [SerializeField] private float groundCheckDistance = 2.0f;
        [SerializeField] private LayerMask groundLayer;

        // 턱이나 틈을 지날 때 바닥을 잠깐 놓쳐도 지역이 바뀐 것으로 보지 않는 시간(초).
        private const float LostGroundGrace = 0.5f;
        private float lostGroundTime;

        private PlayerStat stat;

        private void Awake()
        {
            stat = GetComponent<PlayerStat>();
        }

        private void FixedUpdate()
        {
            if (TryGetGroundRegion(out Region newRegion) && newRegion != Region.None)
            {
                lostGroundTime = 0f;
                SetRegion(newRegion);
            }
            else
            {
                lostGroundTime += Time.fixedDeltaTime;
                if (lostGroundTime >= LostGroundGrace)
                    SetRegion(Region.None);
            }

            RestrictedZoneCountdown.Tick(CurrentRegion, stat, Time.fixedDeltaTime);
        }

        /// <summary>현재 지역이 달라지면 바꾸고 지역 변화를 알린다.</summary>
        public void SetRegion(Region newRegion)
        {
            if (CurrentRegion == newRegion)
                return;

            CurrentRegion = newRegion;
            _region = newRegion;

            Debug.Log($"플레이어 지역 : {CurrentRegion} / 현재 지역 : {newRegion}");
            OnRegionChanged?.Invoke(newRegion);
        }

        private bool TryGetGroundRegion(out Region region)
        {
            region = Region.None;

            if (Physics.Raycast(feetPoint.position, Vector3.down, out RaycastHit hit, groundCheckDistance, groundLayer))
            {
                RegionSurface surface = hit.collider.GetComponentInParent<RegionSurface>();
                if (surface != null)
                {
                    region = surface.Region;
                    return true;
                }
            }

            return false;
        }
    }
}
