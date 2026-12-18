# AoE IV Training Desk 4.1

A React practice companion for Age of Empires IV. The installable app has 25 screens, 25 civilizations, local storage and an offline reference library. There is no account, paid coaching service or game overlay.

[Open the GitHub Pages app](https://yendavavlis.github.io/aoeiv-desk/)

## Getting started

1. Choose your civilization in the header. Use Ctrl K or Command K to jump between tools. The title star adds or removes a home shortcut.
2. Open **Weekly plan**, choose days and minutes and generate sessions. The programme uses the selected civilization's results. Choose another week with the arrows. Regeneration keeps past dates and completed sessions.
3. Open the day's drill. Note the goal before playing. Save your observation and mark the goal met or missed, or leave it unscored. Log each activity once.
4. For an opening, use **Build orders**. A ready-to-use opening loads for the selected civilization. Start the clock and tap **Mark step** as you play. Use the expand icon for a second screen. **Finish & save** records a table of target times and actual times. The clock runs across navigation and reload until paused. Chimes, speech, native full screen and screen wake depend on your device. Keep the trainer visible for cues.
5. Add results to **Match journal** or import supported 1v1 results from AoE4 World. Tag specific moments in **Replay studio**. **Strategic coach** uses those observations to suggest the next exercise.

## What changed since v3.0

| Version | Included in this release |
| --- | --- |
| 3.1 | One priority calculation, minimum evidence for mastery, date ordering, recovery snapshots and cross-tab conflict detection |
| 3.2 | Dashboard, original landscape, collapsible navigation, keyboard search, favourites, touch navigation, trends and five themes |
| 3.3 | Resumable build trainer, optional speech, full screen, villager targets, checkpoint timing, early and late deviations |
| 3.4 | Searchable age and production trees, unique items, research suggestions, links to costs and comparison across civilizations |
| 3.5 | Concurrent production queues, housing-independent staffing estimates, batch sizes, costs, passive income, modifiers and deficits |
| 3.6 | Two-stage field decisions with recovery branches, recorded results and quick quizzes |
| 3.7 | Offline balance comparisons, selected strategy adaptations, version warnings, source-linked personal patch notes |
| 3.8 | Editable weekly programmes with budget-aware generation and linked completion |
| 4.0 | Integrated coaching across the dashboard, journal, replays, training logs, decisions, timed builds and weekly plan |
| 4.1 | 125 ready-to-use openings, coaching suggestions, favourites, comparisons, build mastery and direct guide imports |

### Built-in build orders

Choose a civilization and open **Build orders**. Each civilization includes Beginner, Aggressive, Economic, Fast Castle and Advanced routes. Use the selector or choose a row in the library. **Civilizations** and **Guide library** also link to the trainer. Start immediately or turn on **Spoken steps** for voice cues where supported.

- A paused or running rehearsal always takes priority. Switching it requires confirmation. Otherwise the trainer opens an explicitly requested build, your most recent favourite for the civilization, or the coach pick. The original **Opening fundamentals** template remains available.
- Open **Adjust coach pick** to change experience, map or opponent. Auto estimates experience from matches and scored rehearsals with this civilization. The suggestion also considers recurring mistakes, the last 50 opponents and land terrain. Changing coach inputs leaves the selected order intact until you choose a new one.
- **Compare openings** shows two plans side by side. The numbers are approximate food, wood, gold and stone gatherers for a single continuously producing Town Centre, excluding landmark builders during construction. Special units, extra centres, bonuses, housing delays and the map can change your actual totals. Adjust assignments to suit the game.
- **Build mastery** tracks the last five scored attempts and the best score separately for each order. **Customise a copy** creates a personal version with its own history. Only personal builds are editable. The catalogue is part of the offline app and stays out of your backup. Favourites, current rehearsals, history and personal builds are stored locally.
- These are land-map practice drills. Their timing targets are estimates. An opening's patch is the reference data used for the drill. A matching patch does not certify competitive viability. Check the visible in-game cost, especially for discounts, special unit batches and age-up choices. Plan water and hybrid openings separately.
- In **Guide library**, fetch up to ten community guides, preview an AoE4 Guides link or ID, or paste guide JSON offline. Choose the matching civilization first. Check the preview. Imports require two ordered timed instructions with at least one after 0:00. The preview reports omitted rows and unclear villager counts. Season labels stay unverified. Saving an import retains its author and source. Opening the same guide again keeps your existing copy.
- Online guide requests use the [AoE4 Guides public API](https://aoe4guides.com/api/api-docs/) and follow its cache headers. No browsing requests run until you ask. The list request includes the civilization code. Looking up a guide sends its ID. Practice records and pasted JSON stay on the device.

### Timed steps

Write one line per step in increasing time order. An optional list gives target villagers on food, wood, gold and stone, in that order. This is an example format for practice.

```text
0:00 | Queue a villager and send the scout [6,0,0,0]
1:00 | Inspect food sources and housing
2:00 | Check idle workers and adjust assignments
```

Choose **New build** to create an opening from scratch. Villager counts, match observations and step completion are manual. The app does not read the game process or parse replay files.

### How progress is measured

- The coach takes the last 20 games for the selected civilization. A mistake tagged in both the journal and linked replay counts once per game and skill. Priorities combine flagged games, low or missing scores and practice coverage. Opponent preparation uses the last 50 games and smooths loss rates with one win and one loss for ordering.
- A skill uses the latest self-assessment, up to ten decisions, five goal results and five scored opening attempts where applicable. A two-stage decision gives half credit for one good choice. The overall index is the mean of assessed skill scores after at least five observations across three skills. This is a practice measure, independent of ladder rank.
- A timed attempt measures the share of all checkpoints within ten seconds of target. Missed steps count against it. The clock must have run, at least one target must be after zero and at least one step must be marked after zero for a score. Old completion-only attempts remain visible in history.
- The daily budget counts local drills, manually logged matches and saved rehearsals, rounding rehearsal minutes up. Imported games are excluded. Planning uses remaining time across civilizations. Logging an activity on another day charges the date you actually trained.
- Economy estimates assume constant workers, per-minute rates and uninterrupted queues. The model uses four resources and excludes special currencies. Change costs, venue, cycle seconds, batch, discount and gathering rates to match upgrades. For Golden Horde, common units start with an editable two-unit estimate. Set passive income for Ovoos. A negative stock projection means demand is unmet.
- The tech tree groups items by listed age, then type and production links. A landmark appears at its construction age. Conditional access, alternate mechanics and effects can vary. Verify important choices in the game. Patch comparisons cover matching records and selected stats. Data does not update automatically. You can enter a new comparison version and save changes with a source URL.

## Upgrade and deployment

1. In the old installation export a backup from **Settings** and close other open copies. Keep backups outside the repository. Do not clear browser data.
2. For a fresh deployment, use the source tree from the main branch, including the GitHub Actions workflow. The existing Pages installation updates automatically when the deployment completes.
3. Use Node 22. Run the checks below. In the repository's **Settings → Pages**, select **GitHub Actions** as the source. Push the source files to main. The existing workflow runs tests, type checking and the production build, then deploys the dist directory.
4. Once deployment finishes, load the site online. Close older app windows, reopen the same URL and confirm **Training Desk 4.1** in the footer. Keep the same browser profile and origin to retain IndexedDB history. A second refresh may be needed for a cached install.
5. Open **Settings → Recovery snapshots**. A migration from v3 keeps a copy of the previous workspace. Versions 4.0 and 4.1 share the same storage schema. Up to six checkpoints are retained on this device. A stale tab pauses writes. Export that copy before reloading. Local snapshots share the browser's storage limits and cannot survive a cleared profile. Export JSON regularly.

Versions 1 through 4 can be imported. Restore v4.1 exports with v4.1 or later. Older versions do not recognise active built-in rehearsals. For rollback, use your pre-upgrade export. The app keeps the previous IndexedDB name, workspace key, manifest ID and relative hosting paths. Custom builds and history stay in the local browser. There is no automatic phone-to-desktop sync.

```sh
npm ci
npm test
npm run typecheck
npm run build
npm run preview
```

Run `npm run dev` for development. Only the production build registers the service worker. Offline use requires one successful online load and cache installation. External guide discovery and AoE4 World imports need internet access and depend on the provider. Manual entry remains available.

## Data sources and attribution

- [AoE4 World data](https://github.com/aoe4world/data) by Robert van Hoesel and contributors. The reference snapshot uses [17.1.12388](https://github.com/aoe4world/data/tree/4152ba70724e8561c919032e6f0d3c5fbbd26c59). Changes compare selected numerical fields in pinned snapshots of [16.2](https://github.com/aoe4world/data/tree/ce8f375004d62ac23946dcc377199f9aa50eb37d), [17.0](https://github.com/aoe4world/data/tree/e89f01e598998bf76bdddfbf2afce1659fee00cf) and 17.1. Run `node scripts/build-catalog.mjs` with curl installed to recreate both JSON files from the pinned public data. Normal builds use the checked-in tables.
- Official [17.0 balance notes](https://www.ageofempires.com/news/age-of-empires-iv-update-17-0/) and [17.1 notes and hotfix](https://www.ageofempires.com/news/age-of-empires-iv-17-1-12388/). Training suggestions and scenarios are independent exercises.
- Eight drills link to strategy examples from [Beastyqt on English](https://www.youtube.com/watch?v=FSqzyFg17Ug), [Beastyqt on French](https://www.youtube.com/watch?v=b4BfCqoyQuE), [2Cow on AoE4 Guides](https://aoe4guides.com/builds/1fzy5s7U94vC08P4Kq79) or [Layla Coach on Scots](https://laylacoach.com/learn/civs/how-to-play-scots). The remaining exercises were authored for this app. Timing checkpoints and gathering targets are Training Desk estimates throughout. No endorsement is implied.
- Opening mechanics were cross-checked with the data snapshot, [official civilization profiles](https://www.ageofempires.com/games/age-of-empires-iv/civilizations/), and examples including [Jin Dynasty](https://codex-aoe4.com/en/civilisations/jin/builds/) and [Golden Horde](https://codex-aoe4.com/en/civilisations/horde-or/builds/).
- Optional online services include [AoE4 World](https://aoe4world.com/api/) and [AoE4 Guides](https://aoe4guides.com/). No private API key is required.
- Age of Empires IV © Microsoft Corporation. This independent noncommercial project uses AoE4 World data under the [Microsoft Game Content Usage Rules](https://www.xbox.com/en-US/developers/rules). It is unaffiliated with Microsoft. The interface illustration is an original SVG.
- Manrope and Source Serif 4 are distributed via Fontsource under the SIL Open Font License. The packaged font licences are included with the site.
