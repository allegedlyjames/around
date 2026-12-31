import type { PhotoId } from './types'

/*
  Decoration for categories and the welcome screen: CC0, from the Unsplash collection on Wikimedia Commons.
  None of those shows Westlock, so they never stand in for a venue. The elevator is the exception: a real
  photo of the town, CC BY 2.0, https://www.flickr.com/photos/wilsonhui/10119990274 (cropped).
*/
export const photos: Record<PhotoId, { alt: string; by: string }> = {
  latte: { alt: 'A latte with a leaf poured into the foam', by: 'Drew Coffman' },
  bakery: { alt: 'Trays of cookies and pastries behind glass', by: 'Greta Punch' },
  forest: { alt: 'A forest path with low sun on the trunks', by: 'Sergei Akulich' },
  skates: { alt: 'Old leather skates hanging from a post in the snow', by: 'Terry Matthews' },
  gallery: { alt: 'A stone museum hall with arches and a wide staircase', by: 'Kaiyu Wang' },
  ramen: { alt: 'A bowl of ramen with red chopsticks across it', by: 'Lizette Carrasco' },
  noodles: { alt: 'Fried noodles on a board with chillies and lime', by: 'Elli O.' },
  crates: { alt: 'Market crates of peas, apples, pears and lemons', by: 'Lukas Budimaier' },
  produce: { alt: 'Limes, lemongrass and shallots at a market stall', by: 'Julian Hanslmaier' },
  berries: { alt: 'Red berries on a dark green hedge', by: 'Jessica Furtney' },
  boardwalk: { alt: 'A boardwalk through tall pale grass, seen from above', by: 'Aaron Burden' },
  elevator: { alt: "Westlock's last wooden grain elevator, between steel bins, in 2013", by: 'Wilson Hui' },
  road: { alt: 'A road through autumn trees into fog', by: 'Tim Gouw' },
}
