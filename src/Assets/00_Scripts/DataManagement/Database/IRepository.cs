using System.Collections.Generic;
using HBDinosaur_ER_Project.ItemData;
using HBDinosaur_ER_Project.ItemData;

namespace HBDinosaur_ER_Project.Database
{
    /// <summary>읽기와 쓰기를 모두 하는 저장소의 동작을 합쳐 정한다.</summary>
    public interface IRepository<T> : IReadOnlyRepository<T>, IWriteRepository<T>
    {
    }
}
