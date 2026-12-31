# Status

- **Phase 1**: approved, on `main`.
- **Second design pass**: done, waiting for approval, on `design-pass-2`. See `REDESIGN.md`.

## What the design pass added
Photography, drawn portraits, category markers with clustering, full place pages, a magazine-style
Explore, collections, friend pages, a sample friend request, likes, photos on check-ins, fifteen drawn
badges with preview progress, an editable profile, a passport with stamps, and a new welcome screen.

## Known issues and limits
- All places, people, reviews, tips and check-ins are samples. Ratings are averages of the sample reviews shown.
- Photos are illustrative and credited. None shows a Westlock business.
- The map is a drawing of an invented town. Leaflet replaces it later.
- Your check-ins, photos, likes and profile stay in this browser. Phones allow about 5 MB, roughly 40 photos.
- Badge progress is a local preview. The server must award real badges, points and levels.
- Writing reviews, tips and comments is not built. Those need accounts.
- No service worker, so the app does not open offline.

## QA and security log, second design pass
| Test | Result | Severity | Issue | Fix | Retest |
| --- | --- | --- | --- | --- | --- |
| 131 browser checks, 320 to 1280 px wide | Pass | - | - | - | - |
| Marker tap areas | Fixed | Medium | Invisible width blocked neighbouring markers | Only the marker and its name can be tapped | Pass |
| HTML typed into captions and names | Pass | - | Shown as text | - | - |
| Photo upload: SVG, fake and oversized files | Pass (size limit not exercised) | - | SVG and unreadable files refused | - | - |
| Photo privacy | By design | - | Photos carry hidden location data | Redrawn before saving, which removes it | - |
| Tampered saved data, including script links | Pass | - | Dropped on load | - | - |
| Invalid links | Pass | - | Show a "not here" page or the map | - | - |
| Pending friend's activity | Pass | - | Hidden until the request is accepted | - | - |
| Requests to other servers | Pass | - | None made | - | - |
| Location access | Pass | - | Never requested | - | - |
| Code check (ESLint, core rules) | Pass | - | - | - | - |
| Package vulnerability scan | Not run | - | No package registry in the build environment | Run `npm audit` after the first install | - |
| Vite build and full React types | Not run | - | Same reason. Built with esbuild and the Tailwind compiler; types checked against a stand-in | Run `npm run build` after the first install | - |
| Login, RLS, API | Not applicable | - | No backend yet | Phase 3 | - |
