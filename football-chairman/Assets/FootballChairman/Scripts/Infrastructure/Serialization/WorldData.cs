using System.Collections.Generic;
using System.Linq;
using FootballChairman.Core;
using FootballChairman.Domain.Competitions;

namespace FootballChairman.Infrastructure
{
    /// <summary>The fictional database and economy settings, read from world.json.</summary>
    public sealed class WorldData
    {
        public string Country;
        public int StartYear;
        public IReadOnlyList<string> Currencies, Towns, Suffixes, Nicknames, Grounds, Colours, Nationalities, Personalities, FirstNames, LastNames;
        public IReadOnlyList<Money> StartingBudgets;
        private Json _divisions;

        public static WorldData Parse(string json)
        {
            var j = Json.Parse(json);
            return new WorldData
            {
                Country = j["country"].Text, StartYear = j["startYear"].Int,
                Currencies = j["currencies"].Texts, Towns = j["towns"].Texts, Suffixes = j["suffixes"].Texts,
                Nicknames = j["nicknames"].Texts, Grounds = j["grounds"].Texts, Colours = j["colours"].Texts,
                Nationalities = j["nationalities"].Texts, Personalities = j["personalities"].Texts,
                FirstNames = j["firstNames"].Texts, LastNames = j["lastNames"].Texts,
                StartingBudgets = j["startingBudgets"].Items.Select(i => Money.Pounds(i.Int)).ToList(),
                _divisions = j["divisions"]
            };
        }

        /// <summary>Fresh, ordered top division first; a division's ID in a career equals its level.</summary>
        public List<Division> Divisions() => _divisions.Items.Select((d, i) => new Division
        {
            Name = d["name"].Text, Country = Country, Level = i + 1, ClubCount = d["clubs"].Int,
            TypicalAbility = d["typicalAbility"].Int, TypicalCapacity = d["typicalCapacity"].Int, BaseReputation = d["baseReputation"].Int,
            Broadcasting = Money.Pounds(d["broadcasting"].Int), Sponsorship = Money.Pounds(d["sponsorship"].Int),
            Merchandise = Money.Pounds(d["merchandise"].Int), AveragePrize = Money.Pounds(d["averagePrize"].Int),
            TicketPrice = Money.Pounds(d["ticketPrice"].Int), MinimumCapital = Money.Pounds(d["minimumCapital"].Int)
        }).ToList();
    }
}
