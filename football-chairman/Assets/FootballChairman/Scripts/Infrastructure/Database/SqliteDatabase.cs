using System;
using System.Runtime.InteropServices;
using System.Text;

namespace FootballChairman.Infrastructure
{
    public sealed class SqliteException : Exception
    {
        public readonly int Code;
        public SqliteException(int code, string message) : base($"SQLite error {code}: {message}") { Code = code; }
    }

    /// <summary>
    /// Minimal binding to the native SQLite library. The same code runs in the tests, the Unity editor and on
    /// devices; tools/fetch-sqlite.sh installs the native binaries. Not thread-safe: one connection, one thread.
    /// </summary>
    public sealed class SqliteDatabase : IDisposable
    {
        private IntPtr _db;

        public SqliteDatabase(string path)
        {
            const int readWriteCreate = 0x2 | 0x4;
            int rc = Native.sqlite3_open_v2(Native.Utf8(path), out _db, readWriteCreate, IntPtr.Zero);
            if (rc != Native.Ok)
            {
                var error = Error(rc);
                Dispose();
                throw error;
            }
        }

        /// <summary>Runs one or more statements that take no parameters.</summary>
        public void Execute(string sql) => Check(Native.sqlite3_exec(Handle, Native.Utf8(sql), IntPtr.Zero, IntPtr.Zero, IntPtr.Zero));

        /// <summary>Runs one statement. Parameters may be long, int, string or null.</summary>
        public void Execute(string sql, params object[] parameters)
        {
            using (var st = Prepare(sql)) st.Bind(parameters).Step();
        }

        public long ScalarLong(string sql, params object[] parameters)
        {
            using (var st = Prepare(sql)) return st.Bind(parameters).Step() ? st.Long(0) : 0;
        }

        public string ScalarText(string sql, params object[] parameters)
        {
            using (var st = Prepare(sql)) return st.Bind(parameters).Step() ? st.Text(0) : null;
        }

        public SqliteStatement Prepare(string sql)
        {
            Check(Native.sqlite3_prepare_v2(Handle, Native.Utf8(sql), -1, out var st, IntPtr.Zero));
            return new SqliteStatement(this, st);
        }

        /// <summary>Runs the work atomically: either all of it is stored or none of it is.</summary>
        public void Transaction(Action work)
        {
            Execute("BEGIN IMMEDIATE");
            try
            {
                work();
                Execute("COMMIT");
            }
            catch
            {
                // SQLite may already have rolled back by itself, e.g. when the disk is full.
                if (Native.sqlite3_get_autocommit(_db) == 0) Execute("ROLLBACK");
                throw;
            }
        }

        internal void Check(int rc) { if (rc != Native.Ok) throw Error(rc); }

        internal SqliteException Error(int rc) =>
            new SqliteException(rc, _db == IntPtr.Zero ? "cannot open" : Native.Text(Native.sqlite3_errmsg(_db), -1));

        private IntPtr Handle => _db != IntPtr.Zero ? _db : throw new ObjectDisposedException(nameof(SqliteDatabase));

        public void Dispose()
        {
            if (_db != IntPtr.Zero) Native.sqlite3_close_v2(_db);
            _db = IntPtr.Zero;
        }
    }

    public sealed class SqliteStatement : IDisposable
    {
        private readonly SqliteDatabase _db;
        private IntPtr _st;
        internal SqliteStatement(SqliteDatabase db, IntPtr st) { _db = db; _st = st; }

        /// <summary>Clears any previous run and binds every parameter, in order.</summary>
        public SqliteStatement Bind(params object[] values)
        {
            Native.sqlite3_reset(_st); // reports the previous step's error, which Step already threw
            if (Native.sqlite3_bind_parameter_count(_st) != values.Length)
                throw new ArgumentException("Wrong number of parameters.", nameof(values));
            for (int i = 0; i < values.Length; i++)
            {
                switch (values[i])
                {
                    case null: _db.Check(Native.sqlite3_bind_null(_st, i + 1)); break;
                    case int n: _db.Check(Native.sqlite3_bind_int64(_st, i + 1, n)); break;
                    case long n: _db.Check(Native.sqlite3_bind_int64(_st, i + 1, n)); break;
                    case string s:
                        var bytes = Native.Utf8(s);
                        _db.Check(Native.sqlite3_bind_text(_st, i + 1, bytes, bytes.Length - 1, Native.Transient));
                        break;
                    default: throw new ArgumentException($"Cannot store a {values[i].GetType().Name}.", nameof(values));
                }
            }
            return this;
        }

