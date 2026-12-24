using System;

namespace HBDinosaur_ER_Project.SceneSystem
{
    /// <summary>씬 종류와 빌드에 든 씬 이름을 잇는 하나뿐인 표다.</summary>
    public static class GameSceneTable
    {
        // 빌드에 없는 씬(Result)은 줄을 두지 않아 전환과 판정에서 막는다.
        private static readonly (GameScene Scene, string Name)[] Rows =
        {
            (GameScene.BootStrap, "Bootstrap"),
            (GameScene.Title, "Title"),
            (GameScene.Lobby, "Lobby"),
            (GameScene.InGame, "InGame"),
        };

        /// <summary>씬 종류의 씬 이름을 주고, 표에 없는 종류면 false를 준다.</summary>
        public static bool TryGetName(GameScene scene, out string name)
        {
            foreach (var row in Rows)
            {
                if (row.Scene != scene)
                    continue;

                name = row.Name;
                return true;
            }

            name = null;
            return false;
        }

        /// <summary>씬 이름의 씬 종류를 대소문자 구분 없이 찾아 주고, 표에 없는 이름이면 false를 준다.</summary>
        public static bool TryGetScene(string name, out GameScene scene)
        {
            foreach (var row in Rows)
            {
                if (!string.Equals(row.Name, name, StringComparison.OrdinalIgnoreCase))
                    continue;

                scene = row.Scene;
                return true;
            }

            scene = default;
            return false;
        }
    }
}
