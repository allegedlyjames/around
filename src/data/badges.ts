import type { BadgeDefinition, CheckIn, Place, Rarity } from './types'

/*
  The badge catalogue. A new badge is a new record: pick a silhouette, a scene and a rarity,
  and describe the rule. In Phase 6 these records move to the database and only the server
  decides who has earned what.
*/
export const badges: BadgeDefinition[] = [
  { id: 'first', name: 'You are here', description: 'The one everybody starts with.', unlock: 'Check in for the first time', category: 'Firsts', rarity: 'common', shape: 'round', scene: 'map', rule: { kind: 'checkins', target: 1 } },
  { id: 'company', name: 'Good company', description: 'Better with people in it.', unlock: 'Check in where a friend has been in the last three hours', category: 'Community', rarity: 'common', shape: 'scallop', scene: 'cheers', rule: { kind: 'company', target: 1 } },
  { id: 'refill', name: 'Bottomless cup', description: 'They know your order by now.', unlock: 'Check in at the same café 3 times', category: 'Food and drink', rarity: 'uncommon', shape: 'hex', scene: 'coffee', rule: { kind: 'place', placeId: 'kettle', target: 3 } },
  { id: 'fresh', name: 'Fresh air', description: 'You went outside. It counts.', unlock: 'Check in at 2 parks or trails', category: 'Outdoors', rarity: 'common', shape: 'arch', scene: 'trail', rule: { kind: 'places', category: 'outdoors', target: 2 } },
  { id: 'slurp', name: 'Slurp loudly', description: 'It is a compliment to the kitchen.', unlock: 'Check in at 2 food and drink places', category: 'Food and drink', rarity: 'common', shape: 'round', scene: 'ramen', rule: { kind: 'places', category: 'food', target: 2 } },
  { id: 'curator', name: 'Curator', description: 'Read every plaque.', unlock: 'Check in at a culture and history place', category: 'Culture', rarity: 'uncommon', shape: 'shield', scene: 'museum', rule: { kind: 'places', category: 'culture', target: 1 } },
  { id: 'basket', name: 'Full basket', description: 'You only came for onions.', unlock: 'Check in at 2 shops or markets', category: 'Exploration', rarity: 'common', shape: 'pennant', scene: 'market', rule: { kind: 'places', category: 'shopping', target: 2 } },
  { id: 'homeice', name: 'Home ice', description: 'Same rink, same bench, same crew.', unlock: 'Check in at a recreation place', category: 'Outdoors', rarity: 'uncommon', shape: 'octagon', scene: 'hockey', rule: { kind: 'places', category: 'recreation', target: 1 } },
  { id: 'margin', name: 'Margin notes', description: 'Someone underlined the good bit.', unlock: 'Check in at Second Story Books twice', category: 'Culture', rarity: 'rare', shape: 'ticket', scene: 'books', rule: { kind: 'place', placeId: 'books', target: 2 } },
  { id: 'rainorshine', name: 'Rain or shine', description: 'The weather gets no vote.', unlock: 'Check in on 7 different days', category: 'Exploration', rarity: 'rare', shape: 'diamond', scene: 'weather', rule: { kind: 'days', target: 7 } },
  { id: 'dawn', name: 'Dawn patrol', description: 'The town was still yours.', unlock: 'Check in between 5 and 8 in the morning', category: 'Rare finds', rarity: 'rare', shape: 'arch', scene: 'sunrise', rule: { kind: 'hours', from: 5, to: 8, target: 1 } },
  { id: 'inside', name: 'Inside tip', description: 'You told people where to park.', unlock: 'Leave a tip that 5 people mark helpful', category: 'Community', rarity: 'epic', shape: 'drop', scene: 'tip', rule: { kind: 'server', target: 5 } },
  { id: 'circle', name: 'Full circle', description: 'A little of everything, all the way around.', unlock: 'Check in at one place in every category', category: 'Exploration', rarity: 'epic', shape: 'octagon', scene: 'circle', rule: { kind: 'categories', target: 5 } },
  { id: 'owl', name: 'Night shift', description: 'The streetlights know your name.', unlock: 'Check in between midnight and 4', category: 'Rare finds', rarity: 'epic', hidden: true, shape: 'round', scene: 'owl', rule: { kind: 'hours', from: 0, to: 4, target: 1 } },
  { id: 'legend', name: 'Local legend', description: 'Ask anyone. They will point at you.', unlock: 'Check in on 100 different days', category: 'Community', rarity: 'legendary', shape: 'crest', scene: 'legend', rule: { kind: 'days', target: 100 } },
]

export const rarityLabel: Record<Rarity, string> = { common: 'Common', uncommon: 'Uncommon', rare: 'Rare', epic: 'Epic', legendary: 'Legendary' }

export interface Progress {
  value: number
  target: number
  /** Set once the badge is complete. */
  unlockedAt?: string
}

/*
  PREVIEW ONLY. Works out progress from the check-ins on this phone so the collection can be
  tried out. It grants nothing: real badges are awarded by the server and never by this code.
*/
export function previewProgress(badge: BadgeDefinition, checkIns: CheckIn[], placeOf: (id: string) => Place | undefined, hadCompany: (c: CheckIn) => boolean): Progress {
  const { rule } = badge
  const ordered = [...checkIns].sort((a, b) => a.at.localeCompare(b.at))
  const seen = new Set<string>()
  for (const c of ordered) {
    const place = placeOf(c.placeId)
    const when = new Date(c.at)
    if (!place) continue
    if (rule.kind === 'checkins') seen.add(c.id)
    else if (rule.kind === 'places' && place.category === rule.category) seen.add(place.id)
    else if (rule.kind === 'place' && place.id === rule.placeId) seen.add(c.id)
    else if (rule.kind === 'days') seen.add(when.toDateString())
    else if (rule.kind === 'categories') seen.add(place.category)
    else if (rule.kind === 'hours' && when.getHours() >= rule.from && when.getHours() < rule.to) seen.add(c.id)
    else if (rule.kind === 'company' && hadCompany(c)) seen.add(c.id)
    if (seen.size >= rule.target) return { value: rule.target, target: rule.target, unlockedAt: c.at }
  }
  return { value: seen.size, target: rule.target }
}
