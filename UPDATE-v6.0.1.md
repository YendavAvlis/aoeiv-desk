# Chess Desk 6.0.1 · Stockfish depth 19

## Install on v6.0

1. Export your JSON backup from **Workspace → Settings & backups**. Keep this copy in case you return to v6.0. The older app rejects reports and Tactical Studio data at depth 19.
2. Extract **chess-desk-v6.0.1-stockfish-depth-19-patch.zip** into the v6.0 project root beside `package.json`. Merge folders and replace matching files. The full React ZIP is a separate complete project.
3. Use Node.js 22. Run the installation and verification commands below. Your first build needs an internet connection to download packages, artwork and licenses.
4. Deploy through the existing GitHub Pages workflow by committing and pushing to `main`. On the device, choose **Check update**, reload, and wait for offline caching to finish. Keep existing site data.

## Use deeper analysis

- **Review → Stockfish analysis** opens the engine for completed games. Select a game to see **Search depth**. Post-game Coach and Rapid 30 post-game analysis use the same controls.
- Depth 19 is the initial selection for live evaluation, single-position checks and game reports. The same preference applies when you enable **Live Stockfish** in a Tal exercise review. You can select 8, 10, 12, 14, 16 or 19. This setting stays on the device when local storage is available.
- **Train → Tactical Studio** offers 19 alongside 6, 10 and 14 after an exercise or before the first move in **Play it out**. This separate choice is stored with your training data. The timed Rapid 30 opponent and endgame opponent retain their previous settings.
- Depth controls how far the engine searches each position. **Half-moves** controls how much of the game it analyzes. Depth 19 can take more time and battery. Try a single critical position first. Use **Stop** to cancel a running search. At depth 19 the app allows up to three minutes per position before timing out.
- To replace a previous report, choose **Analyze game** and then **Save report**. Existing reports retain their original depth until you save new analysis. Previously saved games, reviews, board settings and training history remain available. The bundled Stockfish 19 Lite engine and backup format version 2 are unchanged.

## Verification

```sh
npm install --no-fund --no-audit
npm test
npx tsc --noEmit
npm run build
```

For the offline browser suites, install Playwright and Chromium as described in [the v6.0 guide](UPDATE-v6.0.md), then run the following commands.

```sh
python3 scripts/check-development.py
python3 scripts/check-tactics.py
python3 scripts/check-tal.py
```

The tests exercise the real engine at depth 19, cancellation, saved reports, old backup depths, offline evaluation and the Tal and Tactical Studio controls.
