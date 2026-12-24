using HBDinosaur_ER_Project.InventoryRewrite;

namespace HBDinosaur_ER_Project.StorageSystem
{
    /// <summary>창고를 공통 보관함 방식으로 다룬다.</summary>
    public class StorageContainerAdapter : StorageItemContainer
    {
        public override ItemContainerType ContainerType => ItemContainerType.Storage;

        public StorageContainerAdapter(Storage storage) : base(storage)
        {
        }
    }
}
