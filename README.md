# Chess Desk v6.0.1 · Stockfish depth 19

Open **Review → Stockfish analysis**, select a completed game and choose **Search depth**. The initial depth is 19. Chess Desk remembers your choice on this device. See the [upgrade guide](UPDATE-v6.0.1.md) for installation and backup instructions.

# Chess Desk v6.0 · Grandmaster Academy

This update brings v5.8, v5.9 and v6.0 to the v5.7 app. Open **Review → Post-game Coach** to inspect a completed game with Stockfish, **Insights → Personal Chess DNA** to compare your decisions across two periods, or **Train → Grandmaster Academy** to start one of eight programs.

See the [v5.7 upgrade guide, metric definitions and regression checks](UPDATE-v6.0.md).

# Chess Desk v5.7 · Tactical Studio

Open **Train → Tactical Studio** for the adaptive daily queue, twelve *Would Tal sacrifice?* decisions, Play it out against offline Stockfish, and five, fifteen or thirty minutes in Training Focus. You can also start from Personal puzzles, Advanced review or the current Tal exercise.

See [the v5.4 upgrade, review intervals and regression checks](UPDATE-v5.7.md).

# Chess Desk v5.4 · Play like Tal

Open **Train → Play like Tal** for the daily routine, 20 interactive positions, opening playbook, 12 weekly assignments and Rapid 30 challenge. The master library includes 15 Tal games. Local 10+0 practice and post-game analysis work offline once the app has cached its assets.

See [installation, backup behavior and regression checks](UPDATE-v5.4.md).

# Chess Desk v5.3 — Premium Dark Theme Collection

17 application presets, theme favorites and filters, eight new coordinated appearances. See [UPDATE-v5.3.md](UPDATE-v5.3.md) for installation and regression checks. Includes the v5.2 SVG build fix.

# Chess Desk v5.2 — Chess Piece Studio

22 piece sets, live previews, favorites and combination presets. See [UPDATE-v5.2.md](UPDATE-v5.2.md) for installation, artwork licensing and regression testing.

# Chess Desk v5.0 — Analytics Intelligence Edition

See [UPDATE-v5.0.md](UPDATE-v5.0.md) for the v4.5 → v5.0 patch, feature scope, data definitions and acceptance tests. Use Insights → Performance analytics → Visual intelligence. Classic analytics is retained.

# Chess Desk v2.6.0

Combined personalized training and PWA reliability update. See [UPDATE-v2.5-v2.6.md](UPDATE-v2.5-v2.6.md) for installation, limitations and regression testing.

# Chess Desk 2.0 — React migration

React 18 + TypeScript/TSX + Vite + D3 + chess.js + IndexedDB + Vite PWA. The app uses React components and state (not the old DOM-rendered app in a wrapper). It is local-first, with no server or sign-in. The reference rating is 1301 on 2026-12-09, not a live rating. The 1600 goal is editable.

## Run locally

Requires Node.js 22 and npm. Extract this ZIP, open a terminal in the extracted project folder, then:

```sh
npm install
npm test
npm run dev
```

