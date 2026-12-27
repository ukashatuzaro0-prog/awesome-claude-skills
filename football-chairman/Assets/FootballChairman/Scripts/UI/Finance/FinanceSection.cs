using System.Linq;
using FootballChairman.App;
using FootballChairman.Core;
using FootballChairman.Domain.Finance;
using UnityEngine.UIElements;

namespace FootballChairman.UI
{
    internal sealed class FinanceSection : VisualElement
    {
        public FinanceSection(ClubView v)
        {
            var scroll = Widgets.Scroll();
            Add(scroll);
            string cur = v.CurrencyCode;

            scroll.Add(Widgets.Card("Position today",
                Widgets.Row("Cash", MoneyText.Full(v.Club.Cash, cur)), Widgets.Row("Debt", MoneyText.Full(v.Club.Debt, cur)),
                Widgets.Row("Net assets", MoneyText.Full(v.NetAssets, cur), v.NetAssets < Money.Zero ? "bad" : null)));

            scroll.Add(Widgets.Card("Season estimate",
                Widgets.Row("Revenue", MoneyText.Short(v.ProjectedRevenue, cur)), Widgets.Row("Expenditure", MoneyText.Short(v.ProjectedExpenses, cur)),
                Widgets.Row("of which wages", MoneyText.Short(v.WageCommitment, cur)), Widgets.ResultRow("Result", v.ProjectedResult, cur)));

            var history = Widgets.Card("Recent transactions");
            foreach (var entry in v.RecentTransactions)
            {
                var cash = entry.Lines.Where(l => l.Account == Account.Cash).Aggregate(Money.Zero, (sum, l) => sum + l.Amount);
                history.Add(Widgets.Row($"{Dates.Long(entry.Date)}  {entry.Description}", MoneyText.Short(cash, cur), cash < Money.Zero ? "bad" : "good"));
            }
            scroll.Add(history);
        }
    }
}
