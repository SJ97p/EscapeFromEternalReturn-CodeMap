using System.Collections;
using HBDinosaur_ER_Project.Core;
using HBDinosaur_ER_Project.InventoryRewrite;
using UnityEngine;

namespace HBDinosaur_ER_Project.SceneSystem
{
    /// <summary>로비 씬에서 장비창과 인벤토리를 연결하고 들어오고 떠날 때 저장한다.</summary>
    public class LobbySceneController : SceneController
    {
        [SerializeField] private EquipmentHud equipHud;
        [SerializeField] private PlayerInventoryHud inventoryHud;

        private bool isEntered = false;
        private bool isQuitting;

        private void OnEnable()
        {
            Application.wantsToQuit += OnWantsToQuit;
        }

        private void OnDisable()
        {
            Application.wantsToQuit -= OnWantsToQuit;
        }
        private bool OnWantsToQuit()
        {
            if (isQuitting)
                return true;

            StartCoroutine(QuitRoutine());
            return false; // 일단 종료 막기
        }
        private IEnumerator QuitRoutine()
        {
            isQuitting = true;

            // 종료 전에 실행할 함수
            SaveManager.Instance.SaveCurrentSave();

            yield return new WaitForSeconds(0.1f); // 필요하면 저장/연출 대기

            Application.Quit();
        }


        private IEnumerator Start()
        {
            yield return StorageHudBinding.BindWhenReady(equipHud, inventoryHud);
        }

        /// <summary>로비를 떠나기 전에 정리한 소지품을 저장한다.</summary>
        public override void Exit()
        {
            SaveManager.Instance.SaveCurrentSave();
        }

        /// <summary>보관 데이터를 기다려 장비창과 인벤토리를 연결한 뒤 저장하며 한 번만 동작한다.</summary>
        public override void Enter()
        {
            // 중복 실행 방지
            if (isEntered) return;

            // base.Enter() 위에서 플래그를 세워줘야 base 내부 로직이나 중복 진입을 완벽히 막습니다.
            isEntered = true;

            base.Enter();

            StartCoroutine(BindHudThenSync());
        }

        private IEnumerator BindHudThenSync()
        {
            yield return StorageHudBinding.BindWhenReady(equipHud, inventoryHud);

            // 데이터 세팅과 UI 연결이 끝난 뒤에 저장해야 메모리의 온전한 아이템 데이터가 파일로 간다.
            if (SaveManager.Instance != null)
            {
                SaveManager.Instance.SaveCurrentSave();
            }
        }

        /// <summary>로비에서 탐험 씬으로 넘어간다.</summary>
        public void LoadInGame()
        {
            GameSceneManager.Instance.ChangeScene(GameScene.InGame);
        }

        /// <summary>지금 상태를 저장하고 게임을 끝낸다.</summary>
        public void QuitGame()
        {
            SaveManager.Instance.SaveCurrentSave();
            GameSceneManager.Instance.QuitGame();
        }
    }
}
