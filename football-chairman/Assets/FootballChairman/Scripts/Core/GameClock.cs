using System;

namespace FootballChairman.Core
{
    /// <summary>Game time. It never reads the device clock and only moves forward.</summary>
    public sealed class GameClock
    {
        public GameDate Today { get; private set; }
        public GameClock(GameDate start)
        {
            if (start.IsNone) throw new ArgumentException("A start date is required.", nameof(start));
            Today = start;
        }

        public void AdvanceDays(int days)
        {
            if (days < 1) throw new ArgumentOutOfRangeException(nameof(days), "Time only moves forward.");
            Today = Today.AddDays(days);
        }
    }
}
