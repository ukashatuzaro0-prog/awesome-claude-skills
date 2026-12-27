using System;
using System.Linq;
using FootballChairman.App;
using FootballChairman.Core;
using FootballChairman.Domain.Clubs;
using FootballChairman.Domain.Players;
using NUnit.Framework;

namespace FootballChairman.Tests
{
    public class CareerCreationTests
    {
        private static string[] ErrorsFor(Action<NewClubRequest> change)
        {
            var r = TestWorld.NewClub();
            change(r);
            return new ClubCreationService(TestWorld.Data).Validate(r).Select(e => e.Field).ToArray();
        }

        [Test]
        public void ValidRequestHasNoErrors() => CollectionAssert.IsEmpty(ErrorsFor(r => { }));

        [TestCase("")]
        [TestCase("   ")]
        [TestCase(null)]
        [TestCase("AB")]
        [TestCase("1234")]
        [TestCase("Bad<Name>")]
        [TestCase("Two\nLines")]
        [TestCase("This club name is far too long to fit on a badge")]
        public void BadClubNamesAreExplained(string name) => CollectionAssert.AreEqual(new[] { "Name" }, ErrorsFor(r => r.Name = name));

        [TestCase("São Tomé & St. Mary's")]
        [TestCase("1860 Rivermouth")]
        public void UnusualButFairNamesAreAllowed(string name) => CollectionAssert.IsEmpty(ErrorsFor(r => r.Name = name));

        [Test]
        public void EachMissingInputIsReported()
        {
            var errors = new ClubCreationService(TestWorld.Data).Validate(new NewClubRequest()).Select(e => e.Field).ToList();
            foreach (string field in new[] { "CareerName", "ChairmanName", "CurrencyCode", "Name", "ShortName", "Nickname", "City", "Country",
                         "StadiumName", "PrimaryColour", "SecondaryColour", "Badge", "HomeKit", "AwayKit", "DivisionLevel" })
                CollectionAssert.Contains(errors, field);
        }

        [Test]
        public void RulesBetweenInputsAreChecked()
        {
            CollectionAssert.AreEqual(new[] { "SecondaryColour" }, ErrorsFor(r => r.SecondaryColour = r.PrimaryColour));
            CollectionAssert.AreEqual(new[] { "InitialCapital" }, ErrorsFor(r => r.InitialCapital = Money.Pounds(1)));
            CollectionAssert.AreEqual(new[] { "InitialCapital", "Ambition" }, ErrorsFor(r => r.DivisionLevel = 1));
            Assert.Throws<InvalidInputException>(() => new ClubCreationService(TestWorld.Data).Create(new NewClubRequest()));
        }

        [Test]
        public void NewClubTakesAPlaceInItsDivision()
        {
            var s = TestWorld.Created();
            Assert.AreEqual("Rivermouth Athletic", s.Club.Name);
            Assert.AreEqual(2, s.Divisions[s.Club.DivisionId].Level);
            Assert.AreEqual(Money.Pounds(5_000_000), s.Club.Cash);
            Assert.AreEqual(Money.Zero, s.Club.Debt);
            Assert.AreEqual(3, s.Club.TargetPosition);
            foreach (var d in s.Divisions) Assert.AreEqual(d.ClubCount, s.Table(d.Id).Count);
        }

        [Test]
        public void EveryClubIsComplete([Values(1, 2, 3)] int seed)
        {
            var s = TestWorld.Created(seed);
            Assert.AreEqual(s.Clubs.Count, s.Clubs.Select(c => c.Name.ToLowerInvariant()).Distinct().Count());
            foreach (var club in s.Clubs)
            {
                var people = s.ActiveContracts(club.Id).Select(c => s.People[c.PersonId]).ToList();
                Assert.AreEqual(22, people.Count(p => p.Player != null));
                Assert.AreEqual(3, people.Count(p => p.Player?.Position == Position.Goalkeeper));
                Assert.AreEqual(1, people.Count(p => p.Manager != null));
                Assert.AreEqual(7, people.Where(p => p.Executive != null).Select(p => p.Executive.Department).Distinct().Count());
                Assert.IsTrue(people.All(p => p.AgeOn(s.Clock.Today) >= 17));
                Assert.AreEqual(Ownership.WholeClub, s.CurrentOwners(club.Id).Sum(o => o.ShareBasisPoints));
                Assert.IsTrue(club.Cash.IsPositive);
            }
        }

