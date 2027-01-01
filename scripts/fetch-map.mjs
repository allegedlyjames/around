/*
  Builds one town's map from OpenStreetMap (ODbL, credit "© OpenStreetMap contributors").
  Run it again whenever the map needs refreshing: node scripts/fetch-map.mjs barrhead
  Towns are listed in scripts/towns.json, so a new one needs a line there and a run of this.
*/
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const town = JSON.parse(readFileSync('scripts/towns.json', 'utf8')).find((t) => t.id === process.argv[2])
if (!town) throw new Error('Say which town')
const [south, west, north, east] = town.box
const box = `${south},${west},${north},${east}`
const query = `[out:json][timeout:120];(
way[highway](${box});way[railway=rail](${box});way[building](${box});
way[leisure](${box});relation[leisure](${box});way[landuse](${box});
way[natural~"water|wood"](${box});relation[natural=water](${box});way[waterway](${box});way[tourism](${box});
nwr[name][~"^(amenity|shop|tourism|leisure|historic|office|craft|healthcare)$"~"."](${box});
relation[boundary=administrative][name="${town.name}"](${box});
);out geom;`

/* Named parks, golf courses and campgrounds out in the county, for places that aren't in town. */
const far = `[out:json][timeout:120];nwr[name][~"^(leisure|tourism|boundary)$"~"^(park|golf_course|nature_reserve|camp_site|protected_area)$"](around:32000,${town.lat},${town.lon});out tags center;`

async function ask(query) {
  for (const host of ['https://overpass-api.de', 'https://overpass.private.coffee', 'https://overpass.kumi.systems']) {
    try {
      const res = await fetch(`${host}/api/interpreter`, { method: 'POST', body: new URLSearchParams({ data: query }), headers: { 'User-Agent': 'around-app map build (github.com/allegedlyjames/around)' } })
      if (res.ok) return await res.json()
      console.log(host, res.status)
    } catch (e) { console.log(host, String(e)) }
  }
  throw new Error('No Overpass server answered')
}

/* Metres east and south of the centre of town, so the app can draw without a map library. */
const LAT = town.lat, LON = town.lon
const kx = 111320 * Math.cos((LAT * Math.PI) / 180), ky = 111320
const xy = (p) => [Math.round((p.lon - LON) * kx), Math.round((LAT - p.lat) * ky)]
const thin = (pts, min) => pts.filter((p, i) => i === 0 || i === pts.length - 1 || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) >= min)
const path = (geom, close, min = 3) => { const p = thin(geom.map(xy), min); return p.length < 2 ? '' : `M${p.map((q) => q.join(' ')).join('L')}${close ? 'z' : ''}` }

const { elements } = await ask(query)
const map = { park: '', wood: '', water: '', stream: '', campus: '', building: '', rail: '', main: '', street: '', service: '', trail: '', labels: [] }
const pois = []
const streets = new Map()
const lines = {}
for (const e of elements) {
  const t = e.tags ?? {}
  const rings = e.type === 'relation' ? (e.members ?? []).filter((m) => m.role === 'outer' && m.geometry).map((m) => m.geometry) : e.geometry ? [e.geometry] : []
  const put = (k, close, min) => { for (const r of rings) map[k] += path(r, close, min) }
  if (t.highway && e.type === 'way') {
    const h = t.highway
    if (/^(motorway|trunk|primary|secondary|tertiary)/.test(h)) put('main')
    else if (/^(residential|unclassified|living_street|road)$/.test(h)) put('street')
    else if (h === 'service') put('service')
    else if (/^(footway|path|cycleway|track|pedestrian)$/.test(h) && t.footway !== 'crossing') put('trail')
    if (t.name && rings[0]) (lines[t.name] ??= []).push(rings[0].map(xy))
    if (t.name && rings[0]) { const best = streets.get(t.name); const len = rings[0].length > 1 ? Math.hypot(...[0, 1].map((i) => xy(rings[0][0])[i] - xy(rings[0].at(-1))[i])) : 0; if (!best || len > best.len) streets.set(t.name, { len, g: rings[0].map(xy) }) }
  } else if (t.railway === 'rail') put('rail')
  else if (t.building && e.type === 'way') put('building', true, 1)
  else if (/^(park|playground|garden|nature_reserve|dog_park|golf_course)$/.test(t.leisure ?? '') || /^(recreation_ground|village_green|grass|cemetery)$/.test(t.landuse ?? '') || t.tourism === 'camp_site') put('park', true)
  else if (/^(pitch|track|sports_centre|stadium)$/.test(t.leisure ?? '')) put('campus', true)
  else if (t.natural === 'water') put('water', true)
  else if (t.natural === 'wood' || t.landuse === 'forest') put('wood', true)
  else if (t.waterway && t.waterway !== 'dam') put('stream')
  if (t.name && (t.amenity || t.shop || t.tourism || t.leisure || t.historic || t.office || t.craft || t.healthcare)) {
    const b = e.bounds
    const lat = e.lat ?? (b ? (b.minlat + b.maxlat) / 2 : null), lon = e.lon ?? (b ? (b.minlon + b.maxlon) / 2 : null)
    const keep = Object.fromEntries(Object.entries(t).filter(([k]) => /^(name|alt_name|amenity|shop|tourism|leisure|historic|cuisine|sport|addr:housenumber|addr:street|phone|contact:phone|website|contact:website|wheelchair|opening_hours|check_date)$/.test(k)))
    pois.push({ osm: `${e.type}/${e.id}`, lat: +lat.toFixed(6), lon: +lon.toFixed(6), ...keep })
  }
}
for (const [name, s] of streets) if (s.len > 120) { const m = Math.floor(s.g.length / 2), a = s.g[Math.max(0, m - 1)], b = s.g[m]; let deg = Math.round((Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI); if (deg > 90) deg -= 180; if (deg <= -90) deg += 180; map.labels.push([name, Math.round((a[0] + b[0]) / 2), Math.round((a[1] + b[1]) / 2), deg]) }
mkdirSync('src/data', { recursive: true })
writeFileSync(`src/data/${town.id}-map.json`, JSON.stringify({ source: 'OpenStreetMap contributors, ODbL', fetched: new Date().toISOString().slice(0, 10), lat: LAT, lon: LON, ...map }))
writeFileSync(`scripts/osm-places-${town.id}.json`, JSON.stringify(pois, null, 0).replaceAll('},{', '},\n{'))
writeFileSync(`scripts/osm-streets-${town.id}.json`, JSON.stringify(lines))
const around = (await ask(far)).elements.map((e) => ({ osm: `${e.type}/${e.id}`, lat: e.lat ?? e.center?.lat, lon: e.lon ?? e.center?.lon, name: e.tags.name, kind: e.tags.leisure ?? e.tags.tourism ?? e.tags.boundary }))
writeFileSync(`scripts/osm-county-${town.id}.json`, JSON.stringify(around).replaceAll('},{', '},\n{'))
console.log(Object.fromEntries(Object.entries(map).map(([k, v]) => [k, v.length])), 'places', pois.length)
