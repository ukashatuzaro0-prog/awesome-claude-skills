using System.Linq;
using FootballChairman.App;
using UnityEngine.UIElements;

namespace FootballChairman.UI
{
    internal sealed class SquadSection : VisualElement
    {
        public SquadSection(ClubView v)
        {
            var scroll = Widgets.Scroll();
            Add(scroll);
            foreach (var group in v.Squad().GroupBy(p => p.Position))
            {
                var card = Widgets.Card(group.Key + "s");
                card.Add(Widgets.TableRow("table-head", ("Name", "cell-wide"), ("Age", "cell-tiny"), ("Ability", "cell-small"), ("Wage/wk", "cell-small"), ("Until", "cell-small")));
                foreach (var p in group)
                    card.Add(Widgets.TableRow(null, (p.Name, "cell-wide"), (p.Age.ToString(), "cell-tiny"), (p.Ability.ToString(), "cell-small"),
                        (MoneyText.Short(p.WeeklyWage, v.CurrencyCode), "cell-small"), (p.ContractEndYear.ToString(), "cell-small")));
                scroll.Add(card);
            }
        }
    }

    internal sealed class BoardroomSection : VisualElement
    {
        public BoardroomSection(ClubView v)
        {
            var scroll = Widgets.Scroll();
            Add(scroll);

            var owners = Widgets.Card("Ownership");
            foreach (var o in v.Owners) owners.Add(Widgets.Row(o.OwnerName, (o.ShareBasisPoints / 100m).ToString("0.##") + "%"));
            owners.Add(Widgets.Row("Your personal funds", MoneyText.Short(v.PersonalFunds, v.CurrencyCode)));
            owners.Add(Widgets.Row("League target", "Finish " + v.Club.TargetPosition + " or higher"));
            scroll.Add(owners);

            var staff = Widgets.Card("Manager and executives");
            staff.Add(Widgets.TableRow("table-head", ("Name", "cell-wide"), ("Role", "cell-wide"), ("Rating", "cell-small")));
            foreach (var s in v.Staff())
                staff.Add(Widgets.TableRow(null, (s.Name, "cell-wide"), (s.Role, "cell-wide"), (s.Rating.ToString(), "cell-small")));
            scroll.Add(staff);
        }
    }
}
