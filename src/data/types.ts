export type CategoryId = 'food' | 'outdoors' | 'shopping' | 'recreation' | 'culture'

export interface Place {
  id: string
  name: string
  category: CategoryId
  blurb: string
  /** Position on the drawn sample map (0-1000). Not a real coordinate. */
  x: number
  y: number
}

export interface Person {
  id: string
  name: string
  tone: 'navy' | 'blue' | 'sky' | 'ice'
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
}

export interface BadgeDefinition {
  id: string
  name: string
  description: string
  unlock: string
  icon: 'pin' | CategoryId | 'friends' | 'calendar' | 'pencil'
}
