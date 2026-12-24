using HBDinosaur_ER_Project.Core;
using UnityEngine;

namespace HBDinosaur_ER_Project.Database
{
    /// <summary>시작할 때 살아남는 객체에서 한 번만 데이터베이스를 연결하고 저장 관리자에게 저장소를 넘긴다.</summary>
    public class DataBootstrapper : MonoBehaviour
    {
        private DBLoader _dbLoader;
        public GameDataStore GameData { get; private set; }

        void Awake()
        {
            // 같은 객체의 GameDataStore가 먼저 자리 잡은 것에 밀리면 이 객체는 곧 파괴된다.
            // 파괴될 객체가 연결을 열어 넘기면 저장 관리자가 닫힌 연결을 쥐게 되므로 여기서는 열지 않는다.
            GameDataStore survivor = GameDataStore.Instance;
            if (survivor != null && survivor.gameObject != gameObject)
            {
                // 연결 담당이 없는 씬(Title)에서 바로 시작했으면 살아남는 객체에 연결 담당을 붙여 그쪽에서 연다.
                if (survivor.GetComponent<DataBootstrapper>() == null)
                    survivor.gameObject.AddComponent<DataBootstrapper>();
                return;
            }

            _dbLoader = GetComponent<DBLoader>();
            if (_dbLoader == null)
                _dbLoader = gameObject.AddComponent<DBLoader>();
            _dbLoader.ConnectSQLite();

            // 만약 SQLite에서 긁어온 정적 테이블(마스터 데이터)이 필요하다면 여기서 생성
            var repos = new GameRepositories(_dbLoader);
            // 세이브 매니저에 레포지토리 주입
            SaveManager.Instance.Initialize(repos);

            // TODO: 만약 기획 데이터 테이블(아이템 스탯, 몬스터 스탯 등)이 필요하다면 
            // 별도의 StaticDataManager.Instance.Initialize(repos) 형태로 넘겨주는 것이 좋습니다.
        }
    }
}
