namespace HBDinosaur_ER_Project.SceneSystem
{
    /// <summary>씬에 들어올 때 이전 씬과 함께 넘긴 값을 담는다.</summary>
    public class SceneEnterContext
    {
        public GameScene PreviousScene { get; set; }
        public object Payload { get; set; }

        /// <summary>넘어온 값이 원하는 형식이면 꺼내 주고 true를 준다.</summary>
        public bool TryGetPayload<T>(out T payload)
        {
            if (Payload is T value)
            {
                payload = value;
                return true;
            }

            payload = default;
            return false;
        }
    }
}
