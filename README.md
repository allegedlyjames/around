# around

Your People. Your Friends, All AROUND.

around is a new way to connect, go, and spend time with your friends and everyone who is around.

React 19, TypeScript, Tailwind CSS 4 and Vite. Mobile first.

    npm install
    npm run dev      # start
    npm run build    # type-check, then build to dist/

## Setting up accounts

1. Create a free Supabase project and run `supabase/setup.sql` in its SQL Editor. (The live project already has it.)
2. Copy `.env.example` to `.env.local` and fill in the project URL and public key.

`docs/STATUS.md` lists what works, what is left and what to do before opening to the public.

## Where things are

| Path | What it holds |
| --- | --- |
| `src/data/places-<town>.json` | Each town's directory, with sources |
| `src/data/towns.ts` | The towns, and how to add another |
| `src/data/westlock-map.json` | The map, built from OpenStreetMap by `scripts/fetch-map.mjs` |
| `src/api.ts`, `src/state.tsx` | The connection to Supabase, and what the app knows |
| `src/screens/` | Every screen |
| `src/styles/tokens.css` | Every colour, text size and corner radius |
| `supabase/schema.sql` | Tables, security rules and functions |
| `supabase/test.sql` | Security tests, for a throwaway database |

Map data © OpenStreetMap contributors (ODbL). Photos are CC0, from the Unsplash collection on Wikimedia Commons.
Typeface: DM Sans, SIL Open Font License.
