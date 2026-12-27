using System;
using System.Linq;
using FootballChairman.App;
using FootballChairman.Core;
using FootballChairman.Domain.Finance;
using FootballChairman.Infrastructure;
using NUnit.Framework;

namespace FootballChairman.Tests
{
    public class CoreTests
    {
        [Test]
        public void DatesCrossMonthsAndLeapYears()
        {
            var d = GameDate.Of(2028, 2, 28).AddDays(1);
            Assert.AreEqual("2028-02-29", d.ToString());
            Assert.AreEqual("2028-03-01", d.AddDays(1).ToString());
            Assert.AreEqual(d, GameDate.Parse("2028-02-29"));
            Assert.IsTrue(GameDate.Parse("").IsNone);
            Assert.AreEqual(17, GameDate.Of(2028, 6, 30).YearsSince(GameDate.Of(2010, 7, 1)));
            Assert.AreEqual(18, GameDate.Of(2028, 7, 1).YearsSince(GameDate.Of(2010, 7, 1)));
        }

        [Test]
        public void ClockOnlyMovesForward()
        {
            var clock = new GameClock(GameDate.Of(2026, 12, 31));
            clock.AdvanceDays(1);
            Assert.AreEqual("2027-01-01", clock.Today.ToString());
            Assert.Throws<ArgumentOutOfRangeException>(() => clock.AdvanceDays(0));
            Assert.Throws<ArgumentOutOfRangeException>(() => clock.AdvanceDays(-1));
        }

        [Test]
        public void RandomStreamsRepeatAndStayInRange()
        {
            var a = Rng.For(5, RngStream.Clubs, 10, 3);
            var b = Rng.For(5, RngStream.Clubs, 10, 3);
            var c = Rng.For(5, RngStream.Clubs, 10, 4);
            var first = Enumerable.Range(0, 1000).Select(_ => a.Range(1, 6)).ToList();
            CollectionAssert.AreEqual(first, Enumerable.Range(0, 1000).Select(_ => b.Range(1, 6)).ToList());
            CollectionAssert.AreNotEqual(first, Enumerable.Range(0, 1000).Select(_ => c.Range(1, 6)).ToList());
            CollectionAssert.AreEquivalent(new[] { 1, 2, 3, 4, 5, 6 }, first.Distinct().ToList());
        }

        [TestCase(1_240_000_000, "£12.4m")]
        [TestCase(500_000_000, "£5m")]
        [TestCase(99_999_900, "£1m")]
        [TestCase(85_000_000, "£850k")]
        [TestCase(-30_000, "-£300")]
        public void MoneyReadsNaturally(long pence, string expected) => Assert.AreEqual(expected, MoneyText.Short(new Money(pence), "GBP"));

        [Test]
        public void MoneyKeepsPence() => Assert.AreEqual("€1,000.50", MoneyText.Full(new Money(100050), "EUR"));

        [TestCase("12,500,000", 1_250_000_000)]
        [TestCase(" £12.5m ", 1_250_000_000)]
        [TestCase("850K", 85_000_000)]
        [TestCase("0", 0)]
        public void TypedAmountsAreRead(string text, long pence)
        {
            Assert.IsTrue(MoneyText.TryParse(text, out var m));
            Assert.AreEqual(pence, m.Minor);
        }

        [TestCase("")]
        [TestCase(null)]
        [TestCase("lots")]
        [TestCase("-5")]
        [TestCase("m")]
        [TestCase("999999999999999999999999999999999")]
        [TestCase("99999999999m")]
        public void BadAmountsAreRefused(string text) => Assert.IsFalse(MoneyText.TryParse(text, out _));

        [Test]
        public void LedgerPostsBothSides()
        {
            var s = TestWorld.Created();
            var before = s.Club.Cash;
            s.Finance.RecordIncome(s.ClubId, Account.Sponsorship, Money.Pounds(500_000), "Sponsor");
            s.Finance.RecordExpense(s.ClubId, Account.Wages, Money.Pounds(300_000), "Wages");
            Assert.AreEqual(before + Money.Pounds(200_000), s.Club.Cash);
            Assert.AreEqual(Money.Pounds(200_000), s.Club.Books.SeasonProfit(s.SeasonId));
            Assert.IsTrue(s.Journal.All(e => e.Lines.Sum(l => l.Amount.Minor) == 0));
        }

        [Test]
        public void ClubCannotSpendMoneyItLacksAndNothingIsRecorded()
        {
            var s = TestWorld.Created();
            int entries = s.Journal.Count;
            var cash = s.Club.Cash;
            Assert.Throws<InsufficientFundsException>(() => s.Finance.RecordExpense(s.ClubId, Account.Tax, cash + new Money(1), "Tax"));
            Assert.AreEqual(cash, s.Club.Cash);
            Assert.AreEqual(entries, s.Journal.Count);
            s.Finance.RecordExpense(s.ClubId, Account.Tax, cash, "Tax");
            Assert.AreEqual(Money.Zero, s.Club.Cash);
        }

        [Test]
        public void LedgerRejectsWrongAccountsAndAmounts()
        {
            var s = TestWorld.Created();
            Assert.Throws<ArgumentException>(() => s.Finance.RecordIncome(s.ClubId, Account.Wages, Money.Pounds(1), "x"));
            Assert.Throws<ArgumentException>(() => s.Finance.RecordExpense(s.ClubId, Account.Wages, Money.Zero, "x"));
            Assert.Throws<ArgumentException>(() => s.Finance.InjectCapital(s.ClubId, Money.Pounds(-1), "x"));
        }

        [TestCase("{\"a\": 1.5}")]
        [TestCase("{\"a\": 1")]
        [TestCase("[1, 2] x")]
        [TestCase("{\"a\": 1, \"a\": 2}")]
        public void JsonRejectsBadFiles(string text) => Assert.Throws<FormatException>(() => Json.Parse(text));
    }
}
