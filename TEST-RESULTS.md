# v3.0 verification

- `npm test`: 20/20 passed (9 original and 11 new). Includes v1/v2 migration, v3 round trip, invalid backup rejection, scoring, 625 matrix cells, filters, army calculations, guide response fixture, World response fixture, scenario coverage and tree transitions.
- `npm run typecheck`: passed (existing models.ts only; not full JSX type safety).
- TypeScript AST syntax parse: 21 JS/JSX/TS source files, zero diagnostics. Static check only, not a production build.
- npm registry `npm ping`: failed EAI_AGAIN DNS. No dependency install or real browser test performed.
- Production build, external APIs, PWA service worker update, IndexedDB migration on device, offline reopen, and UI verification pending.

## Acceptance checks after deploy
1. Export original backup, upgrade at same URL; confirm existing matches, notes, units, attempts and settings.
2. Assess one skill, refresh and verify it remains; unassessed skills show unknown.
3. Save a sourced build, open timed trainer, finish and save attempt.
4. Complete decision and branch scenarios; confirm history and mastery.
5. Compare two armies and adjust counts/bonus; check resource totals.
6. Filter matrix, open a cell, confirm match count and sample threshold.
7. Set a hotkey, start prompt, press assigned key; verify response history.
8. Add a replay observation and confirm timeline and strategic coach.
9. Fetch public stats; save source-linked benchmark, verify comparison.
10. Toggle dashboard widgets, change theme and civilization; verify state on refresh.
11. Export v3 JSON; restore only after backing up. Verify all new fields persist.
12. Close older PWA clients, reopen latest version, then go offline and reload. Test mobile layout and installation. APIs should fail gracefully when offline.
