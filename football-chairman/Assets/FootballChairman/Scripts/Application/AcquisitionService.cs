using System;
using System.Collections.Generic;
using System.Linq;
using FootballChairman.Core;
using FootballChairman.Domain.Clubs;
using FootballChairman.Infrastructure;

namespace FootballChairman.App
{
    /// <summary>What a buyer can see before making an offer.</summary>
    public sealed class AcquisitionProfile
    {
        public int ClubId;
        public string Name, DivisionName, OwnerName, StadiumName, Assessment;
        public Money Valuation, Debt, Cash, AnnualRevenue, AnnualExpenses;
        public int DivisionLevel, StadiumCapacity, StadiumCondition, SupporterSatisfaction, Reputation, SquadSize, AverageAbility, TargetPosition;
        public Money ProjectedResult => AnnualRevenue - AnnualExpenses;
    }

    public enum OfferOutcome { Accepted, Countered, Rejected, TalksEnded }

    public sealed class OfferResponse
    {
        public OfferOutcome Outcome;
        public int ClubId, ShareBasisPoints;
        /// <summary>The agreed price if accepted, or the owner's asking price if countered.</summary>
        public Money Price;
    }

    /// <summary>Route B: buy control of an existing club. One instance covers one search for a club.</summary>
    public sealed class AcquisitionService
    {
        public const int MinimumControllingShare = 5100;
        private const int MaximumOffers = 4;

        private readonly WorldData _data;
        private readonly GameSession _world;
        private readonly CareerDetails _career;
        private readonly Dictionary<int, int> _offers = new Dictionary<int, int>();
        private readonly HashSet<int> _ended = new HashSet<int>();
        private OfferResponse _agreed;
        private bool _completed;

        public Money Budget { get; }

        public AcquisitionService(WorldData data, CareerDetails career, Money budget)
        {
            var errors = ValidateStart(data, career, budget);
            if (errors.Count > 0) throw new InvalidInputException(errors);
            _data = data; _career = career; Budget = budget;
            _world = new WorldGenerator(data).Generate(career.Seed);
        }

        public static IReadOnlyList<InputError> ValidateStart(WorldData data, CareerDetails career, Money budget)
        {
            var errors = new List<InputError>();
            career.Validate(errors, data);
            if (!budget.IsPositive) errors.Add(new InputError(nameof(Budget), "Choose a starting budget."));
            return errors;
        }

        public IReadOnlyList<AcquisitionProfile> Catalogue() => _world.Clubs.Select(c => Profile(c.Id)).ToList();

        public AcquisitionProfile Profile(int clubId)
        {
            var c = _world.Clubs[clubId];
            var d = _world.Divisions[c.DivisionId];
            var stadium = _world.Stadiums[c.StadiumId];
            var squad = _world.ActiveContracts(clubId).Select(k => _world.People[k.PersonId]).Where(p => p.Player != null).ToList();
            var p = new AcquisitionProfile
            {
                ClubId = clubId, Name = c.Name, DivisionName = d.Name, DivisionLevel = d.Level,
                OwnerName = _world.CurrentOwners(clubId).First().OwnerName,
                Valuation = ClubEconomics.Valuation(_world, c), Debt = c.Debt, Cash = c.Cash,
                AnnualRevenue = ClubEconomics.AnnualRevenue(_world, c), AnnualExpenses = ClubEconomics.AnnualExpenses(_world, c),
                StadiumName = stadium.Name, StadiumCapacity = stadium.Capacity, StadiumCondition = stadium.Condition,
                SupporterSatisfaction = c.SupporterSatisfaction, Reputation = c.Reputation, TargetPosition = c.TargetPosition,
                SquadSize = squad.Count, AverageAbility = squad.Sum(x => x.Player.Ability) / squad.Count
            };
            p.Assessment = Assess(p);
            return p;
        }

        private static string Assess(AcquisitionProfile p)
        {
            if (p.Debt > p.AnnualRevenue.Percent(50))
                return "High risk: debts exceed half a year's revenue and cash is limited.";
            if (p.ProjectedResult < Money.Zero && p.Cash + p.ProjectedResult < Money.Zero)
                return "Caution: on current costs the club runs out of cash within a season.";
            if (p.ProjectedResult < Money.Zero) return "Loss-making, with reserves to cover the first season.";
            return "Sound: expected to cover its costs this season.";
        }

        public IReadOnlyList<InputError> ValidateOffer(int shareBasisPoints, Money price)
        {
            var e = new List<InputError>();
            if (shareBasisPoints < MinimumControllingShare || shareBasisPoints > Ownership.WholeClub)
                e.Add(new InputError("Share", "You need between 51% and 100% of the club to control it."));
            if (!price.IsPositive) e.Add(new InputError("Price", "Enter an offer above zero."));
            else if (price > Budget) e.Add(new InputError("Price", $"You only have {MoneyText.Short(Budget, _career.CurrencyCode)} available."));
            return e;
        }

        public OfferResponse MakeOffer(int clubId, int shareBasisPoints, Money price)
        {
            if (_completed) throw new InvalidOperationException("A club has already been bought.");
            var errors = ValidateOffer(shareBasisPoints, price);
            if (errors.Count > 0) throw new InvalidInputException(errors);
            _agreed = null;

            var response = new OfferResponse { ClubId = clubId, ShareBasisPoints = shareBasisPoints };
            _offers.TryGetValue(clubId, out int made);
            _offers[clubId] = ++made;
            if (_ended.Contains(clubId)) { response.Outcome = OfferOutcome.TalksEnded; return response; }

            var asking = AskingPrice(clubId, shareBasisPoints);
            if (price >= asking)
            {
                response.Outcome = OfferOutcome.Accepted;
                response.Price = price;
                _agreed = response;
            }
            else if (made >= MaximumOffers)
            {
                response.Outcome = OfferOutcome.TalksEnded;
                _ended.Add(clubId);
            }
            else if (price >= asking.Percent(75))
            {
                response.Outcome = OfferOutcome.Countered;
                response.Price = asking;
            }
            else response.Outcome = OfferOutcome.Rejected;
            return response;
        }

        private Money AskingPrice(int clubId, int share)
        {
            // Each owner values their club 0-20% above the market.
            int premium = Rng.For(_world.Seed, RngStream.Acquisition, 0, clubId).Range(100, 120);
            return (ClubEconomics.Valuation(_world, _world.Clubs[clubId]) * share / Ownership.WholeClub).Percent(premium);
        }

        /// <summary>
        /// Takes control on the terms last accepted. The price goes to the seller, not into the club, so what
        /// the player overlooked in the accounts is now theirs to deal with.
        /// </summary>
        public GameSession Complete()
        {
            if (_agreed == null || _completed) throw new InvalidOperationException("There is no accepted offer to complete.");
            int clubId = _agreed.ClubId;
            _career.ApplyTo(_world);
            var seller = _world.CurrentOwners(clubId).Single();
            seller.ClosedOn = _world.Clock.Today;
            int kept = Ownership.WholeClub - _agreed.ShareBasisPoints;
            OwnershipRules.Add(_world, clubId, _world.ChairmanName, OwnerType.Chairman, _agreed.ShareBasisPoints, _agreed.Price);
            if (kept > 0)
                OwnershipRules.Add(_world, clubId, seller.OwnerName, OwnerType.PreviousOwner, kept, seller.InvestmentAmount * kept / Ownership.WholeClub);
            OwnershipRules.RequireWhole(_world, clubId);
            _world.ClubId = clubId;
            _world.PersonalFunds = Budget - _agreed.Price;
            _completed = true;
            return _world;
        }
    }
}
