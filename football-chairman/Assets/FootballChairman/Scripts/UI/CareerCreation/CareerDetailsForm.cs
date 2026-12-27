using System;
using System.Linq;
using FootballChairman.App;
using FootballChairman.Core;
using FootballChairman.Infrastructure;
using UnityEngine.UIElements;

namespace FootballChairman.UI
{
    /// <summary>The questions both routes ask: who you are, and how much money you start with.</summary>
    internal sealed class CareerDetailsForm : VisualElement
    {
        // Chosen once per visit, so correcting a typo does not change the world.
        private readonly long _seed = BitConverter.ToInt64(Guid.NewGuid().ToByteArray(), 0);
        private readonly TextField _career, _chairman;
        private readonly Choice<string> _currency;
        private readonly Choice<Money> _budget;
        public readonly Form Form = new Form();

        public CareerDetailsForm(WorldData data, string budgetField, string budgetLabel)
        {
            Add(Form);
            _career = Form.TextInput("CareerName", "Career name", 40);
            _career.value = "My career";
            _chairman = Form.TextInput("ChairmanName", "Your name", 40);
            _currency = Form.Choose("CurrencyCode", "Currency", data.Currencies.Select(c => ($"{c} ({MoneyText.Symbol(c)})", c)));
            _budget = Form.Choose(budgetField, budgetLabel, data.StartingBudgets.Select(b => (MoneyText.Short(b, "").Trim(), b)));
        }

        public Money Budget => _budget.Selected;
        public CareerDetails Details => new CareerDetails
        {
            CareerName = _career.value, ChairmanName = _chairman.value, CurrencyCode = _currency.Selected, Seed = _seed
        };
    }
}
