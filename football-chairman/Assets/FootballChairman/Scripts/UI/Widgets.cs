using System;
using System.Collections.Generic;
using System.Linq;
using FootballChairman.App;
using FootballChairman.Core;
using UnityEngine;
using UnityEngine.UIElements;

namespace FootballChairman.UI
{
    /// <summary>Building blocks shared by the screens. Appearance lives in Chairman.uss.</summary>
    internal static class Widgets
    {
        public static T With<T>(this T element, params string[] classes) where T : VisualElement
        {
            foreach (string c in classes) element.AddToClassList(c);
            return element;
        }

        public static Label Text(string text, params string[] classes) => new Label(text).With(classes);
        public static Button Button(string text, Action onClick, params string[] classes) => new Button(onClick) { text = text }.With("button").With(classes);

        public static VisualElement Card(string title, params VisualElement[] content)
        {
            var card = new VisualElement().With("card");
            if (title != null) card.Add(Text(title, "card-title"));
            foreach (var c in content) card.Add(c);
            return card;
        }

        public static VisualElement Row(string label, string value, string valueClass = null)
        {
            var row = new VisualElement().With("row");
            row.Add(Text(label, "row-label"));
            var v = Text(value, "row-value");
            if (valueClass != null) v.AddToClassList(valueClass);
            row.Add(v);
            return row;
        }

        /// <summary>A result: green with a plus when positive, red with a minus when negative.</summary>
        public static VisualElement ResultRow(string label, Money m, string currency) =>
            Row(label, (m.IsPositive ? "+" : "") + MoneyText.Short(m, currency), m < Money.Zero ? "bad" : "good");

        public static VisualElement TableRow(string rowClass, params (string Text, string Class)[] cells)
        {
            var row = new VisualElement().With("table-row");
            if (rowClass != null) row.AddToClassList(rowClass);
            foreach (var cell in cells) row.Add(Text(cell.Text, "cell", cell.Class));
            return row;
        }

        public static VisualElement Header(string title, Action onBack)
        {
            var header = new VisualElement().With("header");
            if (onBack != null) header.Add(Button("Back", onBack, "button-quiet"));
            header.Add(Text(title, "header-title"));
            return header;
        }

        public static ScrollView Scroll() => new ScrollView(ScrollViewMode.Vertical).With("scroll");

        public static Color Colour(string hex) => ColorUtility.TryParseHtmlString(hex, out var c) ? c : Color.grey;

        public static VisualElement ClubBadge(string shortName, string primary, string secondary, string shape)
        {
            var back = Colour(primary);
            var badge = Text(shortName, "badge", "badge-" + shape.ToLowerInvariant());
            badge.style.backgroundColor = back;
            var edge = Colour(secondary);
            badge.style.borderTopColor = edge; badge.style.borderBottomColor = edge;
            badge.style.borderLeftColor = edge; badge.style.borderRightColor = edge;
            badge.style.color = back.r * 0.3f + back.g * 0.59f + back.b * 0.11f > 0.55f ? Color.black : Color.white;
            return badge;
        }
    }

    /// <summary>Labelled inputs, each with a place for its own error message.</summary>
    internal sealed class Form : VisualElement
    {
        private readonly Dictionary<string, Label> _errors = new Dictionary<string, Label>();

        public TextField TextInput(string name, string label, int maxLength)
        {
            var field = new TextField { maxLength = maxLength };
            Add(name, label, field);
            return field;
        }

        /// <summary>A drop-down that starts on its first choice.</summary>
        public Choice<T> Choose<T>(string name, string label, IEnumerable<(string Label, T Value)> options)
        {
            var choice = new Choice<T>(options.ToList());
            Add(name, label, choice);
            return choice;
        }

        private void Add(string name, string label, VisualElement input)
        {
            Add(Widgets.Text(label, "field-label"));
            Add(input.With("input"));
            var error = Widgets.Text("", "field-error");
            error.style.display = DisplayStyle.None;
            Add(error);
            _errors[name] = error;
        }

        /// <summary>Shows the errors that belong to this form and returns the rest.</summary>
        public List<InputError> ShowErrors(IEnumerable<InputError> errors)
        {
            foreach (var label in _errors.Values) label.style.display = DisplayStyle.None;
            var others = new List<InputError>();
            foreach (var e in errors)
            {
                if (!_errors.TryGetValue(e.Field, out var label)) { others.Add(e); continue; }
                label.text = e.Message;
                label.style.display = DisplayStyle.Flex;
            }
            return others;
        }
    }

    internal sealed class Choice<T> : DropdownField
    {
        private readonly List<(string Label, T Value)> _options;
        public Choice(List<(string Label, T Value)> options) : base(options.Select(o => o.Label).ToList(), 0) { _options = options; }
        public T Selected => _options[index].Value;
    }
}
