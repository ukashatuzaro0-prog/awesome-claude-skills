using System.Linq;
using FootballChairman.Core;

namespace FootballChairman.Domain.Clubs
{
    /// <summary>Full-season estimates from a club's division, size and commitments.</summary>
    public static class ClubEconomics
    {
        public const int LoanInterestPercent = 6;

        public static Money AnnualRevenue(GameSession s, Club club)
        {
            var d = s.Divisions[club.DivisionId];
            var stadium = s.Stadiums[club.StadiumId];
            int homeGames = d.ClubCount - 1;
            long fill = 40 + club.SupporterSatisfaction / 2;
            var gate = stadium.TicketPrice * (stadium.Capacity * fill / 100) * homeGames;
            // Commercial income follows the club's standing relative to its division.
            long standing = 100 + (club.Reputation - d.BaseReputation) * 3;
            return d.Broadcasting + d.AveragePrize + gate + (d.Sponsorship + d.Merchandise).Percent(standing);
        }

        public static Money AnnualWages(GameSession s, int clubId) =>
            s.ActiveContracts(clubId).Aggregate(Money.Zero, (sum, c) => sum + c.AnnualWage);

        public static Money AnnualExpenses(GameSession s, Club club)
        {
            var running = AnnualRevenue(s, club).Percent(18);
            var maintenance = Money.Pounds(60) * s.Stadiums[club.StadiumId].Capacity;
            return AnnualWages(s, club.Id) + running + maintenance + club.Debt.Percent(LoanInterestPercent);
        }

        /// <summary>What the whole club is worth to a buyer: a revenue multiple, plus cash, less debt.</summary>
        public static Money Valuation(GameSession s, Club club)
        {
            var revenue = AnnualRevenue(s, club);
            return Money.Max(revenue.Percent(150) + club.Cash - club.Debt, revenue.Percent(20));
        }
    }
}
