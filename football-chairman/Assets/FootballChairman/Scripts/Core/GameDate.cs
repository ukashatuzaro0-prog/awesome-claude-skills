using System;
using System.Globalization;

namespace FootballChairman.Core
{
    /// <summary>A calendar day. The default value means "no date".</summary>
    public readonly struct GameDate : IEquatable<GameDate>, IComparable<GameDate>
    {
        private readonly int _day; // days since 0001-01-01, plus one so that default is "none"
        private GameDate(int day) { _day = day; }

        public static GameDate Of(int year, int month, int day) => From(new DateTime(year, month, day));
        private static GameDate From(DateTime d) => new GameDate((int)(d.Ticks / TimeSpan.TicksPerDay) + 1);
        private DateTime Value => new DateTime((_day - 1) * TimeSpan.TicksPerDay);

        public bool IsNone => _day == 0;
        public int DayNumber => _day;
        public int Year => Value.Year;
        public int Month => Value.Month;
        public int Day => Value.Day;
        public DayOfWeek DayOfWeek => Value.DayOfWeek;
        public GameDate AddDays(int n) => new GameDate(_day + n);
        public GameDate AddMonths(int n) => From(Value.AddMonths(n));
        public GameDate MonthEnd => Of(Year, Month, DateTime.DaysInMonth(Year, Month));

        /// <summary>Whole years between two dates, e.g. an age.</summary>
        public int YearsSince(GameDate earlier)
        {
            int years = Year - earlier.Year;
            return Month < earlier.Month || (Month == earlier.Month && Day < earlier.Day) ? years - 1 : years;
        }

        /// <summary>Calendar months from this date's month up to and including the other's.</summary>
        public int MonthsThrough(GameDate end) => (end.Year - Year) * 12 + end.Month - Month + 1;

        public static bool operator <(GameDate a, GameDate b) => a._day < b._day;
        public static bool operator >(GameDate a, GameDate b) => a._day > b._day;
        public static bool operator <=(GameDate a, GameDate b) => a._day <= b._day;
        public static bool operator >=(GameDate a, GameDate b) => a._day >= b._day;
        public static bool operator ==(GameDate a, GameDate b) => a._day == b._day;
        public static bool operator !=(GameDate a, GameDate b) => a._day != b._day;
        public bool Equals(GameDate other) => _day == other._day;
        public override bool Equals(object obj) => obj is GameDate d && Equals(d);
        public override int GetHashCode() => _day;
        public int CompareTo(GameDate other) => _day.CompareTo(other._day);

        public override string ToString() =>
            IsNone ? "" : Value.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);

        public static GameDate Parse(string s) => string.IsNullOrEmpty(s)
            ? default
            : From(DateTime.ParseExact(s, "yyyy-MM-dd", CultureInfo.InvariantCulture));
    }
}
