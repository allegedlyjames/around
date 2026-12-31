/*
  SAMPLE DATA. Every person, place, review, tip and check-in here is invented so the design
  can be judged. None of it is Westlock data and none of it is real activity.
  It is deleted when the backend is connected.
*/
import { looks } from './looks'
import type { CategoryId, CheckIn, Collection, Person, Place, Review, Tip } from './types'

export const YOU = 'you'

export const categories: { id: CategoryId; label: string; short: string; cover: Place['photos'][0] }[] = [
  { id: 'food', label: 'Food and drink', short: 'Food', cover: 'ramen' },
  { id: 'outdoors', label: 'Parks and outdoors', short: 'Outdoors', cover: 'forest' },
  { id: 'shopping', label: 'Shopping', short: 'Shops', cover: 'crates' },
  { id: 'recreation', label: 'Recreation', short: 'Recreation', cover: 'skates' },
  { id: 'culture', label: 'Culture and history', short: 'Culture', cover: 'gallery' },
]

export const places: Place[] = [
  { id: 'kettle', name: 'Copper Kettle Café', category: 'food', kind: 'Café and bakery', neighbourhood: 'Old Town', address: '14 Mill Street', blurb: 'Counter seats, big windows, cinnamon buns until they run out.', about: 'The bench along the back wall is the one to get. Baking comes out in two rounds, first thing and just before lunch.', photos: ['latte', 'interior', 'bakery'], x: 462, y: 452 },
  { id: 'pond', name: 'Heron Pond Loop', category: 'outdoors', kind: 'Walking trail', neighbourhood: 'Millrace', address: 'Trailhead on Pond Lane', blurb: 'A flat gravel loop around the pond. About twenty minutes.', about: 'The far side runs through the trees and gets the last of the evening light. Look for herons at the reedy end.', photos: ['heron', 'forest'], x: 672, y: 322 },
  { id: 'rink', name: 'North End Rink', category: 'recreation', kind: 'Outdoor rink', neighbourhood: 'Northside', address: '3 Rink Road', blurb: 'Outdoor ice in winter, ball hockey the rest of the year.', about: 'Shinny on one side, learners on the other. There is a warm-up shack with a bench and a very old heater.', photos: ['skates', 'rink'], x: 322, y: 322 },
  { id: 'books', name: 'Second Story Books', category: 'shopping', kind: 'Used books and records', neighbourhood: 'Old Town', address: '22 Mill Street, upstairs', blurb: 'Used paperbacks upstairs, records in the back room.', about: 'Shelved by mood as much as by author. Trade-ins earn store credit, and the record crates change every week.', photos: ['shelves', 'records'], x: 602, y: 532 },
  { id: 'station', name: 'Old Station Museum', category: 'culture', kind: 'Museum', neighbourhood: 'Station Quarter', address: '1 Station Road', blurb: 'The former rail station, kept much as it was.', about: 'You can climb into the cab of the engine out front. Inside, the main hall tells the story of the line.', photos: ['engine', 'gallery'], x: 385, y: 648 },
  { id: 'noodle', name: 'Corner Noodle House', category: 'food', kind: 'Noodle shop', neighbourhood: 'Station Quarter', address: '40 Station Road', blurb: 'Hand-pulled noodles and a short menu.', about: 'Six soups, two dry noodles and whatever is pickled that week. Small room, quick tables.', photos: ['ramen', 'noodles'], x: 556, y: 700 },
  { id: 'market', name: 'Market Hall', category: 'shopping', kind: 'Indoor market', neighbourhood: 'Eastgate', address: '8 Eastgate', blurb: 'Growers and makers under one roof.', about: 'Fruit and vegetables by the door, bread and cheese further in. Bring a bag and more time than you think.', photos: ['crates', 'produce'], x: 742, y: 612 },
  { id: 'green', name: 'Millrace Green', category: 'outdoors', kind: 'Park', neighbourhood: 'Westfield', address: 'Westfield Way', blurb: 'Long grass, berry hedges and a boardwalk straight through it.', about: 'The boardwalk keeps your feet dry in spring. In autumn the hedges turn red and the whole place goes quiet.', photos: ['boardwalk', 'berries'], x: 205, y: 522 },
]

export const friends: Person[] = [
  { id: 'maya', name: 'Maya', bio: 'Here for the buns. Staying for the gossip.', look: looks[0], favourites: ['kettle', 'rink'], badges: ['refill', 'slurp', 'homeice', 'first'] },
  { id: 'theo', name: 'Theo', bio: 'Will walk twenty minutes for soup.', look: looks[1], favourites: ['noodle', 'kettle', 'market'], badges: ['circle', 'slurp', 'basket', 'first'] },
  { id: 'priya', name: 'Priya', bio: 'Birds, mostly.', look: looks[2], favourites: ['pond', 'green'], badges: ['dawn', 'fresh', 'rainorshine', 'first'] },
  { id: 'jonah', name: 'Jonah', bio: 'I do not need more books.', look: looks[3], favourites: ['books', 'station'], badges: ['margin', 'curator', 'first'] },
  { id: 'elise', name: 'Elise', bio: 'Reads the plaques so you do not have to.', look: looks[4], favourites: ['station', 'green', 'books'], badges: ['legend', 'curator', 'inside', 'first'] },
]

/** A sample friend request. Her check-ins stay hidden until you accept. */
export const requester: Person = { id: 'noor', name: 'Noor', bio: 'New in town. Send snacks.', look: looks[5], favourites: ['market'], badges: ['basket', 'first'] }

const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString()
const hours = (h: number) => minutesAgo(h * 60)

