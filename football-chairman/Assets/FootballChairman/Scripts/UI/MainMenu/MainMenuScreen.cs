using System;
using FootballChairman.App;
using UnityEngine;
using UnityEngine.UIElements;

namespace FootballChairman.UI
{
    internal sealed class MainMenuScreen : VisualElement
    {
        public MainMenuScreen(Navigator navigator, CareerService careers, string message = null)
        {
            var scroll = Widgets.Scroll();
            Add(scroll);
            scroll.Add(Widgets.Text("FOOTBALL CHAIRMAN", "title"));
            scroll.Add(Widgets.Text("Own the club. Set the direction. Live with the results.", "subtitle"));

            var notice = Widgets.Text(message ?? "", "notice");
            notice.style.display = message == null ? DisplayStyle.None : DisplayStyle.Flex;
            scroll.Add(notice);

            scroll.Add(Widgets.Card("New career",
                Widgets.Button("Create a new club", () => navigator.Show(new CreateClubScreen(navigator, careers)), "button-primary"),
                Widgets.Button("Buy an existing club", () => navigator.Show(new BuyClubScreen(navigator, careers)))));

            var saves = Widgets.Card("Continue");
            scroll.Add(saves);
            var list = careers.SavedCareers();
            if (list.Count == 0) saves.Add(Widgets.Text("Careers you start will appear here.", "muted"));
            foreach (var c in list)
            {
                var row = new VisualElement().With("save-row");
                var text = new VisualElement().With("save-text");
                text.Add(Widgets.Text(c.ClubName, "strong"));
                text.Add(Widgets.Text($"{c.CareerName} · {Dates.Long(c.GameDate)}", "muted"));
                row.Add(text);
                row.Add(Widgets.Button("Load", () =>
                {
                    try
                    {
                        careers.Load(c.CareerId);
                        navigator.Show(new ClubScreen(navigator, careers));
                    }
                    catch (Exception e)
                    {
                        Debug.LogException(e);
                        notice.text = "That career could not be loaded. " + e.Message;
                        notice.style.display = DisplayStyle.Flex;
                    }
                }));
                saves.Add(row);
            }
        }
    }

    /// <summary>Shown when the game cannot start.</summary>
    internal sealed class ProblemScreen : VisualElement
    {
        public ProblemScreen(string message)
        {
            Add(Widgets.Text("FOOTBALL CHAIRMAN", "title"));
            Add(Widgets.Card("The game could not start", Widgets.Text(message)));
        }
    }

    internal static class Dates
    {
        private static readonly string[] Months = { "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec" };
        public static string Long(Core.GameDate d) => $"{d.Day} {Months[d.Month - 1]} {d.Year}";
    }
}
