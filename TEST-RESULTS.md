# Training Desk 4.1 verification

Tested on 18 December 2026 with Node 22.24.0, Vite 6.1.0 and Chromium using disposable browser profiles. All match records, attempts and notes in these tests were synthetic.

| Check | Outcome |
| --- | --- |
| Build | Clean lockfile install passed. All 50 Node tests passed. TypeScript model checks and the production build passed. The generated worker precached 15 files. |
| Built-ins | Verified 25 civilizations × 5 distinct plans, 1,564 timed steps, unique IDs, ordered times, target allocations, Feudal and Castle choices, second centre costs and upgrade availability against the local 17.1 reference. All 125 orders round-tripped through the editor and draft validation. |
| Offline access | Reloaded the production app with networking disabled, switched between all 25 civilizations and opened all 125 built-in orders. Every order had an enabled Start button, protected original and editable copy action. |
| Upgrade | In a v4.0 production installation saved a custom opening and two paused rehearsals. Updated the worker at the same URL. Compared retained data, cancelled a switch, resumed and scored the saved custom build. Also tested a direct v3.0 upgrade, pre-migration snapshot and offline reload. |
| Personalisation | Compared two openings, starred a favourite, reopened it, saved and removed a personal copy, reloaded a paused built-in offline, scored a run and checked per-build history. Tested coach choices, map and opponent controls, civilization shortcut and patch warnings. |
| Community guides | Checked live list and detail responses from AoE4 Guides. Tested presentation with a captured response and pasted JSON, including ten timed steps, two omitted rows, repeat import protection and offline access. Node tests cover caching, image labels, invalid times, wrong civilization and URL validation. |
| Browser regression | Exercised coach, weekly planning, decisions, timed practice, reports, tech tree, economy, JSON round-trip, invalid import rejection, snapshot recovery and stale tabs. Opened all 25 screens at widths of 320, 375, 800 and 1380 pixels. Also checked expanded comparison, mastery and guide results at 320 pixels. |

These tests verify app behaviour and selected data relationships. They do not simulate resource gathering or validate each timing in a live match. Physical phone installation, native speech, background audio and third-party availability remain device or service dependent.

# Training Desk 4.0 verification

Tested on 17 December 2026 with a clean install on Node 22.24.0, Vite 6.1.0 and Chromium. All browser records were generated test data. The public deployment and the owner's personal device are separate environments.

| Check | Outcome |
| --- | --- |
| npm ci | Passed using the committed lockfile |
| npm test | 39 passed, zero failures |
| npm run typecheck | Passed for TypeScript model files |
| npm run build | Passed including relative assets and the generated service worker |
| v3.0 upgrade | Logged a drill in a v3.0 production build, reloaded, replaced the site at the same URL with v4.0 and checked the drill, pre-upgrade recovery snapshot and offline reload |
| Navigation | All 25 screens rendered at 320, 375, 800 and 1380 CSS pixels with no horizontal document overflow |
| Coaching | Logged loss and linked scouting mistake carried the skill and opponent from the dashboard into practice |
| Weekly plan | Generated sessions and logged a completed goal with the correct slot |
| Decisions | Completed both stages of a Micro scenario and opened the quick scenario trainer |
| Build trainer | Disabled pre-start marking, created timed steps with worker targets, entered focus mode, paused, reloaded, resumed and saved a timing report |
| Reference and economy | Checked an older build warning, filtered patch changes, compared civilizations, opened a unit in economy, added a queue, applied staffing and saved a plan |
| Recovery | Exported a v4 backup, rejected malformed import, restored a valid file, recovered a checkpoint and detected a stale second tab |
| Offline | Reloaded the installed service worker cache under a project subpath with the network disabled and searched the technology tree |

The unit suite covers the previous logic plus migration, sample limits, score accuracy, replay deduplication, match ordering, timers, allocation validation, cross-civilization budget reservations, every reference tree and branch coverage for all seven skills. Earlier tests were updated for the v4 schema and the distinction between an individual score and an overall mastery score.

Not verified on physical phones, native home-screen installation, speech output, background audio delivery, browser-specific screen wake behaviour or third-party service uptime. Catalogue and patch comparisons are snapshots. Special training batches and modifiers may need manual adjustment.
