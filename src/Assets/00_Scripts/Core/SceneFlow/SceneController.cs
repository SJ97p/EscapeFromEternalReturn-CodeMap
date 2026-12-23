using HBDinosaur_ER_Project.EnumType;
using UnityEngine;

namespace HBDinosaur_ER_Project.SceneSystem
{
    /// <summary>씬 담당자가 갖출 준비, 시작, 종료 동작을 정한다.</summary>
    public abstract class SceneController : MonoBehaviour
    {
        public abstract GameScene SceneType { get; }

        public virtual BGMType BGM => BGMType.Title;

        /// <summary>넘겨받은 정보로 씬을 준비하는 자리이며 기본은 아무것도 하지 않는다.</summary>
        public virtual void Initialize(SceneEnterContext context) { }
        /// <summary>씬을 시작하는 자리이며 기본은 아무것도 하지 않는다.</summary>
        public virtual void Enter() { }
        /// <summary>씬을 떠나기 전 정리하는 자리이며 기본은 아무것도 하지 않는다.</summary>
        public virtual void Exit() { }
    }
}
