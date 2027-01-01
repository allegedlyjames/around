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
  /** Shown first, before any friends have checked in. */
  starters: string[]
  /** The sections on Explore. */
  explore: { title: string; as: 'cards' | 'rows' | 'feature'; ids: string[] }[]
}

export const towns: Town[] = [
  { id: 'westlock', name: 'Westlock', county: 'Westlock County', map: westlockMap, home: { x: -330, y: -170 }, places: westlockPlaces as TownRecord[],
    starters: ['kerris', 'tractor-museum', 'aquatic-centre', 'whissellville', 'pioneer-museum', 'lions', 'library'],
    explore: [
      { title: 'Eat and drink', as: 'cards', ids: ['kerris', 'bloom', 'alberta-cafe', 'ramzis', 'basiles'] },
      { title: 'Independent shops', as: 'rows', ids: ['am-clothing', 'lous', 'butcher'] },
      { title: 'At the north end of 100 Avenue', as: 'feature', ids: ['whissellville'] },
      { title: 'Look for the giant weather vane', as: 'feature', ids: ['tractor-museum'] },
      { title: 'Culture and history', as: 'rows', ids: ['pioneer-museum', 'theatre', 'art-club', 'library'] },
    ] },
  { id: 'barrhead', name: 'Barrhead', county: 'County of Barrhead', map: barrheadMap as unknown as typeof westlockMap, home: { x: 0, y: 20 }, places: barrheadPlaces as TownRecord[],
    starters: ['barrhead-daily-bread', 'barrhead-museum', 'barrhead-aquatics', 'barrhead-yuill', 'barrhead-west-of-the-5th', 'barrhead-cecile-martin', 'barrhead-library'],
    explore: [
      { title: 'Eat and drink', as: 'cards', ids: ['barrhead-daily-bread', 'barrhead-west-of-the-5th', 'barrhead-hong-kong', 'barrhead-tim-hortons', 'barrhead-aw'] },
      { title: 'A pagoda in the prairie', as: 'feature', ids: ['barrhead-yuill'] },
      { title: 'Shops', as: 'rows', ids: ['barrhead-johns', 'barrhead-coop', 'barrhead-home-hardware', 'barrhead-iga'] },
      { title: 'Culture and history', as: 'rows', ids: ['barrhead-museum', 'barrhead-heron', 'barrhead-elevators', 'barrhead-library'] },
      { title: 'Out in the county', as: 'rows', ids: ['barrhead-thunder-lake', 'barrhead-golf-club'] },
    ] },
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
