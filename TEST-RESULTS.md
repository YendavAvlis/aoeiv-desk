# Verification — v2.0
Performed in creation environment:
- 9 Node regression tests: roster/template, v1 backup migration, v2 round trip, invalid backups, timeline parser, economy math, combat math, coaching, fixture-based API normalization.
- TypeScript `tsc --noEmit` for typed model/helper module.
- JSX syntax checked using installed TypeScript transpiler; JavaScript core syntax checked using Node.
- ZIP structure and workflow inclusion inspected.

Not verified: npm dependency installation (DNS EAI_AGAIN), Vite production build, browser runtime, PWA installation/offline reload, real IndexedDB persistence/migration, visual/mobile rendering, live AoE4 World API/CORS, audio in browser. No GitHub deployment performed. GitHub Actions will run install, regression tests, typecheck and build before publishing. The tests do not certify UI behavior or API compatibility.

## Browser acceptance checklist after deployment
- Open application; verify all 13 navigation pages, all 25 civs, mobile menu and 5 themes.
- Create/edit/delete a match; enter zero TC idle; refresh and check persistence. Review D3 analytics.
- Save a build, start/pause/resume timer, check steps, save attempt. Toggle sound; verify cue while active.
- Complete quiz, log drill, save matchup/map note, mark lesson; reload.
- Export v2 backup. Import a v1 backup; compare counts and content; restore v2 backup. Reject malformed backup without changing data.
- Change worker allocation and duel stats; compare values to regression fixtures.
- Search real player, fetch public ranked games, preview and import twice; verify no duplicates. Handle CORS/network errors without data loss. Fetch individual unit JSON and verify against explorer.
- Load HTTPS build once, confirm service worker ready, install, disable network and reopen. Core pages and local edits should work. Reconnect for API.
- Check on Android portrait and desktop. Test keyboard focus, reduced-motion preference, and text contrast. No automated accessibility audit was run.
