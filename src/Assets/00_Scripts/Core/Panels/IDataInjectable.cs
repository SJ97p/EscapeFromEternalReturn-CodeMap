using UnityEngine;

namespace HBDinosaur_ER_Project.StorageSystem
{
    /// <summary>화면 창을 열 때 보여 줄 데이터를 넘겨받는 방법을 정한다.</summary>
    public interface IDataInjectable<T>
    {
        /// <summary>창이 보여 줄 데이터를 넘겨 화면에 반영하게 한다.</summary>
        void InjectData(T storage);
    }
}
