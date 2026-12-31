import type { PhotoId } from './types'

/*
  Every photo is CC0 (public domain), from the Unsplash collection on Wikimedia Commons.
  They are illustrative. None of them shows a Westlock business.
*/
export const photos: Record<PhotoId, { alt: string; by: string }> = {
  interior: { alt: 'Blue chairs along a leather bench, copper lamps overhead', by: 'Michael Dam' },
  latte: { alt: 'A latte with a leaf poured into the foam', by: 'Drew Coffman' },
  bakery: { alt: 'Trays of cookies and pastries behind glass', by: 'Greta Punch' },
  heron: { alt: 'A heron standing in a weedy pond', by: 'Nancy Vlayen' },
  forest: { alt: 'A forest path with low sun on the trunks', by: 'Sergei Akulich' },
  rink: { alt: 'Outdoor hockey rinks on a frozen pond, seen from above', by: 'Derek Thomson' },
  skates: { alt: 'Old leather skates hanging from a post in the snow', by: 'Terry Matthews' },
  shelves: { alt: 'Long wooden shelves of cloth-bound books', by: 'Davide Cantelli' },
  records: { alt: 'Crates of second-hand records', by: 'Mr Cup / Fabien Barral' },
  engine: { alt: 'The front of a black and red locomotive at a station', by: 'Alex Read' },
  gallery: { alt: 'A stone museum hall with arches and a wide staircase', by: 'Kaiyu Wang' },
  ramen: { alt: 'A bowl of ramen with red chopsticks across it', by: 'Lizette Carrasco' },
  noodles: { alt: 'Fried noodles on a board with chillies and lime', by: 'Elli O.' },
  crates: { alt: 'Market crates of peas, apples, pears and lemons', by: 'Lukas Budimaier' },
  produce: { alt: 'Limes, lemongrass and shallots at a market stall', by: 'Julian Hanslmaier' },
  berries: { alt: 'Red berries on a dark green hedge', by: 'Jessica Furtney' },
  boardwalk: { alt: 'A boardwalk through tall pale grass, seen from above', by: 'Aaron Burden' },
  road: { alt: 'A road through autumn trees into fog', by: 'Tim Gouw' },
}
