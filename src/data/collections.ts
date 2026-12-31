import type { Collection } from './types'

/* Finishing one earns points, so scripts/build-setup.mjs copies these into the database. */
export const collections: Collection[] = [
  { id: 'main-street', title: 'Along 100 Avenue', description: 'Downtown on foot: a café, a bakery, clothes, books and a park.', placeIds: ['kerris', 'bloom', 'am-clothing', 'library', 'whissell'] },
  { id: 'indoors', title: 'Too cold to be outside', description: 'Swim, skate, curl, or look at a great many tractors.', placeIds: ['aquatic-centre', 'spirit-centre', 'curling', 'tractor-museum'] },
  { id: 'parks', title: 'Every town park', description: "The Town's parks, playground and pond in one list.", placeIds: ['whissellville', 'belvedere', 'eastglen', 'lions', 'southview', 'whissell', 'polymanth'] },
]
