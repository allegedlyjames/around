export type CategoryId = 'food' | 'outdoors' | 'shopping' | 'recreation' | 'culture'

export type PhotoId =
  | 'interior' | 'latte' | 'bakery' | 'heron' | 'forest' | 'rink' | 'skates' | 'shelves' | 'records'
  | 'engine' | 'gallery' | 'ramen' | 'noodles' | 'crates' | 'produce' | 'berries' | 'boardwalk' | 'road'

export interface Place {
  id: string
  name: string
  category: CategoryId
  kind: string
  neighbourhood: string
  address: string
  blurb: string
  about: string
  /** The first photo is the cover. */
  photos: [PhotoId, ...PhotoId[]]
  /** Position on the drawn sample map (0-1000). Not a real coordinate. */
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

export interface Person {
  id: string
  name: string
  bio: string
  /** Without a look, the avatar falls back to an initial. */
  look?: Look
  favourites: string[]
  badges: string[]
}

export type Audience = 'friends' | 'private'

export interface CheckIn {
  id: string
  personId: string
  placeId: string
  /** UTC, ISO 8601 */
  at: string
  audience: Audience
  caption?: string
  /** Sample photo from the library. */
  photoId?: PhotoId
  /** Photo you added: a small JPEG data URL, kept on this device. */
  photo?: string
  likedBy?: string[]
  comments?: { personId: string; text: string }[]
}

export interface Review {
  id: string
  placeId: string
  personId: string
  stars: 1 | 2 | 3 | 4 | 5
  text: string
  at: string
}

export interface Tip {
  id: string
  placeId: string
  personId: string
  text: string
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

/** How a badge is earned. 'server' rules can't be previewed on a phone. */
export type BadgeRule =
  | { kind: 'checkins'; target: number }
  | { kind: 'places'; category: CategoryId; target: number }
  | { kind: 'place'; placeId: string; target: number }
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
