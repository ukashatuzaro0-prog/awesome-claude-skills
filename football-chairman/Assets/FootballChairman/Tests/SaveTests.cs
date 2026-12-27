using System;
using System.IO;
using System.Linq;
using FootballChairman.App;
using FootballChairman.Core;
using FootballChairman.Domain.Finance;
using FootballChairman.Infrastructure;
using NUnit.Framework;

namespace FootballChairman.Tests
{
    public class SaveTests
    {
        private string _dir, _path;

        [SetUp]
        public void SetUp()
        {
            _dir = Path.Combine(Path.GetTempPath(), "fc-" + Guid.NewGuid().ToString("N"));
            Directory.CreateDirectory(_dir);
            _path = Path.Combine(_dir, "careers é.db"); // non-ASCII, as user folders can be
        }

        [TearDown]
        public void TearDown() => Directory.Delete(_dir, true);

        private int SaveNew(GameSession s, bool backup = true)
        {
            using (var store = new SaveStore(_path))
                if (backup) store.SaveWithBackup(s, TestWorld.Now); else store.Save(s, TestWorld.Now);
            return s.CareerId;
        }

        [Test]
        public void CareerSurvivesClosingAndReopening()
        {
            var s = TestWorld.Created();
            s.Finance.RecordIncome(s.ClubId, Account.Merchandise, new Money(100050), "Scarves");
            s.Clock.AdvanceDays(9);
            int id = SaveNew(s);
            using (var store = new SaveStore(_path))
            {
                Assert.AreEqual(OpenResult.Opened, store.Result);
                var loaded = store.Load(id);
                Assert.AreEqual(TestWorld.Describe(s), TestWorld.Describe(loaded));
                Assert.AreEqual("2026-07-10", loaded.Clock.Today.ToString());

                // And play goes on from there: new IDs follow the old ones and a second save works.
                loaded.Finance.RecordExpense(loaded.ClubId, Account.Travel, Money.Pounds(10), "Coach");
                loaded.Clock.AdvanceDays(1);
                store.Save(loaded, TestWorld.Now.AddHours(1));
                Assert.AreEqual(TestWorld.Describe(loaded), TestWorld.Describe(store.Load(id)));
                Assert.AreEqual(1, store.List().Count);
            }
        }

        [Test]
        public void PurchasedClubSurvivesReopening()
        {
            var search = new AcquisitionService(TestWorld.Data, TestWorld.Career(), Money.Pounds(250_000_000));
            search.MakeOffer(20, 5100, Money.Pounds(200_000_000));
            var s = search.Complete();
            int id = SaveNew(s);
            using (var store = new SaveStore(_path)) Assert.AreEqual(TestWorld.Describe(s), TestWorld.Describe(store.Load(id)));
        }

        [Test]
        public void CareersAreIndependent()
        {
            GameSession a = TestWorld.Created(1), b = TestWorld.Created(2);
            using (var store = new SaveStore(_path))
            {
                store.Save(a, TestWorld.Now);
                store.Save(b, TestWorld.Now.AddMinutes(1));
                b.Finance.RecordIncome(b.ClubId, Account.OtherIncome, Money.Pounds(1), "x");
                store.Save(b, TestWorld.Now.AddMinutes(2));
                CollectionAssert.AreEqual(new[] { b.CareerId, a.CareerId }, store.List().Select(c => c.CareerId).ToList());
                Assert.AreEqual(TestWorld.Describe(a), TestWorld.Describe(store.Load(a.CareerId)));
                Assert.AreEqual(TestWorld.Describe(b), TestWorld.Describe(store.Load(b.CareerId)));
            }
        }

        [Test]
        public void FailedSaveLeavesThePreviousOneIntact()
        {
            var s = TestWorld.Created();
            string saved = TestWorld.Describe(s);
            using (var store = new SaveStore(_path))
            {
                store.Save(s, TestWorld.Now);
                s.Clock.AdvanceDays(5);
                s.Ownerships.Last().ClubId = 999; // no such club: fails near the end of the save
                Assert.Throws<SqliteException>(() => store.Save(s, TestWorld.Now));
                Assert.AreEqual(saved, TestWorld.Describe(store.Load(s.CareerId)));
            }
        }

        [Test]
        public void FailedFirstSaveLeavesNoCareer()
        {
            var s = TestWorld.Created();
            s.Ownerships.Last().ClubId = 999;
            using (var store = new SaveStore(_path))
            {
                Assert.Throws<SqliteException>(() => store.Save(s, TestWorld.Now));
                Assert.AreEqual(0, s.CareerId);
                CollectionAssert.IsEmpty(store.List());
            }
        }

        [Test]
        public void AppKilledDuringASaveReopensAtTheLastOne()
        {
            var s = TestWorld.Created();
            int id = SaveNew(s);
            // Copy the files while a transaction is open: what a killed process would leave on disk.
            string killed = Path.Combine(_dir, "killed.db");
            using (var db = new SqliteDatabase(_path))
            {
                db.Execute("PRAGMA cache_size = 1; BEGIN IMMEDIATE");
                db.Execute("UPDATE people SET first_name = 'Ghost'");
                foreach (string suffix in new[] { "", "-wal" })
                    if (File.Exists(_path + suffix)) CopyShared(_path + suffix, killed + suffix);
                db.Execute("ROLLBACK");
            }
            Assert.Greater(new FileInfo(killed + "-wal").Length, 0, "the unfinished work should have reached the disk");
            using (var store = new SaveStore(killed))
            {
                Assert.AreEqual(OpenResult.Opened, store.Result);
                Assert.AreEqual(TestWorld.Describe(s), TestWorld.Describe(store.Load(id)));
            }
        }

