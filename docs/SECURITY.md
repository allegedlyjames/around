# Security notes

## How it is meant to work
- The app can only read tables, through row security. Every change is a database function that checks who is asking.
- The founder is one row in `private.founder`, set by hand in the SQL editor with `select private.provision_founder('address');`.
  The address is not in this repository. The role links only when that account's email is verified, then stays with the account
  even if the profile or email changes. A second founder is refused.
- Admin functions start with `private.boss()` (founder) or `private.moderator()`. Hiding a button is never the protection.
- Changes made with them go to `private.audit_log`, which refuses edits and deletions.
- Nobody writes to storage directly. `supabase/functions/upload` checks the person, the limits and the file, redraws the
  picture from pixels alone (max 1 MB, 1280 px) and picks a random name. Place photos stay private until approved.
- The service key exists only inside that function's environment on Supabase.

## Known limits
- GitHub Pages can't send security headers. The page carries a content policy; clickjacking is handled in code.
- Sessions are kept in the browser's local storage, so the content policy matters. After a sign-out elsewhere, or a pause,
  an open session can last up to an hour for reading its own rows. Every function refuses a paused account at once.
- Password length is enforced by the app at 10. Supabase itself accepts its own minimum until that setting is raised.
- Public pages (places, ratings, reviews) have no per-visitor rate limit on the free plan.
- Three reports hide something until a moderator looks, so three fake accounts could hide a review for a while.
- No outside penetration test has been done.

## Tests
`supabase/test.sql` tries what should be refused as well as what should work. `scripts/test-pictures.mjs` feeds the upload
checker hostile files. Both run on every push.

## People search, profiles and covers

- **Opt-in.** `profiles.discoverable` is off until the member turns it on. Until then search, suggestions and `person_page` answer exactly as if the account didn't exist. The same goes for blocked and paused accounts.
- **Every part has its own audience** (`profiles.shows`: private, friends or members). `private.lets()` decides on the server; the app only draws what it is given.
- **Check-ins for everyone** show to non-friends from the next day, with the day only, once per place, without the photo, for 90 days. They are refused at places to stay, and for hidden members. Sharing live is never public.
- **Badges that give away a visit** (one place, a kind of place, a date, a time of day) show only to their owner.
- **Friend requests** never say whether an account exists. The waiting list shows what was typed. Asking again after a decline does nothing for 30 days.
- **Copying the member list** is slowed by `private.pace()`: 40 lookups a minute and 500 a day per account, 20 results a search, at least two letters. It counts lookups and doesn't keep what was searched. Someone with many accounts could still collect public profiles slowly.
- **Covers** go through the same upload function as other pictures (checked, redrawn, metadata gone) into a private bucket. The storage rule lets someone load a cover only if they may open that profile. The app asks for private pictures at a new address each time, so the rules are checked again. Supabase's delivery network still keeps a copy at the old address, for the same sign-in token only (up to an hour), even though we store these as `no-store`: someone who had already loaded a picture could fetch it again that way after it was hidden. Nobody else can.
- **Links** must be `https`, can't contain an `@`, and open with `noreferrer nofollow`. We don't check where they lead.

