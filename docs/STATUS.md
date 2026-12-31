# Status

`main`: approved Phase 1. `design-pass-2`: approved redesign. `launch`: the real app, in progress.

## Works, tested against a real PostgreSQL database
Sign-up, email confirmation, sign-in, password reset, profile, one-time tutorial saved to the account,
real check-ins with server-side points and badges, passport, saved places, friends by username,
friends-only and private check-ins, block, report, data download, account deletion.

## Needs an account from the owner
Supabase (free) for accounts and data, then Cloudflare Pages (free) for the web address.

## Before opening to the public
- Email: Supabase's built-in sender is for testing only. Connect a proper email sender.
- Privacy notice and terms are drafts. Alberta's PIPA and Canada's PIPEDA need a review, and a contact address.
- Someone has to read reports. For now that is the `reports` table in Supabase.
- Confirm the four places marked "listed": Ramzi's, Apollo Pizza, Alberta Cafe, Boston Pizza.
- Leaked-password protection and CAPTCHA are Supabase settings to switch on.

## Not built yet
Reviews, tips, comments, likes, photos on check-ins, notifications, mayorships, corrections, a moderator screen,
live location sharing. Check-ins rely on honesty: they are limited per hour and per day, but position is not verified.

## Places
37 records in `src/data/places.json`, each with a source and the date checked. Run `node scripts/build-setup.mjs` after editing.
Left out because no reliable source was found: Between The Buns, Mr.ChefAngel, Courtyard Buffet. The Rotary Walking Trail
is real but has no confirmed starting point to pin. No venue photos are used: covers are labelled illustrations or the map.
