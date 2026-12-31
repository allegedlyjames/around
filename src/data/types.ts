export type CategoryId = 'food' | 'outdoors' | 'shopping' | 'recreation' | 'culture' | 'stay'

export type PhotoId = 'latte' | 'bakery' | 'forest' | 'skates' | 'gallery' | 'ramen' | 'noodles' | 'crates' | 'produce' | 'berries' | 'boardwalk' | 'road'

export interface Place {
  id: string
  name: string
  category: CategoryId
  kind: string
  address: string
  locality: string
  about: string
  lat: number
  lon: number
  /** approximate: placed along the street from its address, within about a block. */
  pin: 'exact' | 'approximate'
  /** official: from the owner or the Town. mapped: OpenStreetMap. listed: a public listing only. */
  status: 'official' | 'mapped' | 'listed'
  source: string
  checked: string
  /** Illustrative only. Never a photo of this place. */
  photo?: PhotoId
  phone?: string
  website?: string
  hours?: string[]
  hoursNote?: string
  /** Metres east and south of the centre of the map. */
  x: number
  y: number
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
}

export type Audience = 'friends' | 'private'

export interface CheckIn {
  id: string
  personId: string
  placeId: string
  /** UTC, ISO 8601 */
  at: string
  audience: Audience
  caption: string
}

export interface Collection {
  id: string
  title: string
  description: string
  placeIds: string[]
}

export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary'
export type BadgeShape = 'round' | 'hex' | 'arch' | 'shield' | 'diamond' | 'scallop' | 'octagon' | 'pennant' | 'ticket' | 'crest' | 'drop'
export type BadgeScene =
  | 'map' | 'coffee' | 'trail' | 'museum' | 'weather' | 'hockey' | 'tip' | 'cheers' | 'ramen'
  | 'sunrise' | 'legend' | 'circle' | 'market' | 'owl' | 'books'

/** How a badge is earned. 'server' badges wait for features that aren't open yet. */
export type BadgeRule =
  | { kind: 'checkins'; target: number }
  | { kind: 'places'; category: CategoryId; target: number }
  | { kind: 'same_place'; category: CategoryId; target: number }
  | { kind: 'days'; target: number }
  | { kind: 'categories'; target: number }
  | { kind: 'hours'; from: number; to: number; target: number }
  | { kind: 'company'; target: number }
  | { kind: 'server'; target: number }

export interface BadgeDefinition {
  id: string
  name: string
  description: string
  unlock: string
  category: 'Firsts' | 'Exploration' | 'Food and drink' | 'Outdoors' | 'Culture' | 'Community' | 'Rare finds'
  rarity: Rarity
  hidden?: boolean
  shape: BadgeShape
  scene: BadgeScene
  rule: BadgeRule
}
