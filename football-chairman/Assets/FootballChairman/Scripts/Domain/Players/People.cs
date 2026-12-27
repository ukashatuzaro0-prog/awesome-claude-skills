using System;
using FootballChairman.Core;

namespace FootballChairman.Domain.Players
{
    public enum PersonStatus { Active, Unemployed, Retired }
    public enum PersonRole { Player, Manager, Executive }
    public enum Position { Goalkeeper, Defender, Midfielder, Forward }

    /// <summary>One table for players, managers and executives; exactly one profile is set.</summary>
    public sealed class Person : Entity
    {
        public string FirstName = "", LastName = "", Nationality = "", Personality = "";
        public GameDate BirthDate;
        public int Reputation;
        public PersonStatus Status;
        public PersonRole Role;
        public PlayerProfile Player;
        public ManagerProfile Manager;
        public ExecutiveProfile Executive;
        public string FullName => FirstName + " " + LastName;
        public int AgeOn(GameDate date) => date.YearsSince(BirthDate);
        public override string ToString() => FullName;
    }

    public sealed class PlayerProfile
    {
        public Position Position;
        public int Ability, Potential, Fitness = 100, Morale = 60;
        public string PreferredFoot = "Right";
        public string InjuryStatus = "Fit";
        /// <summary>Percent of the normal rate. An integer so results match on every device.</summary>
        public int DevelopmentRate = 100;
    }

    public sealed class ManagerProfile
    {
        public int TacticalAbility, ManManagement, PlayerDevelopment, FinancialDiscipline, Adaptability, Experience;
        public int Overall => (TacticalAbility * 2 + ManManagement + PlayerDevelopment + Adaptability) / 5;
    }

    public enum Department { ChiefExecutive, Sporting, Finance, Commercial, Academy, Stadium, Communications }

    public sealed class ExecutiveProfile
    {
        public Department Department;
        public int Competence;
    }

    public enum ContractStatus { Active, Ended }

    public sealed class Contract : Entity
    {
        public int ClubId, PersonId;
        public PersonRole Role;
        public GameDate StartDate, EndDate;
        public Money WeeklyWage, SigningBonus, ReleaseClause;
        public ContractStatus Status;
        public Money AnnualWage => WeeklyWage * 52;
    }

    public static class PlayerWages
    {
        public static Money Fair(int ability)
        {
            long a = Math.Max(ability, 10);
            return new Money(a * a * a * a / 8);
        }
    }
}
