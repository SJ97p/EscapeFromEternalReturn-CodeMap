using HBDinosaur_ER_Project.StorageSystem;

namespace HBDinosaur_ER_Project.InventoryRewrite
{
    /// <summary>열어 본 상자의 보관함을 공통 보관함 방식으로 다룬다.</summary>
    public class TargetInventoryContainerAdapter : StorageItemContainer
    {
        public override ItemContainerType ContainerType => ItemContainerType.Loot;

        public TargetInventoryContainerAdapter(Storage storage) : base(storage)
        {
        }
    }
}
