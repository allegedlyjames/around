# Status

`main`: approved Phase 1. `design-pass-2`: approved redesign. `launch`: the real app.

## Built and tested
Accounts, profile, one-time tutorial, check-ins with photos, passport, saved places, collections, friends by username,
likes, comments, reviews and ratings, tips and helpful votes, corrections, mayorships (opt-in, 30 days, at least 3 different days),
notifications inside the app, 118 badges, points and levels, reports, moderation, time-limited friends-only location sharing,
profile pictures with crop and zoom, place suggestions, place photos with approval, a founder console with an activity log,
data download and account deletion. See `docs/SECURITY.md`. Every write goes through a database function; clients can't write to any table.

## Hosting
Supabase project `around` (Canada, free plan). GitHub Pages publishes `main` through `.github/workflows/pages.yml`.
Pages needs a public repository on GitHub's free plan. It can't send security headers, so the policy is a tag in the page.
HSTS and frame-ancestors aren't available there; the app refuses to run inside another page instead.

## Before opening to the public
- Email: Supabase's built-in sender is for testing only and won't reach the public. Connect a proper email sender.
- The privacy notice and terms are complete and match what the app does, but no lawyer has reviewed them.
  Contact address and date: `src/data/contact.ts`. Answer access requests within 45 days.
- Turn on leaked-password protection (paid plan) or a CAPTCHA in Supabase if sign-ups are abused.
- Free Supabase projects pause after a week without activity.

## Known limits
Check-ins rely on honesty: they are limited per hour and per day, but position is not verified.
Corrections and closures are made in the founder console and reach everyone at once. Photos aren't scanned automatically:
three different reports hide something until a moderator looks. No push notifications.

## Places
37 records in `src/data/places-westlock.json` and 33 in `src/data/places-barrhead.json`, each with a source and the date checked. Run `node scripts/build-setup.mjs` after editing.
Ramzi's, Apollo Pizza, Alberta Cafe and Boston Pizza were confirmed open by the owner of around in December 2026.
Left out because no reliable source was found: Between The Buns, Mr.ChefAngel, Courtyard Buffet. The Rotary Walking Trail
is real but has no confirmed starting point to pin. No reusable photo of any listed place was found, so places have drawings and link to Google Maps and Apple Maps.
The town photo on Explore is by Wilson Hui, CC BY 2.0.

## Adding a real photo of a place
Only with permission. Save it as `public/places/<id>-480.webp` and `<id>-960.webp`, then add
`"photo": { "by": "...", "licence": "...", "source": "..." }` to the place in the town's `src/data/places-<town>.json`.

## Privacy
Check-ins are Only me unless someone picks Approved friends, and the database accepts nothing else. Other people see the day
of a review or tip, never the time. Profile has Make everything private.

## Adding a moderator
Founder console, People, pick the person, Make moderator.

## Towns

Home is on the account; visiting another town is only on the phone (`around.visit`). The server allows check-ins at any listed place in any town.
