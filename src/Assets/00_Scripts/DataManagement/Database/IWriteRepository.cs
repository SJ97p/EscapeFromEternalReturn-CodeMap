using HBDinosaur_ER_Project;
using UnityEngine;

namespace HBDinosaur_ER_Project.Database
{
    /// <summary>데이터를 추가, 수정, 삭제하는 저장소의 동작을 정한다.</summary>
    public interface IWriteRepository<T>
    {
        /// <summary>새 데이터를 저장소에 추가한다.</summary>
        void Add(T entity);
        /// <summary>저장된 데이터를 넘긴 내용으로 고친다.</summary>
        void Update(T entity);
        /// <summary>번호에 해당하는 데이터를 지운다.</summary>
        void Delete(int id);
    }
}
