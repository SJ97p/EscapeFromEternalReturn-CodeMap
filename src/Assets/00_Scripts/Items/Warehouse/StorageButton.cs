using UnityEngine;

namespace HBDinosaur_ER_Project.UI
{
    /// <summary>버튼을 누를 때 연결된 창을 열거나 닫는다.</summary>
    public class StorageButton : MonoBehaviour
    {
        [SerializeField] private UIPanel panel;


        /// <summary>창이 열려 있으면 닫고 닫혀 있으면 연다.</summary>
        public void OnClicked_Storage()
        {
            if (panel.gameObject.activeSelf)
            {
                panel.Close();
            }
            else
            {
                panel.Open();
            }
        }
    }

}
