# AoE IV Training Desk — React v2.0
Independent, local-first Age of Empires IV training PWA. 25 civilizations inherited from v1.0; no credentials or telemetry collection. Your workspace is stored in browser IndexedDB, not GitHub.

## Deploy on GitHub Pages (recommended)
1. Export a v1 JSON backup before upgrading if you have records.
2. Extract the ZIP; open the extracted folder containing `package.json` in a terminal. Enable hidden files; `.github/workflows/deploy.yml` is essential.
3. Create an empty public repository named `aoe4-training-desk` at https://github.com/new (do not initialize with a README if using the commands below). If using an existing repository, clone it and replace its source files after making a backup branch; do not blindly overwrite unrelated files.
4. On your repository: Settings → Pages → Build and deployment → Source → GitHub Actions. No new workflow template is required.
5. Run the following commands inside the extracted folder, replacing YOUR_USERNAME:

```sh
git init -b main
git add .
git commit -m "Release AoE IV Training Desk React v2.0"
git remote add origin https://github.com/YOUR_USERNAME/aoe4-training-desk.git
git push -u origin main
```

You may alternatively use GitHub Desktop to publish the complete folder (including hidden .github). If uploading through the website, verify that `.github/workflows/deploy.yml` exists; create it manually using the included file if hidden directories were omitted. Do not upload node_modules. Do not upload personal JSON backups. On the Actions tab open “Build and deploy PWA”; npm install, tests, typecheck and Vite build must succeed before deployment. If the first workflow ran before Pages was enabled, select Run workflow to retry. Pages settings will display the actual site URL; for a standard project it is `https://YOUR_USERNAME.github.io/aoe4-training-desk/`. GitHub Pages is public hosting, not authentication. Personal local records are not uploaded.

For subsequent updates: `git add .`, `git commit -m "Describe update"`, `git push`. The workflow automatically rebuilds and deploys. This package deliberately does not ship a built dist or lockfile: npm registry was inaccessible in the creation environment. After a successful local npm install, commit the generated package-lock.json and optionally change the workflow install command to npm ci.

## Local development / install
Node.js 22 LTS recommended. `npm install` then `npm run dev` for development. `npm test`, `npm run typecheck`, `npm run build`, and `npm run preview` to check the production version. Production build generates a hashed service worker that precaches all built assets. The dev server intentionally does not register one. Open the HTTPS Pages URL, or localhost production preview; after the offline cache is ready, install from Chrome/Edge browser menu. On Android, use Chrome → Install app/Add to home screen. Offline test: load once, wait for cache-ready, close tabs, reopen offline. If a new service worker is waiting, close all app tabs/windows then reopen online. External API calls require internet. No automatic cloud sync.

## Upgrade and data
Same browser and origin: v1 localStorage `aoe4-desk-v1` is read if no v2 DB exists, validated, then written to IndexedDB using Dexie. The original key remains untouched. Different origin/device: Settings → Restore backup; supports v1 and v2. Restore validates before writing and requires confirmation. Export JSON regularly. V2 exports cannot be restored into v1. Avoid simultaneous editing in multiple tabs (last writer wins). Do not commit backup JSON files to the repository.

## Modules
- Command center: KPIs, per-civ skill coverage, weakness-based practice suggestions and daily time budget.
- Civilizations: search, expansion and favorites filters, comparison, 25 separate records.
- Build orders: source/patch-tagged library, custom ordered timeline, pause/resume, checkbox progress, audio cue preference, resource snapshot and attempt history. Leaving the trainer discards unsaved attempts after confirmation; save first. Browser audio can be suspended when backgrounded.
- Practice lab: 8 counter/strategy questions, 7 drills, individual history.
- Economy: editable worker rates, resource allocation, stocks, production cycle and buildings; projected income/demand/shortfalls.
- Combat: adjustable sample or custom unit stats, conditional bonus, damage/hit, hits-to-kill and time estimates, plus individual unit JSON reference import from AoE4 World.
- Matchup: ordered-pair notes, performance, civilization advice and counter table.
- Map intelligence: 9 named example maps + custom names, scouting guidance, per-map/civ notes and results; not live map pool.
- Journal: manual match edit/delete, optional metrics, replay link and turning point; no replay parser.
- AoE4 World: public player search and ranked 1v1 game fetch with preview, deduplication by API game/profile ID, unsupported games skipped. CORS/network errors surfaced, no private API key. Manual journal remains available.
- Analytics: D3 scales, keyboard-focusable/hoverable charts, filters, rating, weakness, civilization/opponent performance and build consistency.
- Academy: eight self-assessed lessons, civ-specific context, adaptive suggested priority.
- Settings: 5 themes, compact/comfortable density, audio, installation, validated backup.

## Scope and sources
Roster and introductory notes inherited from v1, which referenced https://www.ageofempires.com/civilizations/ and patch 17.1.12388. Generic drill timeline is not a verified competitive opening. Add source-linked builds via https://aoe4guides.com/. Public API docs https://aoe4world.com/api/ and unit JSON docs https://data.aoe4world.com/. Live requests and CORS have not been exercised in this environment. Sample units and gather rates are illustrative; use actual patch values, relevant damage type and armor. Combat formula is a simplified stationary duel estimate, not a combat engine. No game process integration or automatic replay parsing. No full patch-specific build/unit database or exhaustive matchup guides. AoE4 World Data / Age of Empires IV © Microsoft; independent and unofficial.

## Architecture
React component pages under `src/pages/`, shared primitives and D3 visualizations in `src/ui.jsx`, Zustand + Dexie in `src/store.js`, pure logic in `src/core.js`, typed contracts and chart utility in `src/models.ts`. UI is JSX with partial TypeScript adoption, not a fully typed migration. Vite, Tailwind CSS, Lucide React, Motion. Custom build-generated service worker instead of an additional Vite PWA dependency. See TEST-RESULTS.md for test coverage and pending checks.
