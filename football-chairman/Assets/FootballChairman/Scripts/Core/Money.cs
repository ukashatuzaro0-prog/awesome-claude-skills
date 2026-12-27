using System;
using System.Globalization;

namespace FootballChairman.Core
{
    /// <summary>An amount in integer minor units (pence). Never floating point.</summary>
    public readonly struct Money : IEquatable<Money>, IComparable<Money>
    {
        public readonly long Minor;
        public Money(long minor) { Minor = minor; }

        public static readonly Money Zero = new Money(0);
        public static Money Pounds(long pounds) => new Money(checked(pounds * 100));

        public static Money operator +(Money a, Money b) => new Money(checked(a.Minor + b.Minor));
        public static Money operator -(Money a, Money b) => new Money(checked(a.Minor - b.Minor));
        public static Money operator -(Money a) => new Money(-a.Minor);
        public static Money operator *(Money a, long n) => new Money(checked(a.Minor * n));
        public static Money operator /(Money a, long n) => new Money(a.Minor / n);
        public static bool operator <(Money a, Money b) => a.Minor < b.Minor;
        public static bool operator >(Money a, Money b) => a.Minor > b.Minor;
        public static bool operator <=(Money a, Money b) => a.Minor <= b.Minor;
        public static bool operator >=(Money a, Money b) => a.Minor >= b.Minor;
        public static bool operator ==(Money a, Money b) => a.Minor == b.Minor;
        public static bool operator !=(Money a, Money b) => a.Minor != b.Minor;

        public Money Percent(long percent) => new Money(checked(Minor * percent) / 100);
        public static Money Min(Money a, Money b) => a < b ? a : b;
        public static Money Max(Money a, Money b) => a > b ? a : b;
        public bool IsPositive => Minor > 0;

        public bool Equals(Money other) => Minor == other.Minor;
        public override bool Equals(object obj) => obj is Money m && Equals(m);
        public override int GetHashCode() => Minor.GetHashCode();
        public int CompareTo(Money other) => Minor.CompareTo(other.Minor);
        public override string ToString() => (Minor / 100m).ToString("N2", CultureInfo.InvariantCulture);
    }
}
