import map from './westlock-map.json'
import records from './places.json'
import type { CategoryId, PhotoId, Place } from './types'

/* Real places in the Town of Westlock. Every record carries its source and the day it was checked. */
const kx = 111320 * Math.cos((map.lat * Math.PI) / 180)
export const toMap = (lat: number, lon: number) => ({ x: (lon - map.lon) * kx, y: (map.lat - lat) * 111320 })
export const toLatLon = (x: number, y: number) => ({ lat: map.lat - y / 111320, lon: map.lon + x / kx })

export const places: Place[] = (records as Omit<Place, 'x' | 'y'>[]).map((p) => ({ ...p, ...toMap(p.lat, p.lon) }))
const byId = new Map(places.map((p) => [p.id, p]))
export const placeById = (id: string): Place | undefined => byId.get(id)
/** The same, but only if it is still on the map. */
export const listed = (id: string): Place[] => { const p = byId.get(id); return p && !p.hidden ? [p] : [] }

type Change = Pick<Place, 'id' | 'name' | 'category' | 'lat' | 'lon' | 'checked'> & { kind: string | null; about: string | null; address: string | null; phone: string | null; website: string | null; hours: string[] | null; hidden: boolean }
/** Lays the founder's live changes and approved photos over the directory that ships with the app. */
export function updatePlaces(changes: Change[], photos: Record<string, { path: string; credit: string }[]>) {
  for (const c of changes) {
    const old = byId.get(c.id)
    /* A place that was only hidden keeps the details it shipped with. */
    const edited = c.kind !== null
    byId.set(c.id, {
      ...(old ?? { locality: 'Westlock', pin: 'exact' as const, source: '', about: '', kind: '', address: '' }),
      id: c.id, name: c.name, category: c.category, lat: c.lat, lon: c.lon, checked: c.checked, hidden: c.hidden, status: edited ? 'local' : old?.status ?? 'local',
      ...(edited ? { kind: c.kind ?? '', about: c.about ?? '', address: c.address ?? '', phone: c.phone ?? undefined, website: c.website ?? undefined, hours: c.hours?.length ? c.hours : undefined, hoursNote: undefined } : {}),
      ...toMap(c.lat, c.lon),
    } as Place)
  }
  for (const [id, p] of byId) byId.set(id, { ...p, shots: photos[id] ?? [] })
  places.splice(0, places.length, ...[...byId.values()].filter((p) => !p.hidden))
}

export const categories: { id: CategoryId; label: string; short: string; cover: PhotoId }[] = [
  { id: 'food', label: 'Food and drink', short: 'Food', cover: 'ramen' },
  { id: 'outdoors', label: 'Parks and outdoors', short: 'Outdoors', cover: 'forest' },
  { id: 'recreation', label: 'Recreation', short: 'Recreation', cover: 'skates' },
  { id: 'shopping', label: 'Shopping', short: 'Shops', cover: 'crates' },
  { id: 'culture', label: 'Culture and history', short: 'Culture', cover: 'gallery' },
  { id: 'stay', label: 'Places to stay', short: 'Stay', cover: 'road' },
]

export { collections } from './collections'