        [Test]
        public void TypicalClubsAreNeitherDoomedNorPrintingMoney()
        {
            foreach (var d in TestWorld.Created().Divisions)
            {
                var ratios = Enumerable.Range(1, 5).SelectMany(seed =>
                {
                    var s = TestWorld.Created(seed);
                    return s.Clubs.Where(c => c.DivisionId == d.Id)
                        .Select(c => (int)(ClubEconomics.AnnualExpenses(s, c).Minor * 100 / ClubEconomics.AnnualRevenue(s, c).Minor));
                }).OrderBy(x => x).ToList();
                TestContext.WriteLine($"{d.Name}: costs as % of revenue: min {ratios.First()}, median {ratios[ratios.Count / 2]}, max {ratios.Last()}");
                Assert.That(ratios[ratios.Count / 2], Is.InRange(80, 105));
            }
        }

        [Test]
        public void MoreBackingBuysABetterStart()
        {
            var rich = TestWorld.NewClub();
            rich.InitialCapital = Money.Pounds(75_000_000);
            var r = new ClubCreationService(TestWorld.Data).Create(rich);
            var p = TestWorld.Created();
            Assert.Greater(r.Stadiums[r.Club.StadiumId].Capacity, p.Stadiums[p.Club.StadiumId].Capacity);
            Assert.Greater(r.Club.Reputation, p.Club.Reputation);
        }

        [TestCase(OwnershipStructure.SoleOwner, 1, 10000)]
        [TestCase(OwnershipStructure.MajorityWithInvestor, 2, 7500)]
        [TestCase(OwnershipStructure.MajorityWithSupporters, 2, 5100)]
        public void OwnershipAlwaysTotalsTheWholeClub(OwnershipStructure structure, int owners, int chairmanShare)
        {
            var request = TestWorld.NewClub();
            request.Ownership = structure;
            var s = new ClubCreationService(TestWorld.Data).Create(request);
            var held = s.CurrentOwners(s.ClubId).ToList();
            Assert.AreEqual(owners, held.Count);
            Assert.AreEqual(chairmanShare, held.Single(o => o.Type == OwnerType.Chairman).ShareBasisPoints);
            Assert.AreEqual(10000, held.Sum(o => o.ShareBasisPoints));
            Assert.AreEqual(request.InitialCapital.Minor, held.Sum(o => o.InvestmentAmount.Minor));
        }

        [Test]
        public void SameSeedGivesTheSameWorld()
        {
            Assert.AreEqual(TestWorld.Describe(TestWorld.Created(42)), TestWorld.Describe(TestWorld.Created(42)));
            Assert.AreNotEqual(TestWorld.Describe(TestWorld.Created(42)), TestWorld.Describe(TestWorld.Created(43)));
        }

        // ---- Buying a club ----

        private static AcquisitionService Search(long budget = 250_000_000, long seed = 7) =>
            new AcquisitionService(TestWorld.Data, TestWorld.Career(seed), Money.Pounds(budget));

        [Test]
        public void CatalogueDescribesEveryClub()
        {
            var clubs = Search().Catalogue();
            Assert.AreEqual(32, clubs.Count);
            foreach (var c in clubs)
            {
                Assert.IsTrue(c.Valuation.IsPositive && c.AnnualRevenue.IsPositive && c.AnnualExpenses.IsPositive);
                Assert.Greater(c.StadiumCapacity, 0);
                Assert.IsNotEmpty(c.Assessment);
            }
            Assert.IsTrue(clubs.Any(c => c.Assessment.StartsWith("High risk")));
        }

