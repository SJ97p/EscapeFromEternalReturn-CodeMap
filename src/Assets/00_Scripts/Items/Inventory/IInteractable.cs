using UnityEngine;
using System.Collections;

namespace HBDinosaur_ER_Project.InventoryData
{
    /// <summary>인벤토리 조작 요청을 판단하고 실행하는 대상의 약속이다.</summary>
    public interface IInteractable
    {
        // A 001. 나는 상호작용할 수 있는가? 를 InteractContext를 받아 판단
        /// <summary>주어진 조작 요청을 할 수 있는지 알려 준다.</summary>
        bool CanInteract(InteractContext context);
        // A 002. 상호작용하면 무슨 일이 일어나는가? 를 InteractContext를 받아 판단
        /// <summary>주어진 조작 요청을 실행한다.</summary>
        void Interact(InteractContext context);
    }
}
