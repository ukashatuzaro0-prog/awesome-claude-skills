using System.IO;
using UnityEditor;
using UnityEditor.Build;
using UnityEditor.SceneManagement;
using UnityEngine;

namespace FootballChairman.EditorTools
{
    /// <summary>Run once from the menu after first opening the project. Safe to run again.</summary>
    public static class ProjectSetup
    {
        private const string ScenePath = "Assets/FootballChairman/Scenes/Main.unity";

        [MenuItem("Football Chairman/Set Up Project")]
        public static void Run()
        {
            PlayerSettings.productName = "Football Chairman";
            PlayerSettings.defaultInterfaceOrientation = UIOrientation.Portrait;
            foreach (var target in new[] { NamedBuildTarget.Android, NamedBuildTarget.iOS })
            {
                PlayerSettings.SetApplicationIdentifier(target, "com.footballchairman.game");
                PlayerSettings.SetScriptingBackend(target, ScriptingImplementation.IL2CPP);
            }
            PlayerSettings.Android.targetArchitectures = AndroidArchitecture.ARM64 | AndroidArchitecture.ARMv7;

            ConfigureAndroidLibrary("arm64-v8a", "ARM64");
            ConfigureAndroidLibrary("armeabi-v7a", "ARMv7");

            // The game builds its own interface at start-up, so the scene only needs a camera to clear the screen.
            if (!File.Exists(ScenePath))
            {
                Directory.CreateDirectory(Path.GetDirectoryName(ScenePath));
                var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
                var camera = new GameObject("Camera").AddComponent<Camera>();
                camera.clearFlags = CameraClearFlags.SolidColor;
                camera.backgroundColor = new Color32(11, 20, 36, 255);
                EditorSceneManager.SaveScene(scene, ScenePath);
            }
            EditorBuildSettings.scenes = new[] { new EditorBuildSettingsScene(ScenePath, true) };
            AssetDatabase.SaveAssets();
            Debug.Log("Football Chairman is set up. Open " + ScenePath + " and press Play.");
        }

        private static void ConfigureAndroidLibrary(string abi, string cpu)
        {
            string path = "Assets/Plugins/Android/libs/" + abi + "/libe_sqlite3.so";
            if (!(AssetImporter.GetAtPath(path) is PluginImporter plugin))
            {
                Debug.LogError(path + " is missing. Run tools/fetch-sqlite.sh, then this command again.");
                return;
            }
            plugin.SetCompatibleWithAnyPlatform(false);
            plugin.SetCompatibleWithEditor(false);
            plugin.SetCompatibleWithPlatform(BuildTarget.Android, true);
            plugin.SetPlatformData(BuildTarget.Android, "CPU", cpu);
            plugin.SaveAndReimport();
        }
    }
}
