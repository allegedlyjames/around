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
