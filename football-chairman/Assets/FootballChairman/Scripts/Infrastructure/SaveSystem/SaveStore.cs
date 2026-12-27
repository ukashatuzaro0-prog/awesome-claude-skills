using System;
using System.Collections.Generic;
using System.IO;
using FootballChairman.Core;

namespace FootballChairman.Infrastructure
{
    public enum OpenResult
    {
        Opened,
        /// <summary>The save file was damaged and has been replaced by the last good backup.</summary>
        RestoredFromBackup,
        /// <summary>The save file was damaged and there was no usable backup. The damaged file is kept.</summary>
        StartedAfresh
    }

    /// <summary>
    /// Owns the save file. A save is one transaction, so an app killed part-way reopens at the previous save.
    /// A backup copy guards against the file itself being damaged.
    /// </summary>
    public sealed class SaveStore : IDisposable
    {
        private const int Corrupt = 11, NotADatabase = 26;

        private readonly string _path;
        private SqliteDatabase _db;
        private CareerRepository _careers;

        public OpenResult Result { get; private set; }
        public string BackupPath => _path + ".backup";
        public string DamagedPath => _path + ".damaged";

        public SaveStore(string path)
        {
            _path = path;
            if (TryOpen()) return;

            // Move the damaged file aside rather than deleting it: it may still be recoverable by hand.
            MoveAside();
            if (File.Exists(BackupPath))
            {
                File.Copy(BackupPath, _path);
                if (TryOpen()) { Result = OpenResult.RestoredFromBackup; return; }
                File.Delete(_path); // an unusable copy of the backup, which itself is untouched
            }
            if (!TryOpen()) throw new IOException("A new save file could not be created.");
            Result = OpenResult.StartedAfresh;
        }

        /// <summary>False if the file is damaged. Other failures, such as a newer version's file, are thrown.</summary>
        private bool TryOpen()
        {
            SqliteDatabase db = null;
            try
            {
                db = new SqliteDatabase(_path);
                db.Execute("PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 2000;");
                if (db.ScalarText("PRAGMA quick_check") != "ok") { db.Dispose(); return false; }
                db.Execute("PRAGMA journal_mode = WAL; PRAGMA synchronous = FULL;");
                int version = Migrations.VersionOf(db);
                if (version > 0 && version < Migrations.CurrentVersion) Backup(db); // a way back if a migration goes wrong
                Migrations.Apply(db);
                _db = db;
                _careers = new CareerRepository(db);
                return true;
            }
            catch (SqliteException e) when (e.Code == Corrupt || e.Code == NotADatabase)
            {
                db?.Dispose();
                return false;
            }
            catch
            {
                db?.Dispose();
                throw;
            }
        }

        private void MoveAside()
        {
            foreach (string suffix in new[] { "", "-wal", "-shm" })
            {
                if (!File.Exists(_path + suffix)) continue;
                if (File.Exists(DamagedPath + suffix)) File.Delete(DamagedPath + suffix);
                File.Move(_path + suffix, DamagedPath + suffix);
            }
        }

        private void Backup(SqliteDatabase db)
        {
            // Written beside the old backup and then swapped in, so there is always one complete copy.
            string temp = BackupPath + ".new";
            if (File.Exists(temp)) File.Delete(temp);
            db.Execute("VACUUM INTO ?", temp);
            if (File.Exists(BackupPath)) File.Replace(temp, BackupPath, null);
            else File.Move(temp, BackupPath);
        }

        public IReadOnlyList<CareerSummary> List() => _careers.List();
        public GameSession Load(int careerId) => _careers.Load(careerId);

        /// <summary>Quick save, suitable for when the app is about to be suspended.</summary>
        public void Save(GameSession session, DateTime deviceTime) => _careers.Save(session, deviceTime);

        public void SaveWithBackup(GameSession session, DateTime deviceTime)
        {
            Save(session, deviceTime);
            Backup(_db);
        }

        public void Dispose() => _db?.Dispose();
    }
}
