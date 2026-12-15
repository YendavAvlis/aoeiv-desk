# AoE IV Training Desk v3.0

React local-first PWA, extending the working v2.0.1 Tailwind-free release. 22 modules, 25 civilizations, five original themes. No new npm dependencies. Independent practice companion, not an official game integration.

## Upgrade existing GitHub Pages installation

1. Export a JSON backup from Settings in your existing app. Keep it outside the repository.
2. Extract the **v3.0 update patch**. Copy all files into the root of the existing `aoeiv-desk` checkout, preserving directories and replacing only same-name files. No files need deletion. Alternatively, upload the extracted patch through GitHub's website. Commit all changed and new files together.
3. Keep Settings > Pages > Source = GitHub Actions. Existing deployment workflow stays unchanged. Push to `main` and inspect Actions. Tests and model typecheck run before production build and deploy.
4. After deployment, close all older tabs/windows of the installed PWA and reopen the published URL. The service worker updates on navigation; old clients may hold the previous cache until closed. Refresh again if needed. Do not clear site data to force an update.
5. Open Settings and confirm your old records are present. The IndexedDB database name, workspace key, site origin, PWA ID and service worker scope are unchanged. A new backup exports version 3, with v1/v2/v3 imports supported; v3 is not readable by v2. Retain your original backup for rollback.

Expected site: https://yendavavlis.github.io/aoeiv-desk/

Local development: Node 22, `npm install`, `npm run dev`. Production: `npm test`, `npm run typecheck`, `npm run build`, `npm run preview`. Full source includes `.github/workflows/deploy.yml`.

## New features and limitations

- Mastery: latest self-assessment per skill, strategy answer accuracy and build completion averaged as available. Missing skills are unknown; score is an educational index, not rank. Drill count is coverage, not proficiency. 7 skill radar and history.
- Guide library: 23 documented civilization API codes, request up to ten community guides; source links and manual timed-step import for all 25, including Scots and Vikings. No verified exhaustive pro opening database, no invented build timings, automatic patch certification or automatic guide-to-step conversion. See https://aoe4guides.com/api/api-docs/ and https://aoe4guides.com/ .
- Decision simulator: 35 scenarios across general skills and all 25 civilizations plus a branching scouting exercise. Answers recorded per civilization. Rule-based instructional examples.
- Army comparison: editable groups, resource totals, combined HP and count-weighted initial DPS; use Combat lab for real patch stats. Example units not current balance data. No battle outcome prediction or simulation of movement, armor classes, charges or splash.
- Matchup matrix: 625 ordered cells, map/mode/date/minimum-sample filters; wins divided by all logged outcomes including draws. No fabricated win rates.
- Hotkey trainer: keyboard prompts, customizable example bindings, latency and accuracy; not verified default hotkeys or full RTS control-group simulation. Physical keyboard needed.
- Replay studio: manual timestamped observations linked to matches; timeline and mistake tags. No automated binary replay parsing or inferred economic telemetry. Deleting a match removes linked observations after confirmation.
- Competitive benchmarking: documented AoE4 World civilization stats endpoint, patch/rank filters, population win rates and sample sizes; manual source-linked timing references. Personal averages can differ in patch/rank scope. API data online only. https://aoe4world.com/api/ .
- Strategic coach: rules-based prioritization using recorded mistakes, assessed skills and drill coverage. No external LLM or unobserved replay inference.
- Premium UI: original five themes, CSS enhancements, grouped navigation, original monogram shields (not official art), customizable dashboard widget visibility, D3 radar and heatmap. No new artwork or unit illustrations.
- All 13 existing modules retained. New records included in backup and IndexedDB persistence. Army configurations and fetched external results are session-only; saved guide steps/benchmarks persist. Offline functionality relies on production service worker; installation must be tested on deployed site.

## Test status

20 Node logic tests passed, model typecheck passed, 21 source files parsed with zero syntax diagnostics. npm registry DNS failed in the development container; production build, live browser API calls, responsive layout, IndexedDB persistence and PWA installation/offline reload are pending deployed verification. See TEST-RESULTS.md.
