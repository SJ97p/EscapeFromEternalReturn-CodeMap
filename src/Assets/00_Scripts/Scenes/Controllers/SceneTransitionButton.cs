using HBDinosaur_ER_Project.SceneSystem;
using UnityEngine;
using UnityEngine.SceneManagement;
using UnityEngine.UI;

namespace ChangeScene_Scripts.ChangeSceneTest
{
    /// <summary>버튼을 누르면 지정한 이름의 씬으로 넘긴다.</summary>
    [RequireComponent(typeof(Button))]
    public class SceneTransitionButton : MonoBehaviour
    {
        [SerializeField] private string targetSceneName;

        private void Start()
        {
            GetComponent<Button>().onClick.AddListener(OnClick);
        }

        private void OnClick()
        {
            // 씬을 바로 부르면 떠나고 들어올 때의 저장을 건너뛰므로 씬 전환 관리자를 거친다.
            if (GameSceneManager.Instance != null && GameSceneTable.TryGetScene(targetSceneName, out GameScene scene))
                GameSceneManager.Instance.ChangeScene(scene);
            else
                SceneManager.LoadScene(targetSceneName);
        }
    }
}
