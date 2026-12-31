# Status

## Phase 1: done, waiting for approval
Design tokens, type, logo, app icon, app shell, six tabs, Map home screen, shared components, welcome screen.
Also working as a local preview: activity list, place sheet, check-in, saved places, passport counts.

## Known issues and limits
- The map, people, places and check-ins are samples. The map becomes Leaflet later.
- Check-ins stay in this browser. The one-hour repeat check is a courtesy, not abuse prevention.
- No points or badges are awarded. That must happen on the server.
- `around blue` (#2878E8) with white text is 4.25:1, under the 4.5:1 minimum for normal text.
  Buttons and links use #1C66D1 (5.43:1). The original blue is kept for rings and large type.
- No service worker, so the app does not open offline.

## QA and security log, Phase 1
| Test | Result | Severity | Issue | Fix | Retest |
| --- | --- | --- | --- | --- | --- |
| HTML typed into a caption | Pass | - | Shown as text | - | - |
| Damaged or edited saved data | Pass | - | Ignored on load | - | - |
| Requests to other servers | Pass | - | None made | - | - |
| Secrets in the code | Pass | - | None exist yet | - | - |
| Location access | Pass | - | Never requested | - | - |
| Text contrast | Fixed | Low | Brand blue too light for button text | Darker action blue | Pass |
| Status wording | Fixed | Low | "Out now" implied a live position | Shows place and time only | Pass |
| Package vulnerability scan | Not run | - | No package registry in the build environment | Run `npm audit` after the first install | - |
| Vite production build | Not run | - | Same reason. Built with esbuild and the Tailwind compiler instead | Run `npm run build` after the first install | - |
| Full React type definitions | Not run | - | Checked in strict mode against a small stand-in | `npm run typecheck` after the first install | - |
| Login, RLS, API | Not applicable | - | No backend yet | Phase 3 | - |
