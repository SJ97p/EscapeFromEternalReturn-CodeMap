using HBDinosaur_ER_Project.Player;
using UnityEngine;
using UnityEngine.UI;

namespace HBDinosaur_ER_Project.UI
{
    /// <summary>체력과 최대 체력이 바뀌면 체력 막대를 갱신한다.</summary>
    public class HPManager : MonoBehaviour
    {
        [SerializeField] private Slider hpFill;

        private float hp;
        private float maxHp;
        private bool hasHp;

        private void OnEnable()
        {
            StateEventBus.OnHpChanged += UpdateHpBar;
            StateEventBus.OnMaxHpChanged += UpdateMaxHp;
        }

        private void OnDisable()
        {
            StateEventBus.OnHpChanged -= UpdateHpBar;
            StateEventBus.OnMaxHpChanged -= UpdateMaxHp;
        }

        private void UpdateMaxHp(float maxHp)
        {
            this.maxHp = maxHp;
            Redraw();
        }

        private void UpdateHpBar(float hp)
        {
            this.hp = hp;
            hasHp = true;
            Redraw();
        }

        // 체력을 아직 못 받았거나 최대 체력이 0이면 비율을 낼 수 없어 그리지 않는다.
        private void Redraw()
        {
            if (!hasHp || maxHp <= 0f)
                return;

            hpFill.value = hp / maxHp;
        }
    }
}
