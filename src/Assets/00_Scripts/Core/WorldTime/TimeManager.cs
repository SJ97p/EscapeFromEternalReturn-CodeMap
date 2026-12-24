using System;
using SingletonPattern_Scripts;
using UnityEngine;

namespace HBDinosaur_ER_Project.Core
{
    public enum GameScene
    {
        TITLE,
        LOBBY,
        INGAME,
        BOOTSTRAP
    }

    /// <summary>탐험 한 판 동안 게임 안 시간을 흘려 날짜와 시간대를 바꾸고 조명 색을 맞춘다.</summary>
    public class TimeManager : Singleton<TimeManager>
    {
        [Header("Light")]
        [SerializeField] private Light _light;

        [Header("LightColor")]
        [SerializeField] private Color _dayColor;
        [SerializeField] private Color _nightColor;
        [SerializeField] private Color _dawnColor;

        [Header("Time Rules")]
        [SerializeField] private float _firstDayDuration = 120f;
        [SerializeField] private float _firstNightDuration = 40f;
        [SerializeField] private float _firstDawnDuration = 20f;
        [SerializeField] private float _normalDayDuration = 100f;
        [SerializeField] private float _normalNightDuration = 50f;
        [SerializeField] private float _normalDawnDuration = 30f;
        [Tooltip("이 날부터는 아래 세 길이를 쓴다.")]
        [SerializeField] private int _lateStartDay = 8;
        [SerializeField] private float _lateDayDuration = 100f;
        [SerializeField] private float _lateNightDuration = 100f;
        [SerializeField] private float _lateDawnDuration = 100f;

        [Header("Runtime")]
        [SerializeField] private int _currentDay = 1;
        [SerializeField] private InGameState _currentState = InGameState.DAY;
        [SerializeField] private float _currentTime;

        private bool _isRunning;

        public event Action<int, InGameState> OnStateChanged;
        public event Action<float> OnTimeUpdated;

        public int CurrentDay => _currentDay;
        public InGameState CurrentState => _currentState;
        public float CurrentTime => _currentTime;

        protected override void Awake()
        {
            base.Awake();
            if (IsDuplicate) return;

            // 조명 색은 코드의 이 값이 원본이며 인스펙터 값을 덮는다.
            _dayColor = new Color32(255, 255, 255, 255);
            _nightColor = new Color32(0, 0, 0, 255);
            _dawnColor = new Color32(111, 0, 255, 255);

            _currentTime = LengthOfCurrentPhase();
        }

        /// <summary>탐험 한 판의 시간을 흐르게 하고, 잡아 둔 조명이 없으면 씬에서 찾아 둔다.</summary>
        public void BeginRun()
        {
            if (_light == null)
                _light = FindFirstObjectByType<Light>();

            _isRunning = true;
        }

        /// <summary>시간을 멈추고 첫날 낮의 처음으로 되돌린다.</summary>
        public void EndRun()
        {
            _isRunning = false;

            _currentDay = 1;
            _currentState = InGameState.DAY;
            _currentTime = LengthOfCurrentPhase();
        }

        private void Update()
        {
            if (!_isRunning)
                return;

            _currentTime -= Time.deltaTime;
            OnTimeUpdated?.Invoke(_currentTime);

            if (_currentTime <= 0f)
            {
                ChangePhase();
            }
        }

        private void ChangePhase()
        {
            _currentState = PhaseClock.Next(_currentState, out bool dayPassed);
            if (dayPassed)
                _currentDay++;

            // 조명이 없어도 단계와 남은 시간은 넘어가야 하므로 조명보다 먼저 바꾸고 알린다.
            _currentTime = LengthOfCurrentPhase();
            OnStateChanged?.Invoke(_currentDay, _currentState);

            ApplyLightColor(_currentState);

            Debug.Log($"[TimeManager] Day {_currentDay} / State : {_currentState} / Duration : {_currentTime}");
        }

        private void ApplyLightColor(InGameState state)
        {
            if (_light == null)
                return;

            switch (state)
            {
                case InGameState.DAY:
                    _light.color = _dayColor;
                    break;

                case InGameState.NIGHT:
                    _light.color = _nightColor;
                    break;

                case InGameState.DAWN:
                    _light.color = _dawnColor;
                    break;
            }
        }

        private float LengthOfCurrentPhase()
        {
            return PhaseClock.LengthOf(_currentDay, _currentState, BuildPlan());
        }

        // 계획표의 원본은 인스펙터 값이다. 실행 중에 고친 값이 다음 단계부터 쓰이도록 물을 때마다 만든다.
        private PhaseLengths[] BuildPlan()
        {
            return new[]
            {
                new PhaseLengths(1, _firstDayDuration, _firstNightDuration, _firstDawnDuration),
                new PhaseLengths(2, _normalDayDuration, _normalNightDuration, _normalDawnDuration),
                new PhaseLengths(_lateStartDay, _lateDayDuration, _lateNightDuration, _lateDawnDuration),
            };
        }
    }
}
