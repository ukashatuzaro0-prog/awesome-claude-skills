using System;
using System.IO;
using FootballChairman.App;
using FootballChairman.Infrastructure;
using UnityEngine;
using UnityEngine.UIElements;

namespace FootballChairman.UI
{
    /// <summary>
    /// Starts the game in whatever scene is open, so nothing needs wiring up in the editor. The only
    /// MonoBehaviour: it owns the panel, the services and the app's lifecycle events.
    /// </summary>
    public sealed class GameBootstrap : MonoBehaviour
    {
        private const string Folder = "FootballChairman/";
        private CareerService _careers;
        private Navigator _navigator;

        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
        private static void Launch()
        {
            var go = new GameObject("Football Chairman");
            DontDestroyOnLoad(go);
            go.AddComponent<GameBootstrap>();
        }

        private void Awake()
        {
            // Nothing animates between touches, so a lower rate would do, but scrolling should feel smooth.
            UnityEngine.Application.targetFrameRate = 60;

            var panel = ScriptableObject.CreateInstance<PanelSettings>();
            panel.themeStyleSheet = Resources.Load<ThemeStyleSheet>(Folder + "Theme");
            panel.scaleMode = PanelScaleMode.ScaleWithScreenSize;
            panel.referenceResolution = new Vector2Int(412, 892);
            panel.screenMatchMode = PanelScreenMatchMode.MatchWidthOrHeight;
            panel.match = 0; // fit the width; tall and short phones simply scroll more or less

            var document = gameObject.AddComponent<UIDocument>();
            document.panelSettings = panel;
            var root = document.rootVisualElement;
            root.styleSheets.Add(Resources.Load<StyleSheet>(Folder + "Chairman"));

            _navigator = new Navigator(root);
            try
            {
                string saves = Path.Combine(UnityEngine.Application.persistentDataPath, "careers.db");
                _careers = new CareerService(saves, Resources.Load<TextAsset>(Folder + "world").text);
                _navigator.Show(new MainMenuScreen(_navigator, _careers, WelcomeMessage(_careers.SaveFileStatus)));
            }
            catch (Exception e)
            {
                Debug.LogException(e);
                _navigator.Show(new ProblemScreen(e is NotSupportedException ? e.Message : "Your saves could not be opened. " + e.Message));
            }
        }

        private static string WelcomeMessage(OpenResult result)
        {
            switch (result)
            {
                case OpenResult.RestoredFromBackup: return "Your save file was damaged, so the last backup has been restored.";
                case OpenResult.StartedAfresh: return "Your save file was damaged and could not be recovered. A copy has been kept.";
                default: return null;
            }
        }

        // Mobile systems may end a paused app without any further warning.
        private void OnApplicationPause(bool paused) { if (paused) SaveQuietly(); }
        private void OnApplicationQuit() => SaveQuietly();

        private void SaveQuietly()
        {
            try { _careers?.SaveOnInterruption(DateTime.UtcNow); }
            catch (Exception e) { Debug.LogException(e); }
        }

        private void OnDestroy() => _careers?.Dispose();
    }
}
