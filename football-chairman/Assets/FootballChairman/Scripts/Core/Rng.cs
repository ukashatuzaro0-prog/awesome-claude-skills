namespace FootballChairman.Core
{
    public enum RngStream { Clubs = 1, People, Ownership, Acquisition }

    /// <summary>
    /// Integer-only deterministic generator (SplitMix64). Each use derives its own stream from the career
    /// seed, the date and a subject ID, so there is no generator state to save, and adding a random draw to
    /// one system cannot disturb another.
    /// </summary>
    public sealed class Rng
    {
        private ulong _state;

        private Rng(ulong state) { _state = state; }

        public static Rng For(long seed, RngStream stream, int day, int subject = 0)
        {
            ulong h = Mix((ulong)seed);
            h = Mix(h ^ (ulong)stream);
            h = Mix(h ^ (uint)day);
            h = Mix(h ^ (uint)subject);
            return new Rng(h);
        }

        private static ulong Mix(ulong z)
        {
            unchecked
            {
                z += 0x9E3779B97F4A7C15UL;
                z = (z ^ (z >> 30)) * 0xBF58476D1CE4E5B9UL;
                z = (z ^ (z >> 27)) * 0x94D049BB133111EBUL;
                return z ^ (z >> 31);
            }
        }

        private uint NextUInt()
        {
            unchecked { _state += 0x9E3779B97F4A7C15UL; }
            return (uint)(Mix(_state) >> 32);
        }

        /// <summary>Uniform in [0, max).</summary>
        public int Below(int max) => (int)(((ulong)NextUInt() * (ulong)max) >> 32);

        /// <summary>Uniform in [min, max], both inclusive.</summary>
        public int Range(int min, int max) => min + Below(max - min + 1);

        /// <summary>Bell-shaped around the mean, never further from it than spread.</summary>
        public int Around(int mean, int spread) =>
            mean + (Range(-spread, spread) + Range(-spread, spread) + Range(-spread, spread)) / 3;

        public bool Chance(int percent) => Below(100) < percent;
        public T Pick<T>(System.Collections.Generic.IReadOnlyList<T> items) => items[Below(items.Count)];
    }
}
