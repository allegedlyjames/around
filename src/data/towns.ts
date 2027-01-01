import barrheadMap from './barrhead-map.json'
import barrheadPlaces from './places-barrhead.json'
import westlockMap from './westlock-map.json'
import westlockPlaces from './places-westlock.json'
import type { Place } from './types'

/*
  The towns around covers. One app, one look; only the map and the places differ.
  To add a town: a line in scripts/towns.json, its map (Actions > Refresh a town map), a places file,
  a record here, collections, and a row in the towns table in supabase/schema.sql.
*/
export type TownId = 'westlock' | 'barrhead'
export type TownRecord = Omit<Place, 'x' | 'y' | 'town' | 'rural'>
export interface Town {
  id: TownId
  name: string
  /** The rural municipality around it. Places out there say so. */
  county: string
  map: typeof westlockMap
  /** Where the map opens, in metres from its centre. */
  home: { x: number; y: number }
  places: TownRecord[]
}

export const towns: Town[] = [
  { id: 'westlock', name: 'Westlock', county: 'Westlock County', map: westlockMap, home: { x: -330, y: -170 }, places: westlockPlaces as TownRecord[] },
  { id: 'barrhead', name: 'Barrhead', county: 'County of Barrhead', map: barrheadMap as unknown as typeof westlockMap, home: { x: 0, y: 20 }, places: barrheadPlaces as TownRecord[] },
]
export const townNamed = (id: string | null | undefined) => towns.find((t) => t.id === id)

/* The town is part of your profile. This copy lets the right map open straight away, even offline. */
const KEY = 'around.town'
const kept = () => { try { return localStorage.getItem(KEY) } catch { return null } }
/** Fixed until the app restarts. */
export const town: Town = townNamed(kept()) ?? towns[0]!

/** Restarts around in another town. Does nothing if it is already open, or if this browser can't remember the choice. */
export function openTown(id: string): boolean {
  if (id === town.id || !townNamed(id)) return false
  try { localStorage.setItem(KEY, id) } catch { return false }
  if (kept() !== id) return false
  window.location.hash = 'map'
  window.location.reload()
  return true
}
