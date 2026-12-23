using System.Collections.Generic;

namespace HBDinosaur_ER_Project.Database
{
    /// <summary>데이터를 전부 또는 번호로 읽는 저장소의 동작을 정한다.</summary>
    public interface IReadOnlyRepository<T>
    {
        /// <summary>저장된 데이터를 전부 준다.</summary>
        IEnumerable<T> GetAll();
        /// <summary>번호에 해당하는 데이터 하나를 준다.</summary>
        T GetById(int id);
    }
}
