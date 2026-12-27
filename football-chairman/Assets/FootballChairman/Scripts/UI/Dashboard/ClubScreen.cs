using System;
using System.Collections.Generic;
using FootballChairman.App;
using UnityEngine;
using UnityEngine.UIElements;

namespace FootballChairman.UI
{
    /// <summary>The frame around the chairman's screens: club header, the chosen section and the bottom bar.</summary>
    internal sealed class ClubScreen : VisualElement
    {
        private readonly ClubView _view;
        private readonly VisualElement _content = new VisualElement().With("content");
        private readonly List<Button> _tabs = new List<Button>();

        public ClubScreen(Navigator navigator, CareerService careers)
        {
            _view = new ClubView(careers.Current);
            var club = _view.Club;

            var header = new VisualElement().With("header");
            header.Add(Widgets.ClubBadge(club.ShortName, club.PrimaryColour, club.SecondaryColour, club.Badge));
            var names = new VisualElement().With("header-names");
            names.Add(Widgets.Text(club.Name, "header-title"));
            names.Add(Widgets.Text($"{Dates.Long(_view.Today)} · {_view.Division.Name}", "muted"));
            header.Add(names);
            Add(header);

            var status = Widgets.Text("", "status");
            bool Save()
            {
                try { careers.Save(DateTime.UtcNow); status.text = "Career saved."; return true; }
                catch (Exception e)
                {
                    Debug.LogException(e);
                    status.text = "Not saved: " + e.Message;
                    return false;
                }
            }
            var actions = new VisualElement().With("actions");
            actions.Add(status);
            actions.Add(Widgets.Button("Save", () => Save(), "button-quiet"));
            actions.Add(Widgets.Button("Exit", () =>
            {
                if (!Save()) return; // never leave with unsaved progress
                careers.Close();
                navigator.Show(new MainMenuScreen(navigator, careers));
            }, "button-quiet"));
            Add(actions);

            Add(_content);
            var bar = new VisualElement().With("tab-bar");
            Add(bar);
            Tab(bar, "Dashboard", () => new DashboardSection(_view));
            Tab(bar, "Finances", () => new FinanceSection(_view));
            Tab(bar, "Squad", () => new SquadSection(_view));
            Tab(bar, "Boardroom", () => new BoardroomSection(_view));
            Open(_tabs[0], new DashboardSection(_view));
        }

        private void Tab(VisualElement bar, string name, Func<VisualElement> section)
        {
            Button tab = null;
            tab = new Button(() => Open(tab, section())) { text = name }.With("tab");
            _tabs.Add(tab);
            bar.Add(tab);
        }

        private void Open(Button tab, VisualElement section)
        {
            foreach (var t in _tabs) t.EnableInClassList("tab-active", t == tab);
            _content.Clear();
            _content.Add(section.With("section"));
        }
    }
}
