using UnityEngine;
using UnityEngine.UIElements;

namespace FootballChairman.UI
{
    /// <summary>Shows one screen at a time inside the part of the display clear of notches and gesture bars.</summary>
    public sealed class Navigator
    {
        private readonly VisualElement _root, _safe;
        private Rect _lastSafeArea;

        public Navigator(VisualElement root)
        {
            _root = root;
            _root.AddToClassList("app");
            _safe = new VisualElement();
            _safe.AddToClassList("safe-area");
            _root.Add(_safe);
            _root.RegisterCallback<GeometryChangedEvent>(_ => FitSafeArea());
        }

        public void Show(VisualElement screen)
        {
            _safe.Clear();
            screen.AddToClassList("screen");
            _safe.Add(screen);
        }

        private void FitSafeArea()
        {
            var area = Screen.safeArea;
            if (area == _lastSafeArea || Screen.width == 0 || Screen.height == 0) return;
            _lastSafeArea = area;
            // Percentages of the panel; Screen's origin is bottom-left.
            float w = _root.resolvedStyle.width, h = _root.resolvedStyle.height;
            _safe.style.paddingLeft = w * area.xMin / Screen.width;
            _safe.style.paddingRight = w * (Screen.width - area.xMax) / Screen.width;
            _safe.style.paddingBottom = h * area.yMin / Screen.height;
            _safe.style.paddingTop = h * (Screen.height - area.yMax) / Screen.height;
        }
    }
}
