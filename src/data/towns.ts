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
      { title: 'Independent shops', as: 'rows', ids: ['am-clothing', 'flower-barn', 'pristine-floral', 'lous', 'butcher'] },
      { title: 'For the house, farm and pets', as: 'rows', ids: ['home-hardware', 'peavey-mart', 'ufa-store', 'pet-valu', 'pets-plus'] },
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

/* Home is part of your profile. A visit is only on this phone: it opens another town's map until you go home.
   Both are kept here so the right map opens straight away, even offline. */
const HOME = 'around.town'
const VISIT = 'around.visit'
const kept = (key: string) => { try { return townNamed(localStorage.getItem(key)) } catch { return undefined } }
const keep = (key: string, id: string | null) => { try { if (id) localStorage.setItem(key, id); else localStorage.removeItem(key) } catch { /* Checked below, by reading it back. */ } }

/** Where you live, as far as this phone knows. */
export const homeTown: Town = kept(HOME) ?? towns[0]!
/** The town on screen. Fixed until the app restarts. */
export const town: Town = kept(VISIT) ?? homeTown
export const visiting = town.id !== homeTown.id

/** Restarts if a different town should be open now. Does nothing if this browser can't remember the choice. */
function restart(screen: string): boolean {
  const want = kept(VISIT) ?? kept(HOME)
  if (!want || want.id === town.id) return false
  window.location.hash = screen
  window.location.reload()
  return true
}
/** Your home town, from your account. Moving ends any visit. */
export function openTown(id: string): boolean {
  if (!townNamed(id)) return false
  if (id !== homeTown.id) { keep(HOME, id); keep(VISIT, null) }
  return restart('map')
}
/** Look around, and check in, somewhere else. Your home town doesn't change. */
export function visitTown(id: string, screen: 'map' | 'check-in' = 'map'): boolean {
  keep(HOME, homeTown.id)
  keep(VISIT, id === homeTown.id ? null : id)
  return restart(screen)
}
export const endVisit = () => keep(VISIT, null)
/** Which town a position is in or beside. Worked out on the phone. */
export const townAt = (lat: number, lon: number) => towns.find((t) => Math.hypot((lon - t.map.lon) * 111320 * Math.cos((t.map.lat * Math.PI) / 180), (lat - t.map.lat) * 111320) < 6000)
