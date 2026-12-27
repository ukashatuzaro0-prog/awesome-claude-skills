using System.Collections.Generic;
using System.Linq;
using FootballChairman.Core;
using FootballChairman.Domain.Clubs;
using FootballChairman.Domain.Competitions;
using FootballChairman.Domain.Finance;
using FootballChairman.Domain.Players;

namespace FootballChairman.App
{
    public sealed class StandingLine { public int Position, ClubId, Played, GoalDifference, Points; public string Club; public bool IsPlayers; }
    public sealed class SquadLine { public string Name, Position, Nationality; public int Age, Ability, Potential, ContractEndYear; public Money WeeklyWage; }
    public sealed class StaffLine { public string Name, Role; public int Rating; public Money WeeklyWage; }

    /// <summary>
    /// Everything the chairman's screens show about their own club. The figures are worked out here so that
    /// screens only format and lay out.
    /// </summary>
    public sealed class ClubView
    {
        private readonly GameSession _s;
        public ClubView(GameSession session) { _s = session; }

        public Club Club => _s.Club;
        public Division Division => _s.Divisions[Club.DivisionId];
        public Stadium Stadium => _s.Stadiums[Club.StadiumId];
        public string CurrencyCode => _s.CurrencyCode;
        public GameDate Today => _s.Clock.Today;
        public string SeasonName => $"{_s.Seasons[_s.SeasonId].StartDate.Year}/{_s.Seasons[_s.SeasonId].EndDate.Year % 100:00}";

        public Money NetAssets => Club.Books.NetAssets;
        public Money ProjectedRevenue => ClubEconomics.AnnualRevenue(_s, Club);
        public Money ProjectedExpenses => ClubEconomics.AnnualExpenses(_s, Club);
        public Money ProjectedResult => ProjectedRevenue - ProjectedExpenses;
        public Money WageCommitment => ClubEconomics.AnnualWages(_s, Club.Id);
        public Money Valuation => ClubEconomics.Valuation(_s, Club);
        public Money PersonalFunds => _s.PersonalFunds;
        public IReadOnlyList<JournalEntry> RecentTransactions => _s.Journal.Where(e => e.ClubId == Club.Id).Reverse().Take(20).ToList();
        public IReadOnlyList<Ownership> Owners => _s.CurrentOwners(Club.Id).OrderByDescending(o => o.ShareBasisPoints).ToList();

        public IReadOnlyList<StandingLine> Table() => _s.Table(Division.Id).Select((e, i) => new StandingLine
        {
            Position = i + 1, ClubId = e.ClubId, Club = _s.Clubs[e.ClubId].Name, Played = e.Played,
            GoalDifference = e.GoalDifference, Points = e.Points, IsPlayers = e.ClubId == Club.Id
        }).ToList();

        /// <summary>False until the first match, when a league position would mean nothing.</summary>
        public bool SeasonHasStarted => Table().Any(l => l.Played > 0);

        public IReadOnlyList<SquadLine> Squad() => _s.ActiveContracts(Club.Id)
            .Select(c => (Contract: c, Person: _s.People[c.PersonId])).Where(x => x.Person.Player != null)
            .OrderBy(x => x.Person.Player.Position).ThenByDescending(x => x.Person.Player.Ability).ThenBy(x => x.Person.Id)
            .Select(x => new SquadLine
            {
                Name = x.Person.FullName, Position = x.Person.Player.Position.ToString(), Nationality = x.Person.Nationality,
                Age = x.Person.AgeOn(Today), Ability = x.Person.Player.Ability, Potential = x.Person.Player.Potential,
                ContractEndYear = x.Contract.EndDate.Year, WeeklyWage = x.Contract.WeeklyWage
            }).ToList();

        public IReadOnlyList<StaffLine> Staff() => _s.ActiveContracts(Club.Id)
            .Select(c => (Contract: c, Person: _s.People[c.PersonId])).Where(x => x.Person.Player == null)
            .Select(x => new StaffLine
            {
                Name = x.Person.FullName, WeeklyWage = x.Contract.WeeklyWage,
                Role = x.Person.Manager != null ? "Manager" : Title(x.Person.Executive.Department),
                Rating = x.Person.Manager != null ? x.Person.Manager.Overall : x.Person.Executive.Competence
            }).ToList();

        private static string Title(Department d) => d == Department.ChiefExecutive ? "Chief Executive" : d + " Director";
    }
}
