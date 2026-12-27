using System;
using System.Collections.Generic;
using System.Linq;
using FootballChairman.App;
using FootballChairman.Core;
using UnityEngine;
using UnityEngine.UIElements;

namespace FootballChairman.UI
{
    /// <summary>Three steps: your details, the list of clubs, then one club's accounts and your offer.</summary>
    internal sealed class BuyClubScreen : VisualElement
    {
        private readonly Navigator _navigator;
        private readonly CareerService _careers;
        private readonly CareerDetailsForm _details;
        private AcquisitionService _search;
        private string _currency;

        public BuyClubScreen(Navigator navigator, CareerService careers)
        {
            _navigator = navigator;
            _careers = careers;
            _details = new CareerDetailsForm(careers.Data, "Budget", "Money available");
            ShowDetails();
        }

        private ScrollView Page(string title, Action back)
        {
            Clear();
            Add(Widgets.Header(title, back));
            var scroll = Widgets.Scroll();
            Add(scroll);
            return scroll;
        }

        private void ShowDetails()
        {
            var page = Page("Buy a club", () => _navigator.Show(new MainMenuScreen(_navigator, _careers)));
            page.Add(Widgets.Card("You", _details));
            page.Add(Widgets.Button("See clubs", () =>
            {
                var errors = AcquisitionService.ValidateStart(_careers.Data, _details.Details, _details.Budget);
                _details.Form.ShowErrors(errors);
                if (errors.Count > 0) return;
                _currency = _details.Details.CurrencyCode;
                _search = new AcquisitionService(_careers.Data, _details.Details, _details.Budget);
                ShowCatalogue();
            }, "button-primary"));
        }

        private void ShowCatalogue()
        {
            if (_purchased != null) // a club was bought but could not be saved, and the player has given up on it
            {
                _navigator.Show(new MainMenuScreen(_navigator, _careers));
                return;
            }
            var page = Page("Clubs", ShowDetails);
            page.Add(Widgets.Text($"You have {Short(_search.Budget)}. Tap a club to see its accounts.", "muted"));
            var clubs = _search.Catalogue();
            if (!clubs.Any(CanControl)) page.Add(Widgets.Text("No club is within reach on this budget. Go back to choose a larger one.", "notice"));
            foreach (var division in clubs.GroupBy(c => c.DivisionName))
            {
                var card = Widgets.Card(division.Key);
                foreach (var club in division.OrderBy(c => c.Valuation))
                {
                    var row = new Button(() => ShowClub(club.ClubId, club.Valuation)).With("club-row");
                    row.Add(Widgets.Text(club.Name, "strong"));
                    row.Add(Widgets.Text(Short(club.Valuation), CanControl(club) ? "good" : "muted"));
                    card.Add(row);
                }
                page.Add(card);
            }
        }

        private void ShowClub(int clubId, Money startingPrice)
        {
            var c = _search.Profile(clubId);
            var page = Page(c.Name, ShowCatalogue);
            page.Add(Widgets.Card("Assessment", Widgets.Text(c.Assessment)));
            page.Add(Widgets.Card("Finances",
                Widgets.Row("Valuation", Short(c.Valuation)), Widgets.Row("Outstanding debt", Short(c.Debt), c.Debt.IsPositive ? "bad" : null),
                Widgets.Row("Cash", Short(c.Cash)), Widgets.Row("Annual revenue (est.)", Short(c.AnnualRevenue)),
                Widgets.Row("Annual expenses (est.)", Short(c.AnnualExpenses)), Widgets.ResultRow("Expected result", c.ProjectedResult, _currency)));
            page.Add(Widgets.Card("Club",
                Widgets.Row("Division", c.DivisionName), Widgets.Row("Expected finish", "Around " + Ordinal(c.TargetPosition)),
                Widgets.Row("Stadium", $"{c.StadiumName}, {c.StadiumCapacity:N0}"), Widgets.Row("Stadium condition", c.StadiumCondition + "%"),
                Widgets.Row("Supporter satisfaction", c.SupporterSatisfaction + "%"), Widgets.Row("Reputation", c.Reputation + "/100"),
                Widgets.Row("Squad", $"{c.SquadSize} players, average {c.AverageAbility}")));

            var form = new Form();
            var share = form.Choose("Share", "Share to buy", new[] { ("100%", 10000), ("75%", 7500), ("60%", 6000), ("51%", 5100) });
            var price = form.TextInput("Price", "Your offer", 16);
            void Suggest(Money whole) => price.value = Typed(whole * share.Selected / 10000);
            Suggest(startingPrice);
            share.RegisterValueChangedCallback(_ => Suggest(c.Valuation));

            var reply = Widgets.Text("", "notice");
            reply.style.display = DisplayStyle.None;
            Button offer = null, complete = null;
            complete = Widgets.Button("Complete the purchase", Complete, "button-primary");
            complete.style.display = DisplayStyle.None;
            offer = Widgets.Button("Make offer", () =>
            {
                complete.style.display = DisplayStyle.None;
                var errors = MoneyText.TryParse(price.value, out var amount)
                    ? _search.ValidateOffer(share.Selected, amount)
                    : new[] { new InputError("Price", "Enter an amount, such as 12,500,000 or 12.5m.") };
                form.ShowErrors(errors);
                if (errors.Count > 0) { reply.style.display = DisplayStyle.None; return; }

                var response = _search.MakeOffer(clubId, share.Selected, amount);
                reply.style.display = DisplayStyle.Flex;
                switch (response.Outcome)
                {
                    case OfferOutcome.Accepted:
                        reply.text = $"{c.OwnerName} accepts {Short(response.Price)}. The club's debts come with it.";
                        complete.style.display = DisplayStyle.Flex;
                        break;
                    case OfferOutcome.Countered:
                        reply.text = $"{c.OwnerName} wants {Short(response.Price)}.";
                        if (response.Price <= _search.Budget) price.value = Typed(response.Price);
                        break;
                    case OfferOutcome.Rejected:
                        reply.text = $"{c.OwnerName} rejects the offer as far too low.";
                        break;
                    default:
                        reply.text = $"{c.OwnerName} has ended talks and will not sell to you.";
                        offer.SetEnabled(false);
                        break;
                }
            });
            page.Add(Widgets.Card("Make an offer", Widgets.Text($"You have {Short(_search.Budget)}.", "muted"), form, reply, offer, complete));

            void Complete()
            {
                complete.SetEnabled(false);
                try
                {
                    _purchased = _purchased ?? _search.Complete();
                    _careers.Begin(_purchased, DateTime.UtcNow);
                    _navigator.Show(new ClubScreen(_navigator, _careers));
                }
                catch (Exception e)
                {
                    // The purchase stands; only saving failed, so pressing the button again retries the save.
                    Debug.LogException(e);
                    reply.text = "The career could not be saved. " + e.Message;
                    offer.SetEnabled(false);
                    complete.SetEnabled(true);
                }
            }
        }

        private GameSession _purchased;

        private bool CanControl(AcquisitionProfile club) =>
            club.Valuation * AcquisitionService.MinimumControllingShare / 10000 <= _search.Budget;

        private string Short(Money m) => MoneyText.Short(m, _currency);

        /// <summary>Rounded up, so accepting a counter-offer never falls a penny short.</summary>
        private static string Typed(Money m) => ((m.Minor + 99) / 100).ToString("N0", System.Globalization.CultureInfo.InvariantCulture);

        private static string Ordinal(int n) => n + (n % 100 >= 11 && n % 100 <= 13 ? "th" : n % 10 == 1 ? "st" : n % 10 == 2 ? "nd" : n % 10 == 3 ? "rd" : "th");
    }
}
