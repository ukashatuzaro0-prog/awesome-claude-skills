using System;
using System.IO;
using System.Linq;
using System.Text;
using FootballChairman.App;
using FootballChairman.Core;
using FootballChairman.Domain.Clubs;
using FootballChairman.Domain.Finance;
using FootballChairman.Infrastructure;

namespace FootballChairman.Tests
{
    internal static class TestWorld
    {
        public static readonly DateTime Now = new DateTime(2030, 1, 2, 3, 4, 5, DateTimeKind.Utc);
        private static readonly Lazy<string> JsonText = new Lazy<string>(FindJson);
        public static string Json => JsonText.Value;
        public static WorldData Data => WorldData.Parse(Json);

        private static string FindJson()
        {
            const string file = "Assets/FootballChairman/Data/Resources/FootballChairman/world.json";
            // Unity runs tests from the project root, dotnet from a build folder beneath it.
            for (var dir = new DirectoryInfo(Directory.GetCurrentDirectory()); dir != null; dir = dir.Parent)
                if (File.Exists(Path.Combine(dir.FullName, file))) return File.ReadAllText(Path.Combine(dir.FullName, file));
            throw new FileNotFoundException(file);
        }

        public static CareerDetails Career(long seed = 7) =>
            new CareerDetails { CareerName = "My career", ChairmanName = "Alex O'Neill", CurrencyCode = "GBP", Seed = seed };

        public static NewClubRequest NewClub(long seed = 7) => new NewClubRequest
        {
            Career = Career(seed), Name = "Rivermouth Athletic", ShortName = "RIV", Nickname = "The Otters", City = "Rivermouth",
            Country = "England", StadiumName = "Quay Lane", PrimaryColour = "#1D4ED8", SecondaryColour = "#FFFFFF",
            Badge = "Shield", HomeKit = "Stripes", AwayKit = "Plain", DivisionLevel = 2,
            Ownership = OwnershipStructure.SoleOwner, InitialCapital = Money.Pounds(5_000_000), Ambition = ClubAmbition.Promotion
        };

        public static GameSession Created(long seed = 7) => new ClubCreationService(Data).Create(NewClub(seed));

        /// <summary>Every fact about a career except its save slot, as text, so two can be compared exactly.</summary>
        public static string Describe(GameSession s)
        {
            var b = new StringBuilder();
            b.AppendLine($"{s.CareerName}|{s.ChairmanName}|{s.CurrencyCode}|{s.Seed}|{s.ClubId}|{s.SeasonId}|{s.PersonalFunds.Minor}|{s.Clock.Today}");
            foreach (var table in new System.Collections.IEnumerable[] { s.Seasons, s.Divisions, s.Stadiums, s.Clubs, s.Standings, s.People, s.Contracts, s.Ownerships, s.Journal })
                foreach (var item in table) Append(b, item);
            foreach (var c in s.Clubs)
                b.AppendLine(string.Join(",", Enum.GetValues(typeof(Account)).Cast<Account>().Select(a => c.Books.Balance(a).Minor)));
            return b.ToString();
        }

        private static void Append(StringBuilder b, object o)
        {
            b.Append(o.GetType().Name);
            if (o is Entity e) b.Append('#').Append(e.Id);
            foreach (var f in o.GetType().GetFields())
            {
                object v = f.GetValue(o);
                b.Append('|').Append(f.Name).Append('=');
                if (v is LedgerLine[] lines) foreach (var l in lines) b.Append(l.Account).Append(l.Amount.Minor).Append(' ');
                else if (v != null && v.GetType().Name.EndsWith("Profile")) Append(b, v);
                else if (!(v is ClubBooks)) b.Append(v);
            }
            b.AppendLine();
        }
    }
}
