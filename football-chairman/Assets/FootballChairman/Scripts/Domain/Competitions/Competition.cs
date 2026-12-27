using FootballChairman.Core;

namespace FootballChairman.Domain.Competitions
{
    /// <summary>A division and its economics. Money figures are per club per season.</summary>
    public sealed class Division : Entity
    {
        public string Name = "", Country = "";
        public int Level, ClubCount, TypicalAbility, TypicalCapacity, BaseReputation;
        public Money Broadcasting, Sponsorship, Merchandise, AveragePrize, TicketPrice, MinimumCapital;
    }

    public sealed class Season : Entity
    {
        public GameDate StartDate, EndDate;
        public bool Completed;
    }

    /// <summary>One club's league record in one season. Kept forever.</summary>
    public sealed class SeasonEntry : Entity
    {
        public int SeasonId, DivisionId, ClubId;
        public int Won, Drawn, Lost, GoalsFor, GoalsAgainst, PointsDeducted, FinalPosition;
        public int Played => Won + Drawn + Lost;
        public int Points => Won * 3 + Drawn - PointsDeducted;
        public int GoalDifference => GoalsFor - GoalsAgainst;

        public static int Compare(SeasonEntry a, SeasonEntry b)
        {
            int c = b.Points.CompareTo(a.Points);
            if (c == 0) c = b.GoalDifference.CompareTo(a.GoalDifference);
            if (c == 0) c = b.GoalsFor.CompareTo(a.GoalsFor);
            // Before a ball is kicked every club is level, so order falls back to ID.
            return c != 0 ? c : a.ClubId.CompareTo(b.ClubId);
        }
    }
}
