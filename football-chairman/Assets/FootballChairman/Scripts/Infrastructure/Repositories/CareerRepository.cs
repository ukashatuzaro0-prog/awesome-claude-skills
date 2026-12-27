using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using FootballChairman.Core;
using FootballChairman.Domain.Clubs;
using FootballChairman.Domain.Competitions;
using FootballChairman.Domain.Finance;
using FootballChairman.Domain.Players;

namespace FootballChairman.Infrastructure
{
    public sealed class CareerSummary
    {
        public int CareerId;
        public string CareerName, ChairmanName, ClubName, LastSavedAt;
        public GameDate GameDate;
    }

    /// <summary>Stores and restores whole careers.</summary>
    public sealed class CareerRepository
    {
        private readonly SqliteDatabase _db;
        public CareerRepository(SqliteDatabase db) { _db = db; }

        public IReadOnlyList<CareerSummary> List()
        {
            var list = new List<CareerSummary>();
            using (var st = _db.Prepare(@"SELECT c.career_id, c.career_name, c.chairman_name, k.name, c.last_saved_at, c.game_date
                FROM careers c JOIN clubs k ON k.career_id = c.career_id AND k.club_id = c.selected_club_id
                ORDER BY c.last_saved_at DESC, c.career_id DESC"))
                while (st.Step())
                    list.Add(new CareerSummary
                    {
                        CareerId = st.Int(0), CareerName = st.Text(1), ChairmanName = st.Text(2), ClubName = st.Text(3),
                        LastSavedAt = st.Text(4), GameDate = GameDate.Parse(st.Text(5))
                    });
            return list;
        }

        /// <param name="deviceTime">Only for the "last saved" label; the simulation never sees it.</param>
        public void Save(GameSession s, DateTime deviceTime)
        {
            int id = s.CareerId;
            _db.Transaction(() =>
            {
                string now = deviceTime.ToUniversalTime().ToString("yyyy-MM-dd'T'HH:mm:ss'Z'", System.Globalization.CultureInfo.InvariantCulture);
                if (id == 0)
                {
                    _db.Execute(@"INSERT INTO careers (career_name, chairman_name, game_date, current_season_id, selected_club_id,
                            personal_funds, currency_code, random_seed, created_at, last_saved_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                        s.CareerName, s.ChairmanName, s.Clock.Today.ToString(), s.SeasonId, s.ClubId, s.PersonalFunds.Minor, s.CurrencyCode, s.Seed, now, now);
                    id = (int)_db.ScalarLong("SELECT last_insert_rowid()");
                }
                else
                {
                    _db.Execute(@"UPDATE careers SET career_name = ?, chairman_name = ?, game_date = ?, current_season_id = ?,
                            selected_club_id = ?, personal_funds = ?, last_saved_at = ? WHERE career_id = ?",
                        s.CareerName, s.ChairmanName, s.Clock.Today.ToString(), s.SeasonId, s.ClubId, s.PersonalFunds.Minor, now, id);
                }

                Seasons.Save(_db, id, s.Seasons);
                Divisions.Save(_db, id, s.Divisions);
                Stadiums.Save(_db, id, s.Stadiums);
                Clubs.Save(_db, id, s.Clubs.Select(c => new ClubRow { Club = c, Balance = c.Cash, Debt = c.Debt }));
                Standings.Save(_db, id, s.Standings);
                People.Save(_db, id, s.People);
                Players.Save(_db, id, s.People.Where(p => p.Player != null).Select(p => new ProfileRow<PlayerProfile> { PersonId = p.Id, Profile = p.Player }));
                Managers.Save(_db, id, s.People.Where(p => p.Manager != null).Select(p => new ProfileRow<ManagerProfile> { PersonId = p.Id, Profile = p.Manager }));
                Executives.Save(_db, id, s.People.Where(p => p.Executive != null).Select(p => new ProfileRow<ExecutiveProfile> { PersonId = p.Id, Profile = p.Executive }));
                // Ended contracts first, so a person never briefly has two active ones.
                Contracts.Save(_db, id, s.Contracts.OrderBy(c => c.Status == ContractStatus.Active));
                Ownerships.Save(_db, id, s.Ownerships);
                SaveJournal(id, s);
            });
            s.CareerId = id; // only once the transaction has committed
        }

        /// <summary>The ledger is append-only, so only entries newer than the last stored one are written.</summary>
        private void SaveJournal(int careerId, GameSession s)
        {
            foreach (Account a in Enum.GetValues(typeof(Account)))
                _db.Execute("INSERT OR IGNORE INTO financial_accounts VALUES (?, ?)", a.ToString(), Accounts.TypeOf(a));
            long last = _db.ScalarLong("SELECT MAX(transaction_id) FROM financial_transactions WHERE career_id = ?", careerId);
            using (var entry = _db.Prepare("INSERT INTO financial_transactions VALUES (?, ?, ?, ?, ?, ?, ?)"))
            using (var line = _db.Prepare("INSERT INTO journal_lines VALUES (?, ?, ?, ?, ?, ?)"))
                foreach (var e in s.Journal.Where(e => e.Id > last))
                {
                    entry.Bind(careerId, e.Id, e.ClubId, e.SeasonId, e.Date.ToString(), e.Type, e.Description).Step();
                    for (int i = 0; i < e.Lines.Length; i++)
                    {
                        long amount = e.Lines[i].Amount.Minor;
                        line.Bind(careerId, e.Id, i + 1, e.Lines[i].Account.ToString(), Math.Max(amount, 0), Math.Max(-amount, 0)).Step();
                    }
                }
        }

        public GameSession Load(int careerId)
        {
            GameSession s;
            using (var st = _db.Prepare(@"SELECT game_date, career_name, chairman_name, currency_code, random_seed,
                    selected_club_id, current_season_id, personal_funds FROM careers WHERE career_id = ?"))
            {
                if (!st.Bind(careerId).Step()) throw new InvalidDataException("That career no longer exists.");
                s = new GameSession(GameDate.Parse(st.Text(0)))
                {
                    CareerId = careerId, CareerName = st.Text(1), ChairmanName = st.Text(2), CurrencyCode = st.Text(3),
                    Seed = st.Long(4), ClubId = st.Int(5), SeasonId = st.Int(6), PersonalFunds = new Money(st.Long(7))
                };
            }

            foreach (var x in Seasons.Load(_db, careerId)) s.Seasons.Restore(x);
            foreach (var x in Divisions.Load(_db, careerId)) s.Divisions.Restore(x);
            foreach (var x in Stadiums.Load(_db, careerId)) s.Stadiums.Restore(x);
            var clubs = Clubs.Load(_db, careerId).ToList();
            foreach (var x in clubs) s.Clubs.Restore(x.Club);
            foreach (var x in Standings.Load(_db, careerId)) s.Standings.Restore(x);
            foreach (var x in People.Load(_db, careerId)) s.People.Restore(x);
            foreach (var x in Players.Load(_db, careerId)) s.People[x.PersonId].Player = x.Profile;
            foreach (var x in Managers.Load(_db, careerId)) s.People[x.PersonId].Manager = x.Profile;
            foreach (var x in Executives.Load(_db, careerId)) s.People[x.PersonId].Executive = x.Profile;
            foreach (var x in Contracts.Load(_db, careerId)) s.Contracts.Restore(x);
            foreach (var x in Ownerships.Load(_db, careerId)) s.Ownerships.Restore(x);
            LoadJournal(careerId, s);

            foreach (var c in clubs)
                if (c.Club.Cash != c.Balance || c.Club.Debt != c.Debt)
                    throw new InvalidDataException($"{c.Club.Name}'s saved balance does not match its ledger.");
            return s;
        }

        private void LoadJournal(int careerId, GameSession s)
        {
            var lines = new Dictionary<int, List<LedgerLine>>();
            using (var st = _db.Prepare("SELECT transaction_id, account_code, debit - credit FROM journal_lines WHERE career_id = ? ORDER BY transaction_id, line_number"))
            {
                st.Bind(careerId);
                while (st.Step())
                {
                    if (!lines.TryGetValue(st.Int(0), out var list)) lines[st.Int(0)] = list = new List<LedgerLine>();
                    list.Add(new LedgerLine((Account)Enum.Parse(typeof(Account), st.Text(1)), new Money(st.Long(2))));
                }
            }
            using (var st = _db.Prepare(@"SELECT transaction_id, club_id, season_id, transaction_date, transaction_type, description
                FROM financial_transactions WHERE career_id = ? ORDER BY transaction_id"))
            {
                st.Bind(careerId);
                while (st.Step())
                {
                    var e = new JournalEntry
                    {
                        Id = st.Int(0), ClubId = st.Int(1), SeasonId = st.Int(2), Date = GameDate.Parse(st.Text(3)),
                        Type = st.Text(4), Description = st.Text(5),
                        Lines = lines.TryGetValue(st.Int(0), out var l) ? l.ToArray() : Array.Empty<LedgerLine>()
                    };
                    s.Journal.Restore(e);
                    s.Finance.Apply(e);
                }
            }
        }

        // ---- Table definitions ----

        private sealed class ClubRow { public Club Club = new Club(); public Money Balance, Debt; }
        private sealed class ProfileRow<P> where P : new() { public int PersonId; public P Profile = new P(); }

        private static TableMap<T> Map<T>(string table, string id) where T : Entity, new() =>
            new TableMap<T>(table, id, e => e.Id, (e, v) => e.Id = v);
        private static TableMap<ProfileRow<P>> ProfileMap<P>(string table) where P : new() =>
            new TableMap<ProfileRow<P>>(table, "person_id", r => r.PersonId, (r, v) => r.PersonId = v);

        private static readonly TableMap<Season> Seasons = Map<Season>("seasons", "season_id")
            .Date("start_date", x => x.StartDate, (x, v) => x.StartDate = v)
            .Date("end_date", x => x.EndDate, (x, v) => x.EndDate = v)
            .Int("completed", x => x.Completed ? 1 : 0, (x, v) => x.Completed = v != 0);

        private static readonly TableMap<Division> Divisions = Map<Division>("divisions", "division_id")
            .Text("name", x => x.Name, (x, v) => x.Name = v)
            .Text("country", x => x.Country, (x, v) => x.Country = v)
            .Int("level", x => x.Level, (x, v) => x.Level = v)
            .Int("club_count", x => x.ClubCount, (x, v) => x.ClubCount = v)
            .Int("typical_ability", x => x.TypicalAbility, (x, v) => x.TypicalAbility = v)
            .Int("typical_capacity", x => x.TypicalCapacity, (x, v) => x.TypicalCapacity = v)
            .Int("base_reputation", x => x.BaseReputation, (x, v) => x.BaseReputation = v)
            .Money("broadcasting", x => x.Broadcasting, (x, v) => x.Broadcasting = v)
            .Money("sponsorship", x => x.Sponsorship, (x, v) => x.Sponsorship = v)
            .Money("merchandise", x => x.Merchandise, (x, v) => x.Merchandise = v)
            .Money("average_prize", x => x.AveragePrize, (x, v) => x.AveragePrize = v)
            .Money("ticket_price", x => x.TicketPrice, (x, v) => x.TicketPrice = v)
            .Money("minimum_capital", x => x.MinimumCapital, (x, v) => x.MinimumCapital = v);

        private static readonly TableMap<Stadium> Stadiums = Map<Stadium>("stadiums", "stadium_id")
            .Text("name", x => x.Name, (x, v) => x.Name = v)
            .Int("capacity", x => x.Capacity, (x, v) => x.Capacity = v)
            .Int("condition", x => x.Condition, (x, v) => x.Condition = v)
            .Money("ticket_price", x => x.TicketPrice, (x, v) => x.TicketPrice = v);

        private static readonly TableMap<ClubRow> Clubs = new TableMap<ClubRow>("clubs", "club_id", r => r.Club.Id, (r, v) => r.Club.Id = v)
            .Text("name", x => x.Club.Name, (x, v) => x.Club.Name = v)
            .Text("short_name", x => x.Club.ShortName, (x, v) => x.Club.ShortName = v)
            .Text("nickname", x => x.Club.Nickname, (x, v) => x.Club.Nickname = v)
            .Text("city", x => x.Club.City, (x, v) => x.Club.City = v)
            .Text("country", x => x.Club.Country, (x, v) => x.Club.Country = v)
            .Text("primary_colour", x => x.Club.PrimaryColour, (x, v) => x.Club.PrimaryColour = v)
            .Text("secondary_colour", x => x.Club.SecondaryColour, (x, v) => x.Club.SecondaryColour = v)
            .Text("badge", x => x.Club.Badge, (x, v) => x.Club.Badge = v)
            .Text("home_kit", x => x.Club.HomeKit, (x, v) => x.Club.HomeKit = v)
            .Text("away_kit", x => x.Club.AwayKit, (x, v) => x.Club.AwayKit = v)
            .Int("division_id", x => x.Club.DivisionId, (x, v) => x.Club.DivisionId = v)
            .Int("stadium_id", x => x.Club.StadiumId, (x, v) => x.Club.StadiumId = v)
            .Enum("club_status", x => x.Club.Status, (x, v) => x.Club.Status = v)
            .Int("reputation", x => x.Club.Reputation, (x, v) => x.Club.Reputation = v)
            .Int("supporter_satisfaction", x => x.Club.SupporterSatisfaction, (x, v) => x.Club.SupporterSatisfaction = v)
            .Int("training_facilities", x => x.Club.TrainingFacilities, (x, v) => x.Club.TrainingFacilities = v)
            .Enum("ambition", x => x.Club.Ambition, (x, v) => x.Club.Ambition = v)
            .Int("target_position", x => x.Club.TargetPosition, (x, v) => x.Club.TargetPosition = v)
            .Money("balance", x => x.Balance, (x, v) => x.Balance = v)
            .Money("debt", x => x.Debt, (x, v) => x.Debt = v);

        private static readonly TableMap<SeasonEntry> Standings = Map<SeasonEntry>("season_standings", "standing_id")
            .Int("season_id", x => x.SeasonId, (x, v) => x.SeasonId = v)
            .Int("division_id", x => x.DivisionId, (x, v) => x.DivisionId = v)
            .Int("club_id", x => x.ClubId, (x, v) => x.ClubId = v)
            .Int("won", x => x.Won, (x, v) => x.Won = v)
            .Int("drawn", x => x.Drawn, (x, v) => x.Drawn = v)
            .Int("lost", x => x.Lost, (x, v) => x.Lost = v)
            .Int("goals_for", x => x.GoalsFor, (x, v) => x.GoalsFor = v)
            .Int("goals_against", x => x.GoalsAgainst, (x, v) => x.GoalsAgainst = v)
            .Int("points_deducted", x => x.PointsDeducted, (x, v) => x.PointsDeducted = v)
            .Int("final_position", x => x.FinalPosition, (x, v) => x.FinalPosition = v);

        private static readonly TableMap<Person> People = Map<Person>("people", "person_id")
            .Text("first_name", x => x.FirstName, (x, v) => x.FirstName = v)
            .Text("last_name", x => x.LastName, (x, v) => x.LastName = v)
            .Date("birth_date", x => x.BirthDate, (x, v) => x.BirthDate = v)
            .Text("nationality", x => x.Nationality, (x, v) => x.Nationality = v)
            .Int("reputation", x => x.Reputation, (x, v) => x.Reputation = v)
            .Text("personality", x => x.Personality, (x, v) => x.Personality = v)
            .Enum("role", x => x.Role, (x, v) => x.Role = v)
            .Enum("status", x => x.Status, (x, v) => x.Status = v);

        private static readonly TableMap<ProfileRow<PlayerProfile>> Players = ProfileMap<PlayerProfile>("player_profiles")
            .Enum("position", x => x.Profile.Position, (x, v) => x.Profile.Position = v)
            .Int("ability", x => x.Profile.Ability, (x, v) => x.Profile.Ability = v)
            .Int("potential", x => x.Profile.Potential, (x, v) => x.Profile.Potential = v)
            .Int("fitness", x => x.Profile.Fitness, (x, v) => x.Profile.Fitness = v)
            .Int("morale", x => x.Profile.Morale, (x, v) => x.Profile.Morale = v)
            .Text("preferred_foot", x => x.Profile.PreferredFoot, (x, v) => x.Profile.PreferredFoot = v)
            .Text("injury_status", x => x.Profile.InjuryStatus, (x, v) => x.Profile.InjuryStatus = v)
            .Int("development_rate", x => x.Profile.DevelopmentRate, (x, v) => x.Profile.DevelopmentRate = v);

        private static readonly TableMap<ProfileRow<ManagerProfile>> Managers = ProfileMap<ManagerProfile>("manager_profiles")
            .Int("tactical_ability", x => x.Profile.TacticalAbility, (x, v) => x.Profile.TacticalAbility = v)
            .Int("man_management", x => x.Profile.ManManagement, (x, v) => x.Profile.ManManagement = v)
            .Int("player_development", x => x.Profile.PlayerDevelopment, (x, v) => x.Profile.PlayerDevelopment = v)
            .Int("financial_discipline", x => x.Profile.FinancialDiscipline, (x, v) => x.Profile.FinancialDiscipline = v)
            .Int("adaptability", x => x.Profile.Adaptability, (x, v) => x.Profile.Adaptability = v)
            .Int("experience", x => x.Profile.Experience, (x, v) => x.Profile.Experience = v);

        private static readonly TableMap<ProfileRow<ExecutiveProfile>> Executives = ProfileMap<ExecutiveProfile>("executive_profiles")
            .Enum("department", x => x.Profile.Department, (x, v) => x.Profile.Department = v)
            .Int("competence", x => x.Profile.Competence, (x, v) => x.Profile.Competence = v);

        private static readonly TableMap<Contract> Contracts = Map<Contract>("contracts", "contract_id")
            .Int("person_id", x => x.PersonId, (x, v) => x.PersonId = v)
            .Int("club_id", x => x.ClubId, (x, v) => x.ClubId = v)
            .Enum("role", x => x.Role, (x, v) => x.Role = v)
            .Date("start_date", x => x.StartDate, (x, v) => x.StartDate = v)
            .Date("expiry_date", x => x.EndDate, (x, v) => x.EndDate = v)
            .Money("weekly_wage", x => x.WeeklyWage, (x, v) => x.WeeklyWage = v)
            .Money("signing_bonus", x => x.SigningBonus, (x, v) => x.SigningBonus = v)
            .Money("release_clause", x => x.ReleaseClause, (x, v) => x.ReleaseClause = v)
            .Enum("contract_status", x => x.Status, (x, v) => x.Status = v);

        private static readonly TableMap<Ownership> Ownerships = Map<Ownership>("ownerships", "ownership_id")
            .Int("club_id", x => x.ClubId, (x, v) => x.ClubId = v)
            .Text("owner_name", x => x.OwnerName, (x, v) => x.OwnerName = v)
            .Enum("ownership_type", x => x.Type, (x, v) => x.Type = v)
            .Int("share_basis_points", x => x.ShareBasisPoints, (x, v) => x.ShareBasisPoints = v)
            .Int("voting_basis_points", x => x.VotingBasisPoints, (x, v) => x.VotingBasisPoints = v)
            .Money("investment_amount", x => x.InvestmentAmount, (x, v) => x.InvestmentAmount = v)
            .Date("acquired_on", x => x.AcquiredOn, (x, v) => x.AcquiredOn = v)
            .Date("closed_on", x => x.ClosedOn, (x, v) => x.ClosedOn = v);
    }
}
