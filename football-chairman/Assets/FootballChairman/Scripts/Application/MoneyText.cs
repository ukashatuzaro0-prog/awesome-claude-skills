using System;
using System.Globalization;
using FootballChairman.Core;

namespace FootballChairman.App
{
    public static class MoneyText
    {
        public static string Symbol(string code) => code == "GBP" ? "£" : code == "EUR" ? "€" : code == "USD" ? "$" : code + " ";

        /// <summary>For headline figures, e.g. £12.4m, £850k, -£300.</summary>
        public static string Short(Money m, string code)
        {
            decimal v = Math.Abs(m.Minor / 100m);
            string text = v >= 999_950m ? Trim(v / 1_000_000m, "0.0") + "m" : v >= 1000m ? Trim(v / 1000m, "0") + "k" : Trim(v, "0");
            return (m.Minor < 0 ? "-" : "") + Symbol(code) + text;
        }

        public static string Full(Money m, string code) =>
            (m.Minor < 0 ? "-" : "") + Symbol(code) + Math.Abs(m.Minor / 100m).ToString("N2", CultureInfo.InvariantCulture);

        /// <summary>Reads a typed amount in whole units, e.g. "12,500,000" or "£12.5m".</summary>
        public static bool TryParse(string text, out Money money)
        {
            money = Money.Zero;
            string t = (text ?? "").Trim().TrimStart('£', '€', '$').Replace(",", "").Replace(" ", "").ToLowerInvariant();
            decimal scale = t.EndsWith("m") ? 1_000_000m : t.EndsWith("k") ? 1000m : 1m;
            if (scale != 1m) t = t.Substring(0, t.Length - 1);
            if (!decimal.TryParse(t, NumberStyles.AllowDecimalPoint, CultureInfo.InvariantCulture, out decimal v) || v > 100_000_000_000m) return false;
            v *= scale;
            if (v > 100_000_000_000m) return false;
            money = new Money((long)(v * 100));
            return true;
        }

        private static string Trim(decimal v, string format)
        {
            string t = v.ToString(format, CultureInfo.InvariantCulture);
            return t.EndsWith(".0") ? t.Substring(0, t.Length - 2) : t;
        }
    }
}
