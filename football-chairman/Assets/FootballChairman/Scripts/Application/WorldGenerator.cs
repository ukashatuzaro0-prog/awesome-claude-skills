using System;
using System.Collections.Generic;
using System.Linq;
using FootballChairman.Core;
using FootballChairman.Domain.Clubs;
using FootballChairman.Domain.Competitions;
using FootballChairman.Domain.Players;
using FootballChairman.Infrastructure;

namespace FootballChairman.App
{
    /// <summary>Builds the fictional league. The same seed and inputs always give the same world.</summary>
    public sealed class WorldGenerator
    {
        private static readonly Position[] SquadShape =
            Enumerable.Repeat(Position.Goalkeeper, 3).Concat(Enumerable.Repeat(Position.Defender, 7))
            .Concat(Enumerable.Repeat(Position.Midfielder, 7)).Concat(Enumerable.Repeat(Position.Forward, 5)).ToArray();

        private readonly WorldData _data;
        public WorldGenerator(WorldData data) { _data = data; }

        /// <param name="newClub">When given, takes one place in its chosen division.</param>
        public GameSession Generate(long seed, NewClubRequest newClub = null)
        {
            var s = new GameSession(GameDate.Of(_data.StartYear, 7, 1)) { Seed = seed };
            var season = s.Seasons.Add(new Season { StartDate = s.Clock.Today, EndDate = GameDate.Of(_data.StartYear + 1, 6, 30) });
            s.SeasonId = season.Id;
            var divisions = _data.Divisions();
            foreach (var d in divisions) s.Divisions.Add(d);

            // A new club's town is taken, so no generated rival shares its name.
            var towns = _data.Towns.Where(t => newClub == null || !SameName(t, newClub.City) && !StartsWithTown(newClub.Name, t)).ToList();
            var rng = Rng.For(seed, RngStream.Clubs, 0);
            foreach (var d in divisions)
                for (int i = 0; i < d.ClubCount; i++)
                {
                    Club club;
                    if (i == 0 && newClub != null && newClub.DivisionLevel == d.Level) club = BuildNewClub(s, d, newClub);
                    else
                    {
                        int pick = rng.Below(towns.Count);
                        club = BuildRival(s, d, towns[pick], rng);
                        towns.RemoveAt(pick);
                    }
                    s.Standings.Add(new SeasonEntry { SeasonId = season.Id, DivisionId = d.Id, ClubId = club.Id });
                    BuildStaffAndSquad(s, d, club);
                }
            return s;
        }

        private static bool SameName(string a, string b) => string.Equals(a, b?.Trim(), StringComparison.OrdinalIgnoreCase);
        private static bool StartsWithTown(string name, string town) => name.Trim().StartsWith(town, StringComparison.OrdinalIgnoreCase);

        private Club BuildRival(GameSession s, Division d, string town, Rng rng)
        {
            int size = rng.Around(100, 45); // percent of a typical club in the division
            var stadium = s.Stadiums.Add(new Stadium
            {
                Name = town + " " + rng.Pick(_data.Grounds), Capacity = Math.Max(1000, d.TypicalCapacity * size / 100 / 100 * 100),
                Condition = rng.Range(45, 95), TicketPrice = d.TicketPrice
            });
            string primary = rng.Pick(_data.Colours);
            var others = _data.Colours.Where(c => c != primary).ToList();
            var club = s.Clubs.Add(new Club
            {
                Name = town + " " + rng.Pick(_data.Suffixes), ShortName = town.Substring(0, 3).ToUpperInvariant(),
                Nickname = rng.Pick(_data.Nicknames), City = town, Country = d.Country,
                PrimaryColour = primary, SecondaryColour = rng.Pick(others),
                Badge = rng.Pick(ClubStyle.Badges), HomeKit = rng.Pick(ClubStyle.Kits), AwayKit = rng.Pick(ClubStyle.Kits),
                DivisionId = d.Id, StadiumId = stadium.Id, Reputation = Clamp(d.BaseReputation + (size - 100) / 3),
                SupporterSatisfaction = rng.Range(40, 80), TrainingFacilities = Clamp(d.BaseReputation + rng.Range(-15, 15)),
                Ambition = size > 118 ? (d.Level == 1 ? ClubAmbition.WinTheLeague : ClubAmbition.Promotion)
                    : size < 85 ? ClubAmbition.AvoidRelegation : ClubAmbition.MidTable
            });
            club.TargetPosition = TargetFor(club.Ambition, d);

            // About one club in five has been badly run: little cash and heavy borrowing.
            var revenue = ClubEconomics.AnnualRevenue(s, club);
            bool distressed = rng.Chance(20);
            s.Finance.PostOpeningBalances(club.Id,
                revenue.Percent(distressed ? rng.Range(2, 6) : rng.Range(12, 35)),
                StadiumValue(stadium),
                revenue.Percent(distressed ? rng.Range(60, 110) : rng.Range(0, 40)));

            s.Ownerships.Add(new Ownership
            {
                ClubId = club.Id, OwnerName = rng.Pick(_data.FirstNames) + " " + rng.Pick(_data.LastNames), Type = OwnerType.Investor,
                ShareBasisPoints = Ownership.WholeClub, VotingBasisPoints = Ownership.WholeClub,
                InvestmentAmount = ClubEconomics.Valuation(s, club), AcquiredOn = s.Clock.Today
            });
            return club;
        }

