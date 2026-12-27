using System;
using System.Collections.Generic;
using FootballChairman.Core;

namespace FootballChairman.Domain.Finance
{
    public enum Account
    {
        // Assets
        Cash, TransferReceivables, PlayerRegistrations, FixedAssets,
        // Liabilities
        Arrears, TransferPayables, OtherPayables, Loans,
        // Equity
        OwnerEquity,
        // Income
        Broadcasting, Sponsorship, Matchday, Merchandise, PrizeMoney, ProfitOnPlayerSales, OtherIncome,
        // Expenditure
        Wages, Severance, StaffCosts, StadiumMaintenance, TrainingFacilities, YouthDevelopment, Travel,
        Insurance, Interest, Tax, PlayerAmortisation, LossOnPlayerSales
    }

    public static class Accounts
    {
        public const int Count = (int)Account.LossOnPlayerSales + 1;
        public static bool IsIncome(Account a) => a >= Account.Broadcasting && a <= Account.OtherIncome;
        public static bool IsExpense(Account a) => a >= Account.Wages;
        public static string TypeOf(Account a) =>
            a <= Account.FixedAssets ? "Asset" : a <= Account.Loans ? "Liability" : a == Account.OwnerEquity ? "Equity"
            : IsIncome(a) ? "Income" : "Expense";
        public static bool IsBalanceSheet(Account a) => a < Account.OwnerEquity;
    }

    public readonly struct LedgerLine
    {
        public readonly Account Account;
        /// <summary>Positive is a debit, negative a credit.</summary>
        public readonly Money Amount;
        public LedgerLine(Account account, Money amount) { Account = account; Amount = amount; }
        public static LedgerLine Debit(Account a, Money m) => new LedgerLine(a, m);
        public static LedgerLine Credit(Account a, Money m) => new LedgerLine(a, -m);
    }

    public sealed class JournalEntry : Entity
    {
        public int ClubId, SeasonId;
        public GameDate Date;
        public string Type = "", Description = "";
        public LedgerLine[] Lines = Array.Empty<LedgerLine>();
    }

    /// <summary>Running account totals for one club, by season. Written only by the finance engine.</summary>
    public sealed class ClubBooks
    {
        private readonly long[] _balances = new long[Accounts.Count];
        private readonly SortedDictionary<int, long[]> _seasons = new SortedDictionary<int, long[]>();

        /// <summary>Debit-positive balance: assets are positive, liabilities negative.</summary>
        public Money Balance(Account a) => new Money(_balances[(int)a]);

        internal void Apply(int seasonId, Account account, Money amount)
        {
            if (!_seasons.TryGetValue(seasonId, out var season))
                _seasons[seasonId] = season = new long[Accounts.Count];
            checked
            {
                season[(int)account] += amount.Minor;
                _balances[(int)account] += amount.Minor;
            }
        }

        /// <summary>Income, or expenditure, booked to one account in a season, as a positive figure.</summary>
        public Money SeasonTotal(int seasonId, Account a)
        {
            if (!_seasons.TryGetValue(seasonId, out var s)) return Money.Zero;
            return new Money(Accounts.IsIncome(a) ? -s[(int)a] : s[(int)a]);
        }

        public Money SeasonIncome(int seasonId) => Sum(seasonId, Accounts.IsIncome);
        public Money SeasonExpenditure(int seasonId) => Sum(seasonId, Accounts.IsExpense);
        public Money SeasonProfit(int seasonId) => SeasonIncome(seasonId) - SeasonExpenditure(seasonId);

        /// <summary>Profit before player trading, interest and tax.</summary>
        public Money OperatingProfit(int seasonId) => SeasonProfit(seasonId)
            - SeasonTotal(seasonId, Account.ProfitOnPlayerSales) + SeasonTotal(seasonId, Account.LossOnPlayerSales)
            + SeasonTotal(seasonId, Account.PlayerAmortisation) + SeasonTotal(seasonId, Account.Interest)
            + SeasonTotal(seasonId, Account.Tax);

        private Money Sum(int seasonId, Func<Account, bool> include)
        {
            var total = Money.Zero;
            for (int i = 0; i < Accounts.Count; i++)
                if (include((Account)i)) total += SeasonTotal(seasonId, (Account)i);
            return total;
        }

        public Money NetAssets
        {
            get
            {
                long total = 0;
                for (int i = 0; i < Accounts.Count; i++)
                    if (Accounts.IsBalanceSheet((Account)i)) total += _balances[i];
                return new Money(total);
            }
        }
        public Money NetDebt => -(Balance(Account.Loans) + Balance(Account.Cash));
    }
}
