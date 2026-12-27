using System.Collections.Generic;
using System.Linq;
using FootballChairman.Domain.Clubs;
using FootballChairman.Domain.Competitions;
using FootballChairman.Domain.Finance;
using FootballChairman.Domain.Players;

namespace FootballChairman.Core
{
    /// <summary>One career: the whole football world plus who the player is in it.</summary>
    public sealed class GameSession
    {
        /// <summary>0 until the career is first saved.</summary>
        public int CareerId { get; internal set; }
        public string CareerName = "", ChairmanName = "";
        public string CurrencyCode = "GBP";
        public long Seed;
        public int ClubId;
        public int SeasonId;
        /// <summary>The chairman's own money, separate from any club's.</summary>
        public Money PersonalFunds;

        public readonly GameClock Clock;
        public readonly FinancialService Finance;

        public readonly EntityTable<Division> Divisions = new EntityTable<Division>();
        public readonly EntityTable<Season> Seasons = new EntityTable<Season>();
        public readonly EntityTable<Stadium> Stadiums = new EntityTable<Stadium>();
        public readonly EntityTable<Club> Clubs = new EntityTable<Club>();
        public readonly EntityTable<SeasonEntry> Standings = new EntityTable<SeasonEntry>();
        public readonly EntityTable<Person> People = new EntityTable<Person>();
        public readonly EntityTable<Contract> Contracts = new EntityTable<Contract>();
        public readonly EntityTable<Ownership> Ownerships = new EntityTable<Ownership>();
        public readonly EntityTable<JournalEntry> Journal = new EntityTable<JournalEntry>();

        public GameSession(GameDate start)
        {
            Clock = new GameClock(start);
            Finance = new FinancialService(this);
        }

        public Club Club => Clubs[ClubId];

        public IEnumerable<Contract> ActiveContracts(int clubId) =>
            Contracts.Where(c => c.ClubId == clubId && c.Status == ContractStatus.Active);

        public IEnumerable<Ownership> CurrentOwners(int clubId) =>
            Ownerships.Where(o => o.ClubId == clubId && o.IsCurrent);

        /// <summary>The division table this season, best first.</summary>
        public List<SeasonEntry> Table(int divisionId)
        {
            var rows = Standings.Where(e => e.SeasonId == SeasonId && e.DivisionId == divisionId).ToList();
            rows.Sort(SeasonEntry.Compare);
            return rows;
        }
    }
}
