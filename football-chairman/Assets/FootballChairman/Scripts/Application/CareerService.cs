using System;
using System.Collections.Generic;
using FootballChairman.Core;
using FootballChairman.Infrastructure;

namespace FootballChairman.App
{
    /// <summary>The career being played and its saves. Screens go through this rather than the save store.</summary>
    public sealed class CareerService : IDisposable
    {
        private readonly SaveStore _store;
        public WorldData Data { get; }
        public GameSession Current { get; private set; }

        public CareerService(string savePath, string worldJson)
        {
            Data = WorldData.Parse(worldJson);
            _store = new SaveStore(savePath);
        }

        public OpenResult SaveFileStatus => _store.Result;
        public IReadOnlyList<CareerSummary> SavedCareers() => _store.List();

        /// <summary>Enters a new career, saving it at once so it cannot be lost.</summary>
        public void Begin(GameSession session, DateTime deviceTime)
        {
            _store.SaveWithBackup(session, deviceTime);
            Current = session;
        }

        public void Load(int careerId) => Current = _store.Load(careerId);
        public void Save(DateTime deviceTime) => _store.SaveWithBackup(Current, deviceTime);

        /// <summary>Called when the phone suspends the app.</summary>
        public void SaveOnInterruption(DateTime deviceTime) { if (Current != null) _store.Save(Current, deviceTime); }
        public void Close() => Current = null;
        public void Dispose() => _store.Dispose();
    }
}
