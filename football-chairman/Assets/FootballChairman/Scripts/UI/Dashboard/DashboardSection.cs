using FootballChairman.App;
using UnityEngine.UIElements;

namespace FootballChairman.UI
{
    internal sealed class DashboardSection : VisualElement
    {
        public DashboardSection(ClubView v)
        {
            var scroll = Widgets.Scroll();
            Add(scroll);
            string cur = v.CurrencyCode;

            scroll.Add(Widgets.Card("Finances",
                Widgets.Text(MoneyText.Short(v.Club.Cash, cur), "headline"), Widgets.Text("in the bank", "muted"),
                Widgets.Row("Debt", MoneyText.Short(v.Club.Debt, cur), v.Club.Debt.IsPositive ? "bad" : null),
                Widgets.ResultRow("Expected result this season", v.ProjectedResult, cur),
                Widgets.Row("Club valuation", MoneyText.Short(v.Valuation, cur))));

            scroll.Add(Widgets.Card("Club",
                Widgets.Row("Known as", v.Club.Nickname), Widgets.Row("Reputation", v.Club.Reputation + "/100"),
                Widgets.Row("Supporter satisfaction", v.Club.SupporterSatisfaction + "%")));

            scroll.Add(Widgets.Card("Stadium",
                Widgets.Row("Ground", v.Stadium.Name), Widgets.Row("Capacity", v.Stadium.Capacity.ToString("N0")),
                Widgets.Row("Condition", v.Stadium.Condition + "%"), Widgets.Row("Ticket price", MoneyText.Short(v.Stadium.TicketPrice, cur))));

            var league = Widgets.Card($"{v.Division.Name} {v.SeasonName}");
            if (!v.SeasonHasStarted) league.Add(Widgets.Text("The season has not started. Every club is level.", "muted"));
            league.Add(Widgets.TableRow("table-head", ("", "cell-tiny"), ("Club", "cell-wide"), ("P", "cell-tiny"), ("GD", "cell-tiny"), ("Pts", "cell-tiny")));
            foreach (var l in v.Table())
                league.Add(Widgets.TableRow(l.IsPlayers ? "own-club" : null,
                    (v.SeasonHasStarted ? l.Position.ToString() : "-", "cell-tiny"), (l.Club, "cell-wide"), (l.Played.ToString(), "cell-tiny"),
                    (l.GoalDifference.ToString(), "cell-tiny"), (l.Points.ToString(), "cell-tiny")));
            scroll.Add(league);
        }
    }
}