        private static void CopyShared(string from, string to)
        {
            using (var i = new FileStream(from, FileMode.Open, FileAccess.Read, FileShare.ReadWrite))
            using (var o = File.Create(to)) i.CopyTo(o);
        }

        [Test]
        public void DamagedFileIsReplacedByTheBackup([Values(true, false)] bool wholeFile)
        {
            var s = TestWorld.Created();
            int id = SaveNew(s);
            var bytes = File.ReadAllBytes(_path);
            for (int i = wholeFile ? 0 : 4096; i < bytes.Length; i++) bytes[i] = 0x5A;
            File.WriteAllBytes(_path, bytes);
            using (var store = new SaveStore(_path))
            {
                Assert.AreEqual(OpenResult.RestoredFromBackup, store.Result);
                Assert.AreEqual(TestWorld.Describe(s), TestWorld.Describe(store.Load(id)));
                Assert.IsTrue(File.Exists(store.DamagedPath));
            }
            using (var store = new SaveStore(_path)) Assert.AreEqual(OpenResult.Opened, store.Result);
        }

        [Test]
        public void DamagedFileWithoutBackupIsKeptAside([Values(true, false)] bool badBackup)
        {
            File.WriteAllText(_path, new string('x', 5000));
            if (badBackup) File.WriteAllText(_path + ".backup", new string('y', 5000));
            using (var store = new SaveStore(_path))
            {
                Assert.AreEqual(OpenResult.StartedAfresh, store.Result);
                CollectionAssert.IsEmpty(store.List());
                Assert.AreEqual(5000, new FileInfo(store.DamagedPath).Length);
                Assert.AreEqual(badBackup, File.Exists(store.BackupPath));
            }
        }

        [Test]
        public void SavesFromANewerVersionAreLeftAlone()
        {
            int id = SaveNew(TestWorld.Created(), backup: false);
            using (var db = new SqliteDatabase(_path)) db.Execute("PRAGMA user_version = 99");
            Assert.Throws<NotSupportedException>(() => new SaveStore(_path));
            using (var db = new SqliteDatabase(_path)) Assert.AreEqual(id, db.ScalarLong("SELECT career_id FROM careers"));
        }

        [Test]
        public void LedgerCannotBeRewrittenAndTamperingIsNoticed()
        {
            int id = SaveNew(TestWorld.Created());
            using (var db = new SqliteDatabase(_path))
            {
                Assert.Throws<SqliteException>(() => db.Execute("UPDATE journal_lines SET debit = debit + 1 WHERE debit > 0"));
                db.Execute("UPDATE clubs SET balance = balance + 1 WHERE club_id = 1");
            }
            using (var store = new SaveStore(_path)) Assert.Throws<InvalidDataException>(() => store.Load(id));
        }

        [Test]
        public void SchemaIsSound()
        {
            SaveNew(TestWorld.Created());
            using (var db = new SqliteDatabase(_path))
            {
                Assert.AreEqual(Migrations.CurrentVersion, Migrations.VersionOf(db));
                Assert.IsNull(db.ScalarText("PRAGMA foreign_key_check"));
                Assert.AreEqual("wal", db.ScalarText("PRAGMA journal_mode"));
                Assert.AreEqual(0, db.ScalarLong("SELECT SUM(debit) - SUM(credit) FROM journal_lines"));
            }
        }

        [Test]
        public void SavingIsQuick()
        {
            var s = TestWorld.Created();
            using (var store = new SaveStore(_path))
            {
                store.Save(s, TestWorld.Now);
                var watch = System.Diagnostics.Stopwatch.StartNew();
                store.SaveWithBackup(s, TestWorld.Now);
                TestContext.WriteLine($"Save with backup: {watch.ElapsedMilliseconds} ms, {new FileInfo(store.BackupPath).Length / 1024} KB");
                Assert.Less(watch.ElapsedMilliseconds, 2000);
            }
        }

        [Test]
        public void CareerServiceRunsTheWholeFlow()
        {
            int id;
            using (var app = new CareerService(_path, TestWorld.Json))
            {
                app.Begin(TestWorld.Created(), TestWorld.Now);
                app.Current.Finance.InjectCapital(app.Current.ClubId, Money.Pounds(1), "Top-up");
                app.SaveOnInterruption(TestWorld.Now);
                id = app.Current.CareerId;
            }
            using (var app = new CareerService(_path, TestWorld.Json))
            {
                Assert.AreEqual("Rivermouth Athletic", app.SavedCareers().Single().ClubName);
                app.Load(id);
                Assert.AreEqual(Money.Pounds(5_000_001), app.Current.Club.Cash);
                app.Close();
                app.SaveOnInterruption(TestWorld.Now);
            }
        }
    }
}
