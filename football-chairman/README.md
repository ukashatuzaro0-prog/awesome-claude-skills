# Football Chairman

An offline football club ownership simulator for Android and iOS, in Unity 6 and C#. This folder is a Unity project.
It covers **Sprint 1** of the version 1.1 specification: start a career, by founding a club or buying one, then see it
on the chairman's dashboard, save it and load it.

## Run it

1. `tools/fetch-sqlite.sh` downloads SQLite's native libraries into `Assets/Plugins` (use Git Bash on Windows). They are
   not committed. iOS gets the device library only, not the simulator's.
2. Open this folder in Unity 6 LTS with Android and iOS build support. Accept a newer 6000.0 patch if offered.
3. Choose **Football Chairman > Set Up Project** (portrait, IL2CPP, app ID, start scene), open the scene and press Play.
4. Commit the `.meta` files, scene and project settings Unity creates; they are not in the repository yet.

Tests run in Unity's Test Runner (Edit Mode), or without Unity using the .NET 8 SDK:

    dotnet test dotnet/Tests          # the simulation and saves
    dotnet build dotnet/UnityCheck    # type-checks the screens against Unity's API

## How it fits together

| Folder in `Assets/FootballChairman` | Contents |
| --- | --- |
| `Scripts/Core`, `Scripts/Domain` | Game state and rules. No Unity references, enforced by the assembly definition |
| `Scripts/Application` | What the player can do: found a club, buy a club, save, load, view their club |
| `Scripts/Infrastructure` | SQLite, migrations, saves and backups, JSON reading |
| `Scripts/UI` | Screens. They format and lay out figures but never work them out |
| `Data/Resources/FootballChairman` | `world.json` (names and economy settings) and the style sheet |

Rules the code relies on:

- **Money** is whole pence. Only `FinancialService` can change it, always by a balanced entry, and never below zero cash.
- **Randomness** comes from `Rng.For(seed, stream, day, subject)`, using integers only, so a seed gives the same world on
  every device and no generator state needs saving. Do not use `System.Random`, `UnityEngine.Random` or floating point in
  the simulation.
- **Saves** are one transaction. The file is checked on opening, and replaced from the last backup if damaged.
- **Schema changes** are new scripts appended to `Migrations.cs`. Never edit one that has shipped.

## Where this differs from the specification

| Specification | Here | Why |
| --- | --- | --- |
| `careers.current_date` | `game_date` | `current_date` is an SQLite keyword: unquoted, it returns the device's date |
| Primary key `club_id` etc. | `(career_id, club_id)` | Gives each career its own namespace, and rows cannot refer to another career |
| Ownership as `REAL` percentages | Integer basis points | Lets holdings be checked to total exactly 100% |
| `development_rate REAL` | Integer percent | Floating point can differ between devices, which would break reproducibility |
| `country_id`, `nationality_id` | Text | There is one country so far |
| Accounts per club | One shared chart of accounts | Every club uses the same accounts |

Tables for delegation, transfers, fixtures and board decisions are left for the sprints that use them.

## Still to do for Sprint 1

- [ ] Run in the Unity 6 editor, and check the layout on several screen sizes
- [ ] Android development build on a physical device
- [ ] iOS build

## Sprint 2 backlog: calendar

- [ ] Event table and queue (type, dates, department, priority, status)
- [ ] `SimulationCoordinator` running the daily steps in the specified order
- [ ] Advance by 1 day, 3 days or 1 week, or to next month, match or decision
- [ ] Pause when a decision is needed, with notification settings
- [ ] Monthly payroll and income through `FinancialService`
- [ ] Autosave checkpoints while time advances