        [Test]
        public void SomeClubsAreAffordableOnTheSmallestUsefulBudget()
        {
            for (int seed = 1; seed <= 10; seed++)
                Assert.IsTrue(Search(20_000_000, seed).Catalogue().Any(c => c.Valuation.Percent(120).Percent(51) <= Money.Pounds(20_000_000)), "seed " + seed);
        }

        [Test]
        public void OfferIsCounteredThenAcceptedAtTheAskingPrice()
        {
            var search = Search();
            var club = search.Catalogue().Last();
            var counter = search.MakeOffer(club.ClubId, 7500, club.Valuation.Percent(75).Percent(95));
            Assert.AreEqual(OfferOutcome.Countered, counter.Outcome);
            Assert.AreEqual(OfferOutcome.Accepted, search.MakeOffer(club.ClubId, 7500, counter.Price).Outcome);

            var s = search.Complete();
            Assert.AreEqual(club.ClubId, s.ClubId);
            Assert.AreEqual(Money.Pounds(250_000_000) - counter.Price, s.PersonalFunds);
            Assert.AreEqual(club.Cash, s.Club.Cash, "the price goes to the seller, not the club");
            Assert.AreEqual(club.Debt, s.Club.Debt, "debts come with the club");
            var owners = s.CurrentOwners(s.ClubId).ToList();
            CollectionAssert.AreEquivalent(new[] { 7500, 2500 }, owners.Select(o => o.ShareBasisPoints).ToList());
            Assert.AreEqual(3, s.Ownerships.Count(o => o.ClubId == s.ClubId), "the seller's old holding stays on record");
            Assert.Throws<InvalidOperationException>(() => search.Complete());
        }

        [Test]
        public void OwnerWalksAwayFromRepeatedLowOffers()
        {
            var search = Search();
            var club = search.Catalogue().First();
            for (int i = 0; i < 3; i++) Assert.AreEqual(OfferOutcome.Rejected, search.MakeOffer(club.ClubId, 10000, Money.Pounds(1)).Outcome);
            Assert.AreEqual(OfferOutcome.TalksEnded, search.MakeOffer(club.ClubId, 10000, Money.Pounds(1)).Outcome);
            Assert.AreEqual(OfferOutcome.TalksEnded, search.MakeOffer(club.ClubId, 10000, search.Budget).Outcome);
            Assert.Throws<InvalidOperationException>(() => search.Complete());
        }

        [Test]
        public void OffersMustBeAffordableAndGiveControl()
        {
            var search = Search(20_000_000);
            Assert.AreEqual("Price", search.ValidateOffer(10000, Money.Pounds(20_000_001)).Single().Field);
            Assert.AreEqual("Price", search.ValidateOffer(10000, Money.Zero).Single().Field);
            Assert.AreEqual("Share", search.ValidateOffer(5000, Money.Pounds(1)).Single().Field);
            Assert.AreEqual("Share", search.ValidateOffer(10001, Money.Pounds(1)).Single().Field);
            Assert.Throws<InvalidInputException>(() => search.MakeOffer(1, 10000, Money.Pounds(20_000_001)));
        }

        [Test]
        public void ALowerOfferCancelsAnEarlierAgreement()
        {
            var search = Search();
            var club = search.Catalogue().Last();
            Assert.AreEqual(OfferOutcome.Accepted, search.MakeOffer(club.ClubId, 5100, club.Valuation).Outcome);
            search.MakeOffer(club.ClubId, 5100, Money.Pounds(1));
            Assert.Throws<InvalidOperationException>(() => search.Complete());
        }

        [Test]
        public void ClubViewMatchesTheCareer()
        {
            var s = TestWorld.Created();
            var v = new ClubView(s);
            Assert.AreEqual("2026/27", v.SeasonName);
            Assert.AreEqual(22, v.Squad().Count);
            Assert.AreEqual(8, v.Staff().Count);
            Assert.AreEqual(1, v.Table().Count(l => l.IsPlayers));
            Assert.IsFalse(v.SeasonHasStarted);
            Assert.AreEqual(1, v.RecentTransactions.Count);
        }
    }
}