Open the URL printed by Vite (usually http://localhost:5173). For a production/PWA test:

```sh
npm run build
npm run preview
```

Open the preview URL (usually http://localhost:4173). The development server is not the production PWA. After a successful production build, `dist/` contains the static deployable site and service worker. Dependencies are bundled locally, not loaded from CDNs. Offline use requires a successful first online load. The API is not cached; sync requires internet.

## Migrate your v1 data safely

1. Open the original v1 app and export a JSON backup in Settings. Keep that file independently.
2. Start v2. It attempts to migrate the old `chessdesk-v1` localStorage data automatically if served from the same origin (scheme, host, port) and no v2 state exists. It does not delete the old data.
3. If the host or port changed, or automatic migration fails, open Settings > Restore v1/v2 JSON backup or import archive, choose the backup, and confirm.
4. Check game count, opening entries, reviews and study sessions before replacing the old deployment. Export a v2 backup once verified.

## Publish to GitHub Pages

- Create a repository, then upload the **contents** of this folder, including the hidden `.github/workflows/pages.yml` file (prefer Git rather than dragging files). The default username and reference rating are embedded in source; edit `src/model.mjs` before publishing if you want them private. Private repositories may have Pages plan restrictions; Pages visibility is separate from repository visibility. Your local reviews are not uploaded by the app.
- In Settings > Pages, choose GitHub Actions as the source. Push to main (or run the workflow manually). The provided workflow installs dependencies, runs data tests, builds the app, and deploys `dist`.
- Open the deployed HTTPS URL. Install with Chrome/Edge's install option or on Android with Chrome's Add to Home screen / Install menu.
- Alternatively run `npm run build` and deploy the **contents of dist** to a static HTTPS hosting service. Do not upload the unbuilt source as a static site.

## Modules

- Overview: official current and best ratings when available, dated reference, goal, filtered W/D/L and score, review coverage, D3 rating timeline (recorded game ratings, not exact pre/post changes), 20-game rolling average, result donut, top 10 opening scores with configurable sample threshold, score by color.
- Games: archive sync, pagination, opponent/opening/ECO search, result/color filters, PGN import, replay with board flip and timeline, original game link, manual critical move/phase/tags/notes/lesson and review completion.
- Repertoire: Scotch, Caro-Kann and QGD initially; editable names, lines, match rules, confidence, plans and performance. V2.2 adds nested editable variations, a D3 move tree, recall training, due scheduling and exact move-order coverage. Name matching and exact prefixes may miss transpositions. Replay and recall training are not engine analysis.
- Development: study sessions, study time, unique study days, supplied accuracy only, weakness-tag counts, weekly score, color performance, lessons.
- Settings: username, import window (1–120 monthly archives), rating goal, reference, CSV export, v1/v2 JSON backups, monthly API archive import and PGN import. Username change explicitly clears account games/reviews/ratings but retains training and repertoire. PGN import infers time class and may include casual games with unknown rated status. API import selects rated standard games; repeated IDs are merged.

## API and data limitations

Uses the public Chess.com Published Data API: https://www.chess.com/news/view/published-data-api. Some browsers or networks may block requests. For fallback, open https://api.chess.com/pub/player/mr_sv/games/archives, choose a month, save the JSON and import it. Archive import does not refresh official current or best ratings. Historical ratings and accuracy are limited to values supplied by Chess.com. No fabricated records. Offline data are stored in IndexedDB in this browser and origin, not in the cloud. Export backups regularly. Do not erase the original app until migration is confirmed. Do not use external analysis during active rated games.

## Validation and scope

The included Node tests cover normalization, score, duplicate merging, v1 backup compatibility, and mocked synchronization. TypeScript source was syntax-transpiled using the installed compiler. The restricted build environment could not reach the npm registry, so package installation, full dependency-aware type checking, Vite production build, actual rendering, IndexedDB browser migration, live API and PWA installation have not been end-to-end verified. The ZIP contains source, not a precompiled `dist` bundle or a live hosted app. No package lock could be generated. Run the commands above and acceptance-check each module on your device. Future milestones (Stockfish, evaluation graph, variation tree, heatmap, spaced repetition, automated recommendations) are not in 2.0. The initial migration deliberately uses React built-in state and CSS rather than adding Tailwind, Zustand and Router dependencies; navigation is a React tab state.

## Version 2.1

See [UPDATE-v2.1.md](UPDATE-v2.1.md) for new analytics, upgrade steps, data compatibility, limitations and acceptance tests.

## Version 2.2

See [UPDATE-v2.2.md](UPDATE-v2.2.md) for the patch instructions, new Repertoire Lab, migration behavior, test results and acceptance checklist.

## v2.4: Weakness intelligence
See [UPDATE-v2.4.md](UPDATE-v2.4.md) for installation, evidence rules, limitations and acceptance tests. This release upgrades v2.2 directly; Stockfish (v2.3) is not included. No new dependencies or changes to IndexedDB/backup schema.

## v2.4.1 combined engine release
See [UPDATE-v2.3-v2.4.md](UPDATE-v2.3-v2.4.md) for installation, Stockfish GPL source and license information, and acceptance checks. `npm run dev` and `npm run build` automatically prepare the pinned Stockfish worker and WASM from the npm dependency. Engine reports are saved in the existing JSON backup only after clicking Save report. Use for completed games only.

## v3.5.0 — Advanced Chess Intelligence

See [UPDATE-v3.5.md](UPDATE-v3.5.md) for all nine new modules, installation, limitations, optional encrypted snapshot relay and acceptance tests. Existing v2.6 IndexedDB and backup format are retained. Use **Advanced** in the app to access the new modules. The remote sync relay is optional, not automatically hosted; encrypted file transfer works without it. Weekly reports update on app open/render, not in the background.

## v4.4 Grandmaster UI/UX
See [UPDATE-v4.4.md](UPDATE-v4.4.md) for navigation, customization, visual behavior, installation and regression checks. The original database and engine configuration are retained.

## v4.5 Chessboard Experience

See [UPDATE-v4.5.md](UPDATE-v4.5.md) for the appearance controls, build-time artwork preparation, licensing, regression tests and deployment checklist. `npm run prepare:pieces` retrieves 72 original artwork SVGs at a pinned Lichess revision and the CC0 legal text. They are packaged as local PWA assets during build; source/credits are documented in `public/piece-licenses/NOTICE.txt`.

## v5.1 Theme Studio

Nine preset themes plus one saved custom theme. Open Workspace → Settings & backups → Appearance / accessibility. Preview, validate, apply, export or import a palette. Appearance data is separate from game backups; see [UPDATE-v5.1.md](UPDATE-v5.1.md) for installation and verification.

## v5.1.1 Unified Interactive Controls

Theme-aware shared cards, switches, checkboxes, radio groups, segmented controls and sliders. See [UPDATE-v5.1.1.md](UPDATE-v5.1.1.md) for installation, test results and acceptance checks.
