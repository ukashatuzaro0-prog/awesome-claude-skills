using FootballChairman.Core;
using FootballChairman.Domain.Finance;

namespace FootballChairman.Domain.Clubs
{
    public enum ClubStatus { Active, Administration, Dissolved }
    public enum ClubAmbition { AvoidRelegation, MidTable, Promotion, WinTheLeague }

    public sealed class Club : Entity
    {
        public string Name = "", ShortName = "", Nickname = "", City = "", Country = "";
        public string PrimaryColour = "#FFFFFF", SecondaryColour = "#000000";
        public string Badge = "", HomeKit = "", AwayKit = "";
        public int DivisionId;
        public int StadiumId;
        public ClubStatus Status;

        /// <summary>All 0-100.</summary>
        public int Reputation, SupporterSatisfaction, TrainingFacilities;

        public ClubAmbition Ambition;
        public int TargetPosition;

        /// <summary>Read freely; only the finance engine can change it.</summary>
        public readonly ClubBooks Books = new ClubBooks();
        public Money Cash => Books.Balance(Account.Cash);
        public Money Debt => -Books.Balance(Account.Loans);
        public override string ToString() => Name;
    }

    public sealed class Stadium : Entity
    {
        public string Name = "";
        public int Capacity;
        public int Condition;
        public Money TicketPrice;
    }

    public enum OwnerType { Chairman, Investor, SupportersTrust, PreviousOwner }

    /// <summary>A holding in a club. ClosedOn is set when the stake is sold, so ownership history is kept.</summary>
    public sealed class Ownership : Entity
    {
        public const int WholeClub = 10000;

        public int ClubId;
        public string OwnerName = "";
        public OwnerType Type;
        /// <summary>Hundredths of a percent, so holdings can be checked to total exactly 100%.</summary>
        public int ShareBasisPoints, VotingBasisPoints;
        public Money InvestmentAmount;
        public GameDate AcquiredOn, ClosedOn;
        public bool IsCurrent => ClosedOn.IsNone;
    }
}
