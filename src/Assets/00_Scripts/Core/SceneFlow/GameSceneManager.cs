using UnityEngine;
using UnityEngine.SceneManagement;
using SingletonPattern_Scripts;
using System.Collections;

namespace HBDinosaur_ER_Project.SceneSystem
{
    /// <summary>씬을 바꾸면서 각 씬 담당자의 정리와 시작을 순서대로 부른다.</summary>
    public class GameSceneManager : Singleton<GameSceneManager>
    {
        public GameScene CurrentScene { get; private set; }
        public bool IsChangingScene { get; private set; }
        private SceneController currentSceneController;

        private void Start()
        {
            // 중복 객체는 곧 파괴되므로 씬 담당자를 시작시키지 않는다.
            if (IsDuplicate) return;

            // 1. 현재 켜진 유니티 씬의 이름 문자열을 가져옵니다.
            string activeSceneName = SceneManager.GetActiveScene().name;

            // 2. 씬 이름을 GameScene으로 바꾸며, 표에 없는 씬이면 BootStrap으로 둡니다.
            CurrentScene = GameSceneTable.TryGetScene(activeSceneName, out GameScene activeScene)
                ? activeScene
                : GameScene.BootStrap;

            // 3. 현재 씬에 배치된 SceneController를 찾아서 작동시킵니다.
            currentSceneController = FindObjectOfType<SceneController>();

            if (currentSceneController != null)
            {
                currentSceneController.Enter();

                Debug.Log($"[GameSceneManager] 최초 씬 [{activeSceneName}]의 Controller를 성공적으로 시작했습니다.");
            }
            else
            {
                Debug.LogWarning($"[GameSceneManager] 최초 씬 [{activeSceneName}]에 SceneController가 없습니다.");
            }
        }

        /// <summary>전환 중이 아니면 지금 씬을 정리하고 새 씬을 열며, 씬 이름 표에 없는 씬이면 바꾸지 않는다.</summary>
        public void ChangeScene(GameScene nextScene)
        {
            if (IsChangingScene)
                return;

            if (!GameSceneTable.TryGetName(nextScene, out string sceneName))
            {
                Debug.LogWarning($"[GameSceneManager] 씬 이름 표에 없는 씬이라 전환하지 않습니다: {nextScene}");
                return;
            }

            StartCoroutine(ChangeSceneRoutine(nextScene, sceneName));
        }
        private IEnumerator ChangeSceneRoutine(GameScene nextScene, string sceneName)
        {
            IsChangingScene = true;

            // try 블록 안에서 싱크 및 씬 로드를 진행합니다.
            try
            {
                if (currentSceneController != null)
                {
                    currentSceneController.Exit();
                }

                AsyncOperation operation = SceneManager.LoadSceneAsync(sceneName);

                while (!operation.isDone)
                {
                    yield return null;
                }

                CurrentScene = nextScene;
                currentSceneController = FindObjectOfType<SceneController>();

                if (currentSceneController != null)
                {
                    currentSceneController.Enter();
                }
                else
                {
                    // [디버그 팁] 만약 로비나 인게임에 SceneController가 배치 안 되어 있다면 로그를 찍어줍니다.
                    Debug.LogWarning($"[{sceneName}] 씬에 SceneController가 존재하지 않습니다! 확인이 필요합니다.");
                }
            }
            finally
            {
                // try 블록 내부에서 에러가 나든, if문을 건너뛰든 
                // 코루틴이 종료되는 시점에 '무조건' 실행이 보장되는 안전 구역입니다.
                IsChangingScene = false;
                Debug.Log($"[GameSceneManager] 씬 전환 플래그가 안전하게 해제되었습니다. (IsChangingScene = false)");
            }
        }

        /// <summary>게임을 끝내며, 편집기에서는 실행을 멈춘다.</summary>
        public void QuitGame()
        {
#if UNITY_EDITOR
            UnityEditor.EditorApplication.isPlaying = false;
#else
        Application.Quit();
#endif
        }
    }
}
