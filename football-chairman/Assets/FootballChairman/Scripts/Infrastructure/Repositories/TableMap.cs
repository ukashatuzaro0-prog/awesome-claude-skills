using System;
using System.Collections.Generic;
using System.Linq;
using FootballChairman.Core;

namespace FootballChairman.Infrastructure
{
    /// <summary>Maps one class to one table keyed by (career_id, id). Column order here is the bind order.</summary>
    internal sealed class TableMap<T> where T : class, new()
    {
        private readonly string _table, _idColumn;
        private readonly Func<T, int> _getId;
        private readonly Action<T, int> _setId;
        private readonly List<(string Name, Func<T, object> Get, Action<T, SqliteStatement, int> Set)> _columns =
            new List<(string, Func<T, object>, Action<T, SqliteStatement, int>)>();

        public TableMap(string table, string idColumn, Func<T, int> getId, Action<T, int> setId)
        {
            _table = table; _idColumn = idColumn; _getId = getId; _setId = setId;
        }

        public TableMap<T> Int(string name, Func<T, int> get, Action<T, int> set) => Add(name, o => get(o), (o, r, i) => set(o, r.Int(i)));
        public TableMap<T> Text(string name, Func<T, string> get, Action<T, string> set) => Add(name, get, (o, r, i) => set(o, r.Text(i)));
        public TableMap<T> Money(string name, Func<T, Money> get, Action<T, Money> set) => Add(name, o => get(o).Minor, (o, r, i) => set(o, new Money(r.Long(i))));
        public TableMap<T> Date(string name, Func<T, GameDate> get, Action<T, GameDate> set) => Add(name, o => get(o).ToString(), (o, r, i) => set(o, GameDate.Parse(r.Text(i))));
        public TableMap<T> Enum<TEnum>(string name, Func<T, TEnum> get, Action<T, TEnum> set) where TEnum : struct =>
            Add(name, o => get(o).ToString(), (o, r, i) => set(o, (TEnum)System.Enum.Parse(typeof(TEnum), r.Text(i))));

        private TableMap<T> Add(string name, Func<T, object> get, Action<T, SqliteStatement, int> set)
        {
            _columns.Add((name, get, set));
            return this;
        }

        public void Save(SqliteDatabase db, int careerId, IEnumerable<T> items)
        {
            var names = _columns.Select(c => c.Name).ToList();
            string sql = $"INSERT INTO {_table} (career_id, {_idColumn}, {string.Join(", ", names)}) " +
                         $"VALUES (?, ?{string.Concat(Enumerable.Repeat(", ?", names.Count))}) " +
                         $"ON CONFLICT (career_id, {_idColumn}) DO UPDATE SET {string.Join(", ", names.Select(n => $"{n} = excluded.{n}"))}";
            using (var st = db.Prepare(sql))
            {
                var values = new object[names.Count + 2];
                values[0] = careerId;
                foreach (var item in items)
                {
                    values[1] = _getId(item);
                    for (int i = 0; i < _columns.Count; i++) values[i + 2] = _columns[i].Get(item);
                    st.Bind(values).Step();
                }
            }
        }

        public IEnumerable<T> Load(SqliteDatabase db, int careerId)
        {
            string sql = $"SELECT {_idColumn}, {string.Join(", ", _columns.Select(c => c.Name))} FROM {_table} WHERE career_id = ? ORDER BY {_idColumn}";
            using (var st = db.Prepare(sql))
            {
                st.Bind(careerId);
                while (st.Step())
                {
                    var item = new T();
                    _setId(item, st.Int(0));
                    for (int i = 0; i < _columns.Count; i++) _columns[i].Set(item, st, i + 1);
                    yield return item;
                }
            }
        }
    }
}
