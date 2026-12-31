import map from './westlock-map.json'
import records from './places.json'
import type { CategoryId, PhotoId, Place } from './types'

/* Real places in the Town of Westlock. Every record carries its source and the day it was checked. */
const kx = 111320 * Math.cos((map.lat * Math.PI) / 180)
export const toMap = (lat: number, lon: number) => ({ x: (lon - map.lon) * kx, y: (map.lat - lat) * 111320 })

export const places: Place[] = (records as Omit<Place, 'x' | 'y'>[]).map((p) => ({ ...p, ...toMap(p.lat, p.lon) }))
const byId = new Map(places.map((p) => [p.id, p]))
export const placeById = (id: string): Place | undefined => byId.get(id)

export const categories: { id: CategoryId; label: string; short: string; cover: PhotoId }[] = [
  { id: 'food', label: 'Food and drink', short: 'Food', cover: 'ramen' },
  { id: 'outdoors', label: 'Parks and outdoors', short: 'Outdoors', cover: 'forest' },
  { id: 'recreation', label: 'Recreation', short: 'Recreation', cover: 'skates' },
  { id: 'shopping', label: 'Shopping', short: 'Shops', cover: 'crates' },
  { id: 'culture', label: 'Culture and history', short: 'Culture', cover: 'gallery' },
  { id: 'stay', label: 'Places to stay', short: 'Stay', cover: 'road' },
]

export { collections } from './collections'
