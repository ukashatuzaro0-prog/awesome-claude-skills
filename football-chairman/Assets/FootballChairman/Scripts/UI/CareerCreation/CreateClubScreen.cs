using System;
using System.Linq;
using FootballChairman.App;
using FootballChairman.Domain.Clubs;
using UnityEngine;
using UnityEngine.UIElements;

namespace FootballChairman.UI
{
    internal sealed class CreateClubScreen : VisualElement
    {
        public CreateClubScreen(Navigator navigator, CareerService careers)
        {
            var data = careers.Data;
            var service = new ClubCreationService(data);
            Add(Widgets.Header("Create a club", () => navigator.Show(new MainMenuScreen(navigator, careers))));
            var scroll = Widgets.Scroll();
            Add(scroll);

            var career = new CareerDetailsForm(data, "InitialCapital", "Starting capital");
            scroll.Add(Widgets.Card("You", career));

            var identity = new Form();
            var name = identity.TextInput("Name", "Club name", 40);
            var shortName = identity.TextInput("ShortName", "Short name (2-4 letters)", 4);
            var nickname = identity.TextInput("Nickname", "Nickname", 30);
            var city = identity.TextInput("City", "City", 40);
            var stadium = identity.TextInput("StadiumName", "Stadium name", 40);
            scroll.Add(Widgets.Card("Club", identity));

            var look = new Form();
            var colours = data.Colours.Select(c => (ColourName(c), c)).ToList();
            var primary = look.Choose("PrimaryColour", "Main colour", colours);
            var secondary = look.Choose("SecondaryColour", "Second colour", Enumerable.Reverse(colours));
            var badge = look.Choose("Badge", "Badge", ClubStyle.Badges.Select(b => (b, b)));
            var home = look.Choose("HomeKit", "Home kit", ClubStyle.Kits.Select(k => (k, k)));
            var away = look.Choose("AwayKit", "Away kit", ClubStyle.Kits.Select(k => (k, k)));
            var preview = new VisualElement().With("badge-preview");
            void Preview()
            {
                preview.Clear();
                string text = string.IsNullOrWhiteSpace(shortName.value) ? "FC" : shortName.value.Trim().ToUpperInvariant();
                preview.Add(Widgets.ClubBadge(text, primary.Selected, secondary.Selected, badge.Selected));
            }
            foreach (var input in new BaseField<string>[] { shortName, primary, secondary, badge }) input.RegisterValueChangedCallback(_ => Preview());
            Preview();
            scroll.Add(Widgets.Card("Colours and badge", preview, look));

            var start = new Form();
            var country = start.Choose("Country", "Country", new[] { (data.Country, data.Country) });
            var division = start.Choose("DivisionLevel", "Starting division",
                data.Divisions().OrderByDescending(d => d.Level).Select(d => ($"{d.Name} (from {MoneyText.Short(d.MinimumCapital, "").Trim()})", d.Level)));
            var structure = start.Choose("Ownership", "Ownership", new[]
            {
                ("Sole owner (100%)", OwnershipStructure.SoleOwner),
                ("With an investor (75%)", OwnershipStructure.MajorityWithInvestor),
                ("With a supporters' trust (51%)", OwnershipStructure.MajorityWithSupporters)
            });
            var ambition = start.Choose("Ambition", "First-season ambition", new[]
            {
                ("Mid-table", ClubAmbition.MidTable), ("Avoid relegation", ClubAmbition.AvoidRelegation),
                ("Promotion", ClubAmbition.Promotion), ("Win the league", ClubAmbition.WinTheLeague)
            });
            scroll.Add(Widgets.Card("Where you begin", start));

            var problem = Widgets.Text("", "field-error");
            scroll.Add(problem);
            scroll.Add(Widgets.Button("Found the club", () =>
            {
                var request = new NewClubRequest
                {
                    Career = career.Details, InitialCapital = career.Budget, Name = name.value, ShortName = shortName.value,
                    Nickname = nickname.value, City = city.value, StadiumName = stadium.value, Country = country.Selected,
                    PrimaryColour = primary.Selected, SecondaryColour = secondary.Selected, Badge = badge.Selected,
                    HomeKit = home.Selected, AwayKit = away.Selected, DivisionLevel = division.Selected,
                    Ownership = structure.Selected, Ambition = ambition.Selected
                };
                var errors = service.Validate(request);
                var rest = start.ShowErrors(look.ShowErrors(identity.ShowErrors(career.Form.ShowErrors(errors))));
                problem.text = errors.Count == 0 ? "" : rest.Count > 0 ? string.Join("\n", rest) : "Check the highlighted answers above.";
                if (errors.Count > 0) return;
                try
                {
                    careers.Begin(service.Create(request), DateTime.UtcNow);
                    navigator.Show(new ClubScreen(navigator, careers));
                }
                catch (Exception e)
                {
                    Debug.LogException(e);
                    problem.text = "The career could not be saved. " + e.Message;
                }
            }, "button-primary"));
        }

        private static string ColourName(string hex)
        {
            switch (hex)
            {
                case "#C8102E": return "Red";
                case "#1D4ED8": return "Blue";
                case "#0B6E4F": return "Green";
                case "#F59E0B": return "Amber";
                case "#7C2D92": return "Purple";
                case "#0F172A": return "Black";
                case "#E05A00": return "Orange";
                case "#0E7490": return "Teal";
                case "#8B1E3F": return "Claret";
                case "#FFFFFF": return "White";
                default: return hex;
            }
        }
    }
}