        /// <summary>True while there is a row to read.</summary>
        public bool Step()
        {
            int rc = Native.sqlite3_step(_st);
            if (rc == Native.Row) return true;
            if (rc == Native.Done) return false;
            throw _db.Error(rc);
        }

        public long Long(int column) => Native.sqlite3_column_int64(_st, column);
        public int Int(int column) => checked((int)Long(column));
        public string Text(int column)
        {
            var p = Native.sqlite3_column_text(_st, column);
            return p == IntPtr.Zero ? null : Native.Text(p, Native.sqlite3_column_bytes(_st, column));
        }

        public void Dispose()
        {
            if (_st != IntPtr.Zero) Native.sqlite3_finalize(_st);
            _st = IntPtr.Zero;
        }
    }

    internal static class Native
    {
        // iOS links native libraries into the app itself.
#if UNITY_IOS && !UNITY_EDITOR
        private const string Lib = "__Internal";
#else
        private const string Lib = "e_sqlite3";
#endif
        public const int Ok = 0, Row = 100, Done = 101;
        /// <summary>Tells SQLite to copy the text straight away.</summary>
        public static readonly IntPtr Transient = new IntPtr(-1);

        public static byte[] Utf8(string s)
        {
            var bytes = new byte[Encoding.UTF8.GetByteCount(s) + 1]; // zero-terminated
            Encoding.UTF8.GetBytes(s, 0, s.Length, bytes, 0);
            return bytes;
        }

        public static string Text(IntPtr p, int length)
        {
            if (length < 0) for (length = 0; Marshal.ReadByte(p, length) != 0;) length++;
            var bytes = new byte[length];
            Marshal.Copy(p, bytes, 0, length);
            return Encoding.UTF8.GetString(bytes);
        }

        private const CallingConvention C = CallingConvention.Cdecl;
        [DllImport(Lib, CallingConvention = C)] public static extern int sqlite3_open_v2(byte[] path, out IntPtr db, int flags, IntPtr vfs);
        [DllImport(Lib, CallingConvention = C)] public static extern int sqlite3_close_v2(IntPtr db);
        [DllImport(Lib, CallingConvention = C)] public static extern int sqlite3_exec(IntPtr db, byte[] sql, IntPtr callback, IntPtr arg, IntPtr error);
        [DllImport(Lib, CallingConvention = C)] public static extern int sqlite3_get_autocommit(IntPtr db);
        [DllImport(Lib, CallingConvention = C)] public static extern IntPtr sqlite3_errmsg(IntPtr db);
        [DllImport(Lib, CallingConvention = C)] public static extern int sqlite3_prepare_v2(IntPtr db, byte[] sql, int length, out IntPtr st, IntPtr tail);
        [DllImport(Lib, CallingConvention = C)] public static extern int sqlite3_step(IntPtr st);
        [DllImport(Lib, CallingConvention = C)] public static extern int sqlite3_reset(IntPtr st);
        [DllImport(Lib, CallingConvention = C)] public static extern int sqlite3_finalize(IntPtr st);
        [DllImport(Lib, CallingConvention = C)] public static extern int sqlite3_bind_parameter_count(IntPtr st);
        [DllImport(Lib, CallingConvention = C)] public static extern int sqlite3_bind_int64(IntPtr st, int i, long v);
        [DllImport(Lib, CallingConvention = C)] public static extern int sqlite3_bind_null(IntPtr st, int i);
        [DllImport(Lib, CallingConvention = C)] public static extern int sqlite3_bind_text(IntPtr st, int i, byte[] v, int length, IntPtr destructor);
        [DllImport(Lib, CallingConvention = C)] public static extern long sqlite3_column_int64(IntPtr st, int i);
        [DllImport(Lib, CallingConvention = C)] public static extern IntPtr sqlite3_column_text(IntPtr st, int i);
        [DllImport(Lib, CallingConvention = C)] public static extern int sqlite3_column_bytes(IntPtr st, int i);
    }
}