        private static Club BuildNewClub(GameSession s, Division d, NewClubRequest r)
        {
            // Backing beyond the division's minimum buys a better ground and facilities, up to a point.
            int backing = (int)Math.Min(300, r.InitialCapital.Minor * 100 / d.MinimumCapital.Minor); // percent of minimum
            var stadium = s.Stadiums.Add(new Stadium
            {
                Name = r.StadiumName.Trim(), Capacity = d.TypicalCapacity * (50 + backing / 10) / 100 / 100 * 100,
                Condition = 70 + backing / 20, TicketPrice = d.TicketPrice
            });
            var club = s.Clubs.Add(new Club
            {
                Name = r.Name.Trim(), ShortName = r.ShortName.Trim().ToUpperInvariant(), Nickname = r.Nickname.Trim(),
                City = r.City.Trim(), Country = r.Country, PrimaryColour = r.PrimaryColour, SecondaryColour = r.SecondaryColour,
                Badge = r.Badge, HomeKit = r.HomeKit, AwayKit = r.AwayKit, DivisionId = d.Id, StadiumId = stadium.Id,
                Reputation = Clamp(d.BaseReputation - 20 + stadium.Capacity * 10 / d.TypicalCapacity + backing / 40),
                SupporterSatisfaction = 60, TrainingFacilities = Clamp(d.BaseReputation - 15 + backing / 20),
                Ambition = r.Ambition, TargetPosition = TargetFor(r.Ambition, d)
            });
            s.Finance.PostOpeningBalances(club.Id, r.InitialCapital, StadiumValue(stadium), Money.Zero);
            return club;
        }

        private void BuildStaffAndSquad(GameSession s, Division d, Club club)
        {
            var rng = Rng.For(s.Seed, RngStream.People, 0, club.Id);
            int level = d.TypicalAbility + (club.Reputation - d.BaseReputation) / 3;

            for (int i = 0; i < SquadShape.Length; i++)
            {
                int age = rng.Range(17, 34);
                int ability = Clamp(rng.Around(level, 11) - Math.Max(0, 22 - age) * 2);
                var p = NewPerson(s, rng, PersonRole.Player, age, ability);
                p.Player = new PlayerProfile
                {
                    Position = SquadShape[i], Ability = ability,
                    Potential = Clamp(ability + (age < 27 ? rng.Range(0, (27 - age) * 3) : 0)),
                    Fitness = rng.Range(85, 100), Morale = rng.Range(50, 75),
                    PreferredFoot = rng.Chance(25) ? "Left" : "Right", DevelopmentRate = rng.Range(80, 120)
                };
                Sign(s, rng, club, p, PlayerWages.Fair(ability).Percent(rng.Range(85, 115)));
            }

            var manager = NewPerson(s, rng, PersonRole.Manager, rng.Range(38, 64), club.Reputation);
            manager.Manager = new ManagerProfile
            {
                TacticalAbility = Skill(rng, level), ManManagement = Skill(rng, level), PlayerDevelopment = Skill(rng, level),
                FinancialDiscipline = Skill(rng, 55), Adaptability = Skill(rng, 55), Experience = rng.Range(10, 90)
            };
            Sign(s, rng, club, manager, PlayerWages.Fair(manager.Manager.Overall));

            foreach (Department dept in Enum.GetValues(typeof(Department)))
            {
                var exec = NewPerson(s, rng, PersonRole.Executive, rng.Range(35, 64), club.Reputation);
                exec.Executive = new ExecutiveProfile { Department = dept, Competence = Skill(rng, level) };
                Sign(s, rng, club, exec, PlayerWages.Fair(exec.Executive.Competence).Percent(30));
            }
        }

        private Person NewPerson(GameSession s, Rng rng, PersonRole role, int age, int reputation) => s.People.Add(new Person
        {
            FirstName = rng.Pick(_data.FirstNames), LastName = rng.Pick(_data.LastNames), Nationality = rng.Pick(_data.Nationalities),
            Personality = rng.Pick(_data.Personalities), Role = role, Reputation = reputation,
            BirthDate = GameDate.Of(s.Clock.Today.Year - age, rng.Range(1, 6), rng.Range(1, 28))
        });

        private static void Sign(GameSession s, Rng rng, Club club, Person person, Money weeklyWage) => s.Contracts.Add(new Contract
        {
            ClubId = club.Id, PersonId = person.Id, Role = person.Role, StartDate = s.Clock.Today,
            EndDate = GameDate.Of(s.Clock.Today.Year + rng.Range(1, 4), 6, 30), WeeklyWage = weeklyWage
        });

        internal static int TargetFor(ClubAmbition ambition, Division d)
        {
            switch (ambition)
            {
                case ClubAmbition.WinTheLeague: return 1;
                case ClubAmbition.Promotion: return 3;
                case ClubAmbition.MidTable: return d.ClubCount / 2;
                default: return d.ClubCount - 3;
            }
        }

        private static Money StadiumValue(Stadium s) => Money.Pounds(1200) * s.Capacity;
        private static int Skill(Rng rng, int around) => Clamp(rng.Around(around, 25));
        private static int Clamp(int v) => Math.Max(1, Math.Min(99, v));
    }

    public static class ClubStyle
    {
        public static readonly string[] Badges = { "Shield", "Circle", "Diamond" };
        public static readonly string[] Kits = { "Plain", "Stripes", "Hoops", "Halves" };
    }
}
