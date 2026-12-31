/* Joins the schema with the place directory and badge rules: node scripts/build-setup.mjs */
import { readFileSync, writeFileSync } from 'node:fs'
import { badges } from '../src/data/badges.ts'
import { collections } from '../src/data/collections.ts'
const places = JSON.parse(readFileSync('src/data/places.json', 'utf8'))
const q = (v) => `'${String(v).replaceAll("'", "''")}'`
const seed = `
-- Westlock places -----------------------------------------------------------------------
insert into public.places (id, name, category, lat, lon, source, status, checked_on) values
${places.map((p) => `  (${[p.id, p.name, p.category].map(q)}, ${p.lat}, ${p.lon}, ${[p.source, p.status, p.checked].map(q)})`).join(',\n')}
on conflict (id) do update set name = excluded.name, category = excluded.category, lat = excluded.lat, lon = excluded.lon, source = excluded.source, status = excluded.status, checked_on = excluded.checked_on where places.edited_at is null;

-- Badge rules ----------------------------------------------------------------------------
insert into public.badges (id, rule, target) values
${badges.map((b) => `  (${q(b.id)}, ${q(JSON.stringify(b.rule))}, ${b.rule.target})`).join(',\n')}
on conflict (id) do update set rule = excluded.rule, target = excluded.target where badges.edited_at is null;

insert into private.collections (id, place_ids) values
${collections.map((c) => `  (${q(c.id)}, ${q(`{${c.placeIds.join(',')}}`)})`).join(',\n')}
on conflict (id) do update set place_ids = excluded.place_ids;
`
writeFileSync('supabase/setup.sql', readFileSync('supabase/schema.sql', 'utf8') + seed)
console.log('supabase/setup.sql:', places.length, 'places,', badges.length, 'badges')