export const sampleCheckIns: CheckIn[] = [
  { id: 's1', personId: 'maya', placeId: 'kettle', at: minutesAgo(12), audience: 'friends', caption: 'Got the last cinnamon bun. Not sorry.', photoId: 'bakery', likedBy: ['theo', 'priya', 'elise'], comments: [{ personId: 'theo', text: 'I was RIGHT behind you.' }] },
  { id: 's2', personId: 'theo', placeId: 'kettle', at: minutesAgo(19), audience: 'friends', caption: 'Coffee first. Opinions later.' },
  { id: 's3', personId: 'priya', placeId: 'pond', at: minutesAgo(47), audience: 'friends', caption: 'One very unbothered heron.', photoId: 'heron', likedBy: ['elise', 'jonah'] },
  { id: 's4', personId: 'jonah', placeId: 'books', at: minutesAgo(95), audience: 'friends', caption: 'Went in for one book. Left with five.', photoId: 'records', likedBy: ['maya'], comments: [{ personId: 'elise', text: 'Five is showing restraint.' }] },
  { id: 's7', personId: 'noor', placeId: 'market', at: hours(4), audience: 'friends', caption: 'Bought pears. Made a friend at the cheese stall.', photoId: 'crates' },
  { id: 's5', personId: 'elise', placeId: 'station', at: hours(26), audience: 'friends', caption: 'They let me ring the bell.', photoId: 'engine', likedBy: ['maya', 'theo', 'priya', 'jonah'] },
  { id: 's8', personId: 'theo', placeId: 'noodle', at: hours(31), audience: 'friends', caption: 'Number four. Extra chilli. No regrets yet.', photoId: 'ramen', likedBy: ['maya'] },
  { id: 's6', personId: 'maya', placeId: 'rink', at: hours(50), audience: 'friends', caption: 'Knees: bruised. Morale: high.', photoId: 'skates', likedBy: ['jonah', 'theo'] },
  { id: 's9', personId: 'priya', placeId: 'green', at: hours(74), audience: 'friends', caption: 'Had the whole boardwalk to myself.', photoId: 'boardwalk' },
]

export const sampleReviews: Review[] = [
  { id: 'r1', placeId: 'kettle', personId: 'elise', stars: 5, text: 'Sat by the window for two hours and nobody minded. The coffee is good and the baking is better.', at: hours(200) },
  { id: 'r2', placeId: 'kettle', personId: 'jonah', stars: 4, text: 'Gets busy before noon. Worth the wait if you like people-watching.', at: hours(420) },
  { id: 'r3', placeId: 'pond', personId: 'priya', stars: 5, text: 'Flat all the way round and different every week. The reedy end is best.', at: hours(300) },
  { id: 'r4', placeId: 'pond', personId: 'theo', stars: 4, text: 'Good legs-after-lunch walk. Muddy by the bridge after rain.', at: hours(610) },
  { id: 'r5', placeId: 'books', personId: 'jonah', stars: 5, text: 'I have been told I cannot live here.', at: hours(150) },
  { id: 'r6', placeId: 'station', personId: 'elise', stars: 5, text: 'Small, proud and properly looked after. Talk to whoever is on the desk.', at: hours(330) },
  { id: 'r7', placeId: 'station', personId: 'maya', stars: 4, text: 'Went for the train, stayed for the old photographs.', at: hours(700) },
  { id: 'r8', placeId: 'noodle', personId: 'theo', stars: 5, text: 'Short menu, all of it good. The broth tastes like somebody cared.', at: hours(90) },
  { id: 'r9', placeId: 'market', personId: 'maya', stars: 4, text: 'Go early for bread, late for bargains.', at: hours(500) },
  { id: 'r10', placeId: 'rink', personId: 'maya', stars: 4, text: 'Ice is better on the far side. Bring a thermos.', at: hours(260) },
]

export const sampleTips: Tip[] = [
  { id: 't1', placeId: 'kettle', personId: 'maya', text: 'Second batch of buns comes out just before lunch.' },
  { id: 't2', placeId: 'kettle', personId: 'theo', text: 'Easier to park behind the bank than out front.' },
  { id: 't3', placeId: 'pond', personId: 'priya', text: 'Go clockwise in the evening so the sun is behind you.' },
  { id: 't4', placeId: 'books', personId: 'elise', text: 'Mind the stairs. There is a bell at street level if you need a hand.' },
  { id: 't5', placeId: 'station', personId: 'jonah', text: 'The engine cab is the first thing to close on wet days.' },
  { id: 't6', placeId: 'noodle', personId: 'theo', text: 'Ask for the pickles. They are not on the menu.' },
  { id: 't7', placeId: 'market', personId: 'elise', text: 'The quiet entrance is on the east side. No steps.' },
  { id: 't8', placeId: 'rink', personId: 'maya', text: 'The shack heater needs a kick. Gently.' },
  { id: 't9', placeId: 'green', personId: 'priya', text: 'The boardwalk is slippery with frost.' },
]

export const collections: Collection[] = [
  { id: 'saturday', title: 'A slow Saturday', description: 'Coffee, a walk to earn lunch, then lunch. In that order.', placeIds: ['kettle', 'pond', 'noodle', 'books'] },
  { id: 'rainy', title: 'When it pours', description: 'Four roofs worth standing under until it stops.', placeIds: ['station', 'books', 'market', 'noodle'] },
  { id: 'outside', title: 'Out the back door', description: 'Boots on. Nothing here takes more than an hour.', placeIds: ['green', 'pond', 'rink'] },
]
