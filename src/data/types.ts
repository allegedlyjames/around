export type CategoryId = 'food' | 'outdoors' | 'shopping' | 'recreation' | 'culture' | 'stay'

export type PhotoId = 'latte' | 'bakery' | 'forest' | 'skates' | 'gallery' | 'ramen' | 'noodles' | 'crates' | 'produce' | 'berries' | 'boardwalk' | 'road' | 'elevator'

export interface Place {
  id: string
  name: string
  category: CategoryId
  kind: string
  address: string
  locality: string
  town: string
  about: string
  lat: number
  lon: number
  /** approximate: placed along the street from its address, within about a block. */
  pin: 'exact' | 'approximate'
  /** official: from the owner or the Town. mapped: OpenStreetMap. listed: a public listing only. local: confirmed open by the around team. */
  status: 'official' | 'mapped' | 'listed' | 'local'
  source: string
  checked: string
  /** Approved photos people sent in, newest first. */
  shots?: { path: string; credit: string }[]
  /** Closed, duplicate or removed by the founder. Old stamps still work. */
  hidden?: boolean
  /** Only a real, licensed photo of this place, saved as public/places/<id>-480.webp and -960.webp. */
  photo?: { by: string; licence: string; source: string }
  phone?: string
  website?: string
  hours?: string[]
  hoursNote?: string
  /** Metres east and south of the centre of the map. */
  x: number
  y: number
  /** Outside the drawn map, out in the county. */
  rural: boolean
}

export type HairStyle = 'waves' | 'curls' | 'bun' | 'beanie' | 'bob' | 'scarf' | 'crop'

export interface Look {
  hair: HairStyle
  skin: string
  hairColour: string
  shirt: string
  backdrop: string
  glasses?: boolean
  beard?: boolean
}

/** A real person. look picks one of the drawn portraits. */
export interface Person {
  id: string
  username: string | null
  name: string | null
  bio: string
  look: number
  /** A random file name in the public avatars bucket. */
  avatar?: string | null
  /** True for one account only. Decided by the database. */
  founder?: boolean
}

/** members: everyone signed in, from the next day, without the time. */
export type Audience = 'members' | 'friends' | 'private'

export interface CheckIn {
  id: string
  personId: string
  placeId: string
  /** UTC, ISO 8601 */
  at: string
  audience: Audience
  caption: string
  /** Path in private storage. Only the person and the friends who can see the check-in may open it. */
  photo: string | null
  likes: number
  liked: boolean
  comments: Comment[]
}

export interface Author { name: string | null; look: number; avatar?: string | null; founder?: boolean }
export interface Comment { id: string; mine: boolean; by: Author; text: string; at: string }

export interface Collection {
  town: string
  id: string
  title: string
  description: string
  placeIds: string[]
}

export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary'
export type BadgeShape = 'round' | 'hex' | 'arch' | 'shield' | 'diamond' | 'scallop' | 'octagon' | 'pennant' | 'ticket' | 'crest' | 'drop'

/** How a badge is earned. The server counts; see private.badge_value in supabase/schema.sql. */
export type BadgeRule = { target: number } & (
  | { kind: 'checkins' | 'distinct' | 'days' | 'weeks' | 'categories' | 'seasons' | 'company' | 'photos' | 'friends' | 'saves' | 'reviews' | 'tips' | 'helpful' | 'comments' | 'likes' | 'corrections' | 'mayor' | 'founder' }
  | { kind: 'places' | 'same_place'; category: CategoryId }
  | { kind: 'place'; place: string; also?: string[] }
  | { kind: 'any_of'; places: string[] }
  | { kind: 'hours'; from: number; to: number }
  | { kind: 'weekday'; days: number[] }
  | { kind: 'months'; months: number[] }
  | { kind: 'date'; date: string }
)

export interface BadgeDefinition {
  id: string
  name: string
  description: string
  unlock: string
  /** How it reads in Barrhead, when it belongs to one place. */
  barrhead?: string
  category: 'Firsts' | 'Exploration' | 'Coming back' | 'Seasons' | 'Food and drink' | 'Shops' | 'Outdoors' | 'Recreation' | 'Culture' | 'Community' | 'Rare finds'
  rarity: Rarity
  hidden?: boolean
  paused?: boolean
  /** Can't be earned in the town you're in. */
  elsewhere?: boolean
  shape: BadgeShape
  scene: string
  rule: BadgeRule
}
