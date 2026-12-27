using System.Collections;
using System.Collections.Generic;

namespace FootballChairman.Core
{
    /// <summary>Anything with a persistent ID. IDs are unique per type within a career and never reused.</summary>
    public abstract class Entity
    {
        public int Id { get; internal set; }
    }

    /// <summary>All entities of one type, always iterated in ID order so simulation order is reproducible.</summary>
    public sealed class EntityTable<T> : IEnumerable<T> where T : Entity
    {
        private readonly List<T> _items = new List<T>();
        private readonly Dictionary<int, T> _byId = new Dictionary<int, T>();
        private int _lastId;

        public int Count => _items.Count;
        public T this[int id] => _byId[id];
        public bool TryGet(int id, out T item) => _byId.TryGetValue(id, out item);

        public T Add(T item)
        {
            item.Id = ++_lastId;
            _items.Add(item);
            _byId.Add(item.Id, item);
            return item;
        }

        /// <summary>Restores a saved entity. Must be called in ascending ID order.</summary>
        internal void Restore(T item)
        {
            _items.Add(item);
            _byId.Add(item.Id, item);
            if (item.Id > _lastId) _lastId = item.Id;
        }

        public IEnumerator<T> GetEnumerator() => _items.GetEnumerator();
        IEnumerator IEnumerable.GetEnumerator() => _items.GetEnumerator();
    }
}
