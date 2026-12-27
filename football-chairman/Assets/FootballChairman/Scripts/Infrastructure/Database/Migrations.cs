using System;

namespace FootballChairman.Infrastructure
{
    /// <summary>
    /// Versioned schema changes. Never edit a script that has shipped: append a new one. The version a file has
    /// reached is stored in SQLite's user_version.
    /// </summary>
    public static class Migrations
    {
        public static int CurrentVersion => Scripts.Length;
        public static int VersionOf(SqliteDatabase db) => (int)db.ScalarLong("PRAGMA user_version");

        public static void Apply(SqliteDatabase db)
        {
            int version = VersionOf(db);
            if (version > CurrentVersion)
                throw new NotSupportedException("These saves were made by a newer version of the game. Update the app to open them.");
            for (; version < CurrentVersion; version++)
            {
                int next = version + 1;
                string script = Scripts[version];
                db.Transaction(() =>
                {
                    db.Execute(script);
                    db.Execute("PRAGMA user_version = " + next);
                });
            }
        }

        // Every table is keyed by (career_id, own ID), which gives each career its own namespace and makes it
        // impossible for a row in one career to refer to a row in another. Money is in minor units, dates are
        // yyyy-mm-dd text, and shares are basis points.
        private static readonly string[] Scripts =
        {
            // 1: Sprint 1 - career creation
            @"
CREATE TABLE careers (
    career_id INTEGER PRIMARY KEY,
    career_name TEXT NOT NULL,
    chairman_name TEXT NOT NULL,
    game_date TEXT NOT NULL,          -- not 'current_date': that is an SQLite keyword for the device's date
    current_season_id INTEGER NOT NULL,
    selected_club_id INTEGER NOT NULL,
    personal_funds INTEGER NOT NULL CHECK (personal_funds >= 0),
    currency_code TEXT NOT NULL,
    random_seed INTEGER NOT NULL,
    created_at TEXT NOT NULL,         -- device time, shown in the load list only
    last_saved_at TEXT NOT NULL,
    FOREIGN KEY (career_id, selected_club_id) REFERENCES clubs (career_id, club_id) DEFERRABLE INITIALLY DEFERRED,
    FOREIGN KEY (career_id, current_season_id) REFERENCES seasons (career_id, season_id) DEFERRABLE INITIALLY DEFERRED
) STRICT;
CREATE TABLE seasons (
    career_id INTEGER NOT NULL REFERENCES careers,
    season_id INTEGER NOT NULL,
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL,
    completed INTEGER NOT NULL,
    PRIMARY KEY (career_id, season_id)
) STRICT, WITHOUT ROWID;
CREATE TABLE divisions (
    career_id INTEGER NOT NULL REFERENCES careers,
    division_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    country TEXT NOT NULL,
    level INTEGER NOT NULL,
    club_count INTEGER NOT NULL,
    typical_ability INTEGER NOT NULL,
    typical_capacity INTEGER NOT NULL,
    base_reputation INTEGER NOT NULL,
    broadcasting INTEGER NOT NULL,
    sponsorship INTEGER NOT NULL,
    merchandise INTEGER NOT NULL,
    average_prize INTEGER NOT NULL,
    ticket_price INTEGER NOT NULL,
    minimum_capital INTEGER NOT NULL,
    PRIMARY KEY (career_id, division_id)
) STRICT, WITHOUT ROWID;
CREATE TABLE stadiums (
    career_id INTEGER NOT NULL REFERENCES careers,
    stadium_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    capacity INTEGER NOT NULL CHECK (capacity > 0),
    condition INTEGER NOT NULL CHECK (condition BETWEEN 0 AND 100),
    ticket_price INTEGER NOT NULL,
    PRIMARY KEY (career_id, stadium_id)
) STRICT, WITHOUT ROWID;
CREATE TABLE clubs (
    career_id INTEGER NOT NULL REFERENCES careers,
    club_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    short_name TEXT NOT NULL,
    nickname TEXT NOT NULL,
    city TEXT NOT NULL,
    country TEXT NOT NULL,
    primary_colour TEXT NOT NULL,
    secondary_colour TEXT NOT NULL,
    badge TEXT NOT NULL,
    home_kit TEXT NOT NULL,
    away_kit TEXT NOT NULL,
    division_id INTEGER NOT NULL,
    stadium_id INTEGER NOT NULL,
    club_status TEXT NOT NULL CHECK (club_status IN ('Active', 'Administration', 'Dissolved')),
    reputation INTEGER NOT NULL CHECK (reputation BETWEEN 0 AND 100),
    supporter_satisfaction INTEGER NOT NULL CHECK (supporter_satisfaction BETWEEN 0 AND 100),
    training_facilities INTEGER NOT NULL CHECK (training_facilities BETWEEN 0 AND 100),
    ambition TEXT NOT NULL,
    target_position INTEGER NOT NULL,
    balance INTEGER NOT NULL,         -- copies of ledger balances, checked against the ledger on load
    debt INTEGER NOT NULL,
    PRIMARY KEY (career_id, club_id),
    FOREIGN KEY (career_id, division_id) REFERENCES divisions,
    FOREIGN KEY (career_id, stadium_id) REFERENCES stadiums
) STRICT, WITHOUT ROWID;
CREATE UNIQUE INDEX ix_clubs_name ON clubs (career_id, name COLLATE NOCASE);
CREATE TABLE season_standings (
    career_id INTEGER NOT NULL REFERENCES careers,
    standing_id INTEGER NOT NULL,
    season_id INTEGER NOT NULL,
    division_id INTEGER NOT NULL,
    club_id INTEGER NOT NULL,
    won INTEGER NOT NULL,
    drawn INTEGER NOT NULL,
    lost INTEGER NOT NULL,
    goals_for INTEGER NOT NULL,
    goals_against INTEGER NOT NULL,
    points_deducted INTEGER NOT NULL,
    final_position INTEGER NOT NULL,
    PRIMARY KEY (career_id, standing_id),
    FOREIGN KEY (career_id, season_id) REFERENCES seasons,
    FOREIGN KEY (career_id, division_id) REFERENCES divisions,
    FOREIGN KEY (career_id, club_id) REFERENCES clubs
) STRICT, WITHOUT ROWID;
CREATE UNIQUE INDEX ix_standings_club ON season_standings (career_id, season_id, club_id);
CREATE TABLE people (
    career_id INTEGER NOT NULL REFERENCES careers,
    person_id INTEGER NOT NULL,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    birth_date TEXT NOT NULL,
    nationality TEXT NOT NULL,
    reputation INTEGER NOT NULL,
    personality TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('Player', 'Manager', 'Executive')),
    status TEXT NOT NULL CHECK (status IN ('Active', 'Unemployed', 'Retired')),
    PRIMARY KEY (career_id, person_id)
) STRICT, WITHOUT ROWID;
CREATE TABLE player_profiles (
    career_id INTEGER NOT NULL,
    person_id INTEGER NOT NULL,
    position TEXT NOT NULL,
    ability INTEGER NOT NULL CHECK (ability BETWEEN 0 AND 100),
    potential INTEGER NOT NULL CHECK (potential BETWEEN 0 AND 100),
    fitness INTEGER NOT NULL CHECK (fitness BETWEEN 0 AND 100),
    morale INTEGER NOT NULL CHECK (morale BETWEEN 0 AND 100),
    preferred_foot TEXT NOT NULL,
    injury_status TEXT NOT NULL,
    development_rate INTEGER NOT NULL, -- percent
    PRIMARY KEY (career_id, person_id),
    FOREIGN KEY (career_id, person_id) REFERENCES people
) STRICT, WITHOUT ROWID;
CREATE TABLE manager_profiles (
    career_id INTEGER NOT NULL,
    person_id INTEGER NOT NULL,
    tactical_ability INTEGER NOT NULL,
    man_management INTEGER NOT NULL,
    player_development INTEGER NOT NULL,
    financial_discipline INTEGER NOT NULL,
    adaptability INTEGER NOT NULL,
    experience INTEGER NOT NULL,
    PRIMARY KEY (career_id, person_id),
    FOREIGN KEY (career_id, person_id) REFERENCES people
) STRICT, WITHOUT ROWID;
CREATE TABLE executive_profiles (
    career_id INTEGER NOT NULL,
    person_id INTEGER NOT NULL,
    department TEXT NOT NULL,
    competence INTEGER NOT NULL,
    PRIMARY KEY (career_id, person_id),
    FOREIGN KEY (career_id, person_id) REFERENCES people
) STRICT, WITHOUT ROWID;
CREATE TABLE contracts (
    career_id INTEGER NOT NULL REFERENCES careers,
    contract_id INTEGER NOT NULL,
    person_id INTEGER NOT NULL,
    club_id INTEGER NOT NULL,
    role TEXT NOT NULL,
    start_date TEXT NOT NULL,
    expiry_date TEXT NOT NULL,
    weekly_wage INTEGER NOT NULL CHECK (weekly_wage >= 0),
    signing_bonus INTEGER NOT NULL,
    release_clause INTEGER NOT NULL,
    contract_status TEXT NOT NULL CHECK (contract_status IN ('Active', 'Ended')),
    PRIMARY KEY (career_id, contract_id),
    FOREIGN KEY (career_id, person_id) REFERENCES people,
    FOREIGN KEY (career_id, club_id) REFERENCES clubs
) STRICT, WITHOUT ROWID;
CREATE INDEX ix_contracts_club ON contracts (career_id, club_id, contract_status);
CREATE UNIQUE INDEX ix_contracts_one_active ON contracts (career_id, person_id) WHERE contract_status = 'Active';
CREATE TABLE ownerships (
    career_id INTEGER NOT NULL REFERENCES careers,
    ownership_id INTEGER NOT NULL,
    club_id INTEGER NOT NULL,
    owner_name TEXT NOT NULL,
    ownership_type TEXT NOT NULL,
    share_basis_points INTEGER NOT NULL CHECK (share_basis_points BETWEEN 1 AND 10000),
    voting_basis_points INTEGER NOT NULL CHECK (voting_basis_points BETWEEN 0 AND 10000),
    investment_amount INTEGER NOT NULL,
    acquired_on TEXT NOT NULL,
    closed_on TEXT NOT NULL,          -- empty while the stake is held
    PRIMARY KEY (career_id, ownership_id),
    FOREIGN KEY (career_id, club_id) REFERENCES clubs
) STRICT, WITHOUT ROWID;
CREATE INDEX ix_ownerships_club ON ownerships (career_id, club_id);
CREATE TABLE financial_transactions (
    career_id INTEGER NOT NULL REFERENCES careers,
    transaction_id INTEGER NOT NULL,
    club_id INTEGER NOT NULL,
    season_id INTEGER NOT NULL,
    transaction_date TEXT NOT NULL,
    transaction_type TEXT NOT NULL,
    description TEXT NOT NULL,
    PRIMARY KEY (career_id, transaction_id),
    FOREIGN KEY (career_id, club_id) REFERENCES clubs,
    FOREIGN KEY (career_id, season_id) REFERENCES seasons
) STRICT, WITHOUT ROWID;
CREATE INDEX ix_transactions_club ON financial_transactions (career_id, club_id, transaction_date);
CREATE TABLE financial_accounts (     -- the chart of accounts, common to every club
    account_code TEXT PRIMARY KEY,
    account_type TEXT NOT NULL CHECK (account_type IN ('Asset', 'Liability', 'Equity', 'Income', 'Expense'))
) STRICT, WITHOUT ROWID;
CREATE TABLE journal_lines (
    career_id INTEGER NOT NULL,
    transaction_id INTEGER NOT NULL,
    line_number INTEGER NOT NULL,
    account_code TEXT NOT NULL REFERENCES financial_accounts,
    debit INTEGER NOT NULL CHECK (debit >= 0),
    credit INTEGER NOT NULL CHECK (credit >= 0),
    PRIMARY KEY (career_id, transaction_id, line_number),
    FOREIGN KEY (career_id, transaction_id) REFERENCES financial_transactions,
    CHECK ((debit = 0) <> (credit = 0))
) STRICT, WITHOUT ROWID;
CREATE TRIGGER journal_lines_are_final BEFORE UPDATE ON journal_lines
    BEGIN SELECT RAISE(ABORT, 'Ledger entries cannot be changed'); END;
CREATE TRIGGER transactions_are_final BEFORE UPDATE ON financial_transactions
    BEGIN SELECT RAISE(ABORT, 'Ledger entries cannot be changed'); END;
"
        };
    }
}
