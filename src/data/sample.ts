/*
  SAMPLE DATA. Every person, place and check-in here is invented so the design
  can be judged. None of it is Westlock data and none of it is real activity.
  It is deleted when the backend is connected.
*/
import type { BadgeDefinition, CategoryId, CheckIn, Person, Place } from './types'

export const YOU = 'you'

export const categories: { id: CategoryId; label: string }[] = [
  { id: 'food', label: 'Food and drink' },
  { id: 'outdoors', label: 'Parks and outdoors' },
  { id: 'shopping', label: 'Shopping' },
  { id: 'recreation', label: 'Recreation' },
  { id: 'culture', label: 'Culture and history' },
]

export const places: Place[] = [
  { id: 'kettle', name: 'Copper Kettle Café', category: 'food', blurb: 'Counter seats, big windows, cinnamon buns until they run out.', x: 470, y: 455 },
  { id: 'pond', name: 'Heron Pond Loop', category: 'outdoors', blurb: 'A flat gravel loop around the pond. About twenty minutes.', x: 672, y: 318 },
  { id: 'rink', name: 'North End Rink', category: 'recreation', blurb: 'Outdoor ice in winter, ball hockey the rest of the year.', x: 330, y: 325 },
  { id: 'books', name: 'Second Story Books', category: 'shopping', blurb: 'Used paperbacks upstairs, records in the back room.', x: 598, y: 530 },
  { id: 'station', name: 'Old Station Museum', category: 'culture', blurb: 'The former rail station, kept much as it was.', x: 385, y: 640 },
  { id: 'noodle', name: 'Corner Noodle House', category: 'food', blurb: 'Hand-pulled noodles and a short menu.', x: 560, y: 690 },
  { id: 'market', name: 'Market Hall', category: 'shopping', blurb: 'Growers and makers under one roof.', x: 740, y: 610 },
  { id: 'green', name: 'Millrace Green', category: 'outdoors', blurb: 'Open lawn, picnic tables and a bandstand.', x: 205, y: 520 },
]

export const friends: Person[] = [
  { id: 'maya', name: 'Maya', tone: 'navy' },
  { id: 'theo', name: 'Theo', tone: 'blue' },
  { id: 'priya', name: 'Priya', tone: 'sky' },
  { id: 'jonah', name: 'Jonah', tone: 'ice' },
  { id: 'elise', name: 'Elise', tone: 'blue' },
]

const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString()

export const sampleCheckIns: CheckIn[] = [
  { id: 's1', personId: 'maya', placeId: 'kettle', at: minutesAgo(12), audience: 'friends', caption: 'Got the last cinnamon bun. Not sorry.' },
  { id: 's2', personId: 'theo', placeId: 'kettle', at: minutesAgo(19), audience: 'friends' },
  { id: 's3', personId: 'priya', placeId: 'pond', at: minutesAgo(47), audience: 'friends', caption: 'One very unbothered heron.' },
  { id: 's4', personId: 'jonah', placeId: 'books', at: minutesAgo(95), audience: 'friends', caption: 'Went in for one book. Left with five.' },
  { id: 's5', personId: 'elise', placeId: 'station', at: minutesAgo(26 * 60), audience: 'friends' },
  { id: 's6', personId: 'maya', placeId: 'rink', at: minutesAgo(50 * 60), audience: 'friends', caption: 'Knees: bruised. Morale: high.' },
]

export const badges: BadgeDefinition[] = [
  { id: 'first', name: 'You are here', description: 'The one everybody starts with.', unlock: 'Check in for the first time', icon: 'pin' },
  { id: 'company', name: 'Good company', description: 'Better with people in it.', unlock: 'Check in where a friend checked in the same day', icon: 'friends' },
  { id: 'refill', name: 'Bottomless cup', description: 'They know your order by now.', unlock: 'Check in at 5 food and drink places', icon: 'food' },
  { id: 'fresh', name: 'Fresh air', description: 'You went outside. It counts.', unlock: 'Check in at 3 parks or trails', icon: 'outdoors' },
  { id: 'curator', name: 'Curator', description: 'Read every plaque.', unlock: 'Check in at 3 culture and history places', icon: 'culture' },
  { id: 'rainorshine', name: 'Rain or shine', description: 'The weather gets no vote.', unlock: 'Check in on 7 different days in a month', icon: 'calendar' },
  { id: 'homeice', name: 'Home ice', description: 'Same rink, same bench, same crew.', unlock: 'Check in at 3 recreation places', icon: 'recreation' },
  { id: 'inside', name: 'Inside tip', description: 'You told people where to park.', unlock: 'Leave a tip that 5 people mark helpful', icon: 'pencil' },
]
