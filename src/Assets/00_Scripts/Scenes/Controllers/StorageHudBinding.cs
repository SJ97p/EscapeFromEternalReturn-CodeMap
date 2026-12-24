using System.Collections;
using HBDinosaur_ER_Project.InventoryRewrite;
using HBDinosaur_ER_Project.StorageSystem;

namespace HBDinosaur_ER_Project.SceneSystem
{
    /// <summary>보관 데이터가 준비되면 장비창과 인벤토리 화면을 연결한다.</summary>
    public static class StorageHudBinding
    {
        /// <summary>보관 데이터가 준비될 때까지 기다린 뒤 두 화면을 연결하며, 이미 연결된 화면은 스스로 다시 그리기만 한다.</summary>
        public static IEnumerator BindWhenReady(EquipmentHud equipHud, PlayerInventoryHud inventoryHud)
        {
            while (NewStorageManager.Instance == null ||
                   !NewStorageManager.Instance.IsStorageLoaded)
            {
                yield return null;
            }

            equipHud.Init(NewStorageManager.Instance.EquipmentStorage);
            inventoryHud.Init(NewStorageManager.Instance.PlayerInventory);
        }
    }
}
