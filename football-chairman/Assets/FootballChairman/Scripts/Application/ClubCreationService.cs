using System;
using System.Collections.Generic;
using System.Linq;
using FootballChairman.Core;
using FootballChairman.Domain.Clubs;
using FootballChairman.Infrastructure;

namespace FootballChairman.App
{
    public enum OwnershipStructure { SoleOwner, MajorityWithInvestor, MajorityWithSupporters }

    /// <summary>Who the player is. Common to both ways of starting a career.</summary>
    public sealed class CareerDetails
    {
        public string CareerName = "", ChairmanName = "", CurrencyCode = "";
        public long Seed;

        internal void Validate(List<InputError> errors, WorldData data)
        {
            Check.Name(errors, nameof(CareerName), "a career name", CareerName, 1, 40);
            Check.Name(errors, nameof(ChairmanName), "a chairman name", ChairmanName, 2, 40);
            Check.OneOf(errors, nameof(CurrencyCode), "a currency", CurrencyCode, data.Currencies);
        }

        internal void ApplyTo(GameSession s)
        {
            s.CareerName = CareerName.Trim();
            s.ChairmanName = ChairmanName.Trim();
            s.CurrencyCode = CurrencyCode;
        }
    }

    public sealed class NewClubRequest
    {
        public CareerDetails Career = new CareerDetails();
        public string Name = "", ShortName = "", Nickname = "", City = "", Country = "", StadiumName = "";
        public string PrimaryColour = "", SecondaryColour = "", Badge = "", HomeKit = "", AwayKit = "";
        public int DivisionLevel;
        public OwnershipStructure Ownership;
        public Money InitialCapital;
        public ClubAmbition Ambition;
    }

    /// <summary>Route A: found a new club.</summary>
    public sealed class ClubCreationService
    {
        private readonly WorldData _data;
        public ClubCreationService(WorldData data) { _data = data; }

        public IReadOnlyList<InputError> Validate(NewClubRequest r)
        {
            var e = new List<InputError>();
            r.Career.Validate(e, _data);
            Check.Name(e, nameof(r.Name), "a club name", r.Name, 3, 40);
            Check.Name(e, nameof(r.Nickname), "a nickname", r.Nickname, 2, 30);
            Check.Name(e, nameof(r.City), "a city", r.City, 2, 40);
            Check.Name(e, nameof(r.StadiumName), "a stadium name", r.StadiumName, 3, 40);
            string shortName = r.ShortName?.Trim() ?? "";
            if (shortName.Length < 2 || shortName.Length > 4 || !shortName.All(char.IsLetterOrDigit))
                e.Add(new InputError(nameof(r.ShortName), "Short name must be 2 to 4 letters or numbers."));
            Check.OneOf(e, nameof(r.Country), "a country", r.Country, new[] { _data.Country });
            Check.OneOf(e, nameof(r.PrimaryColour), "a main colour", r.PrimaryColour, _data.Colours);
            Check.OneOf(e, nameof(r.SecondaryColour), "a second colour", r.SecondaryColour, _data.Colours);
            if (r.PrimaryColour == r.SecondaryColour && _data.Colours.Contains(r.PrimaryColour))
                e.Add(new InputError(nameof(r.SecondaryColour), "Choose two different club colours."));
            Check.OneOf(e, nameof(r.Badge), "a badge", r.Badge, ClubStyle.Badges);
            Check.OneOf(e, nameof(r.HomeKit), "a home kit", r.HomeKit, ClubStyle.Kits);
            Check.OneOf(e, nameof(r.AwayKit), "an away kit", r.AwayKit, ClubStyle.Kits);

            var division = _data.Divisions().FirstOrDefault(d => d.Level == r.DivisionLevel);
            if (division == null) e.Add(new InputError(nameof(r.DivisionLevel), "Choose a starting division."));
            else
            {
                if (r.InitialCapital < division.MinimumCapital)
                    e.Add(new InputError(nameof(r.InitialCapital),
                        $"The {division.Name} needs at least {MoneyText.Short(division.MinimumCapital, r.Career.CurrencyCode)} of starting capital."));
                if (division.Level == 1 && r.Ambition == ClubAmbition.Promotion)
                    e.Add(new InputError(nameof(r.Ambition), "The top division has no promotion. Choose another ambition."));
            }
            return e;
        }

        public GameSession Create(NewClubRequest r)
        {
            var errors = Validate(r);
            if (errors.Count > 0) throw new InvalidInputException(errors);

            var s = new WorldGenerator(_data).Generate(r.Career.Seed, r);
            r.Career.ApplyTo(s);
            s.ClubId = s.Clubs.First(c => c.Name == r.Name.Trim()).Id;

            int share = r.Ownership == OwnershipStructure.SoleOwner ? 10000 : r.Ownership == OwnershipStructure.MajorityWithInvestor ? 7500 : 5100;
            OwnershipRules.Add(s, s.ClubId, s.ChairmanName, OwnerType.Chairman, share, r.InitialCapital * share / Ownership.WholeClub);
            if (share < Ownership.WholeClub)
            {
                bool trust = r.Ownership == OwnershipStructure.MajorityWithSupporters;
                var rng = Rng.For(s.Seed, RngStream.Ownership, 0, s.ClubId);
                string partner = trust ? r.City.Trim() + " Supporters' Trust" : rng.Pick(_data.FirstNames) + " " + rng.Pick(_data.LastNames);
                OwnershipRules.Add(s, s.ClubId, partner, trust ? OwnerType.SupportersTrust : OwnerType.Investor,
                    Ownership.WholeClub - share, r.InitialCapital - r.InitialCapital * share / Ownership.WholeClub);
            }
            OwnershipRules.RequireWhole(s, s.ClubId);
            return s;
        }
    }

    internal static class OwnershipRules
    {
        public static void Add(GameSession s, int clubId, string name, OwnerType type, int share, Money invested) =>
            s.Ownerships.Add(new Ownership
            {
                ClubId = clubId, OwnerName = name, Type = type, ShareBasisPoints = share, VotingBasisPoints = share,
                InvestmentAmount = invested, AcquiredOn = s.Clock.Today
            });

        public static void RequireWhole(GameSession s, int clubId)
        {
            int shares = s.CurrentOwners(clubId).Sum(o => o.ShareBasisPoints), votes = s.CurrentOwners(clubId).Sum(o => o.VotingBasisPoints);
            if (shares != Ownership.WholeClub || votes != Ownership.WholeClub)
                throw new InvalidOperationException($"Holdings in club {clubId} total {shares} shares and {votes} votes, not {Ownership.WholeClub}.");
        }
    }
}
