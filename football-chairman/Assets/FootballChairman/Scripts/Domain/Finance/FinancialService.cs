using System;
using System.Collections.Generic;
using FootballChairman.Core;

namespace FootballChairman.Domain.Finance
{
    public sealed class InsufficientFundsException : InvalidOperationException
    {
        public InsufficientFundsException(string message) : base(message) { }
    }

    /// <summary>
    /// The only code that may change a club's money. Every change is a balanced journal entry, and an entry
    /// that would overdraw the bank account is refused before anything is written.
    /// </summary>
    public sealed class FinancialService
    {
        private readonly GameSession _session;
        internal FinancialService(GameSession session) { _session = session; }

        public Money AvailableCash(int clubId) => _session.Clubs[clubId].Cash;
        public Money OutstandingDebt(int clubId) => _session.Clubs[clubId].Debt;
        public bool CanAfford(int clubId, Money amount) => AvailableCash(clubId) >= amount;

        public JournalEntry RecordIncome(int clubId, Account income, Money amount, string description)
        {
            if (!Accounts.IsIncome(income)) throw new ArgumentException($"{income} is not an income account.");
            RequirePositive(amount);
            return Post(clubId, "Income", description, LedgerLine.Debit(Account.Cash, amount), LedgerLine.Credit(income, amount));
        }

        public JournalEntry RecordExpense(int clubId, Account expense, Money amount, string description)
        {
            if (!Accounts.IsExpense(expense)) throw new ArgumentException($"{expense} is not an expense account.");
            RequirePositive(amount);
            return Post(clubId, "Expense", description, LedgerLine.Debit(expense, amount), LedgerLine.Credit(Account.Cash, amount));
        }

        public JournalEntry InjectCapital(int clubId, Money amount, string description)
        {
            RequirePositive(amount);
            return Post(clubId, "Capital", description, LedgerLine.Debit(Account.Cash, amount), LedgerLine.Credit(Account.OwnerEquity, amount));
        }

        /// <summary>Sets up a new club's balance sheet; owners' equity is whatever is left after debts.</summary>
        internal JournalEntry PostOpeningBalances(int clubId, Money cash, Money fixedAssets, Money debt) =>
            Post(clubId, "Opening", "Opening balances",
                LedgerLine.Debit(Account.Cash, cash),
                LedgerLine.Debit(Account.FixedAssets, fixedAssets),
                LedgerLine.Credit(Account.Loans, debt),
                LedgerLine.Credit(Account.OwnerEquity, cash + fixedAssets - debt));

        private JournalEntry Post(int clubId, string type, string description, params LedgerLine[] lines)
        {
            var used = new List<LedgerLine>();
            var total = Money.Zero;
            var cash = Money.Zero;
            foreach (var line in lines)
            {
                if (line.Amount == Money.Zero) continue;
                used.Add(line);
                total += line.Amount;
                if (line.Account == Account.Cash) cash += line.Amount;
            }
            if (total != Money.Zero) throw new InvalidOperationException($"Unbalanced entry '{description}': off by {total}.");

            var club = _session.Clubs[clubId];
            if (cash < Money.Zero && club.Cash + cash < Money.Zero)
                throw new InsufficientFundsException($"{club.Name} has {club.Cash} but '{description}' needs {-cash}.");

            var entry = _session.Journal.Add(new JournalEntry
            {
                ClubId = clubId, SeasonId = _session.SeasonId, Date = _session.Clock.Today,
                Type = type, Description = description, Lines = used.ToArray()
            });
            Apply(entry);
            return entry;
        }

        /// <summary>Also used when loading, so balances are always rebuilt from the ledger itself.</summary>
        internal void Apply(JournalEntry entry)
        {
            var books = _session.Clubs[entry.ClubId].Books;
            foreach (var line in entry.Lines) books.Apply(entry.SeasonId, line.Account, line.Amount);
        }

        private static void RequirePositive(Money amount)
        {
            if (!amount.IsPositive) throw new ArgumentException("The amount must be positive.");
        }
    }
}
