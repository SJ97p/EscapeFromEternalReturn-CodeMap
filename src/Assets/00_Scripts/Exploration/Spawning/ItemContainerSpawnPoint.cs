using HBDinosaur_ER_Project.ItemLogic;
using HBDinosaur_ER_Project.ZoneSystem;
using UnityEngine;

namespace HBDinosaur_ER_Project.Database
{
    /// <summary>씬에 놓은 표시의 위치를 아이템 상자 생성 정보로 바꾼다.</summary>
    public class ItemContainerSpawnPoint : MonoBehaviour
    {
        [Header("Type")]
        [SerializeField] private Region region;
        [SerializeField] public ContainerType containerType;

        public ItemContainerSpawnPointData SpawnPointData { get; private set; }

        /// <summary>표시의 위치로 상자 생성 정보를 만들고 표시를 끈다.</summary>
        public void Init()
        {
            SpawnPointData = new ItemContainerSpawnPointData(
                containerType,
                region,
                transform.position,
                transform.rotation,
                transform.localScale
            );

            gameObject.SetActive(false);
        }
    }
}
