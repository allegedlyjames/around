import type { Collection } from './types'

/* Finishing one earns points, so scripts/build-setup.mjs copies these into the database. */
export const collections: Collection[] = [
  { town: 'westlock', id: 'main-street', title: 'Along 100 Avenue', description: 'Downtown on foot: a café, a bakery, clothes, books and a park.', placeIds: ['kerris', 'bloom', 'am-clothing', 'library', 'whissell'] },
  { town: 'westlock', id: 'indoors', title: 'Too cold to be outside', description: 'Swim, skate, curl, or look at a great many tractors.', placeIds: ['aquatic-centre', 'spirit-centre', 'curling', 'tractor-museum'] },
  { town: 'westlock', id: 'parks', title: 'Every town park', description: "The Town's parks, playground and pond in one list.", placeIds: ['whissellville', 'belvedere', 'eastglen', 'lions', 'southview', 'whissell', 'polymanth'] },
  { town: 'barrhead', id: 'barrhead-main-street', title: 'Along 50 Street', description: 'The main street on foot: bread, clothes and a meal around the corner.', placeIds: ['barrhead-daily-bread', 'barrhead-johns', 'barrhead-hong-kong', 'barrhead-west-of-the-5th'] },
  { town: 'barrhead', id: 'barrhead-indoors', title: 'One very useful corner', description: 'Skate, swim, curl, bowl and visit a museum, all within a few minutes\' walk.', placeIds: ['barrhead-agrena', 'barrhead-aquatics', 'barrhead-curling', 'barrhead-bowling', 'barrhead-museum'] },
  { town: 'barrhead', id: 'barrhead-parks', title: 'Every park we know', description: 'Playgrounds, a pump track, a Zen garden and a pagoda.', placeIds: ['barrhead-cecile-martin', 'barrhead-lions', 'barrhead-denthor', 'barrhead-rosemary-empey', 'barrhead-all-wheel-park', 'barrhead-triangle', 'barrhead-yuill'] },
]
