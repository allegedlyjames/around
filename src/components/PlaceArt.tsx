import type { CategoryId, Place } from '../data/types'
import { drawn, object } from './badgeScenes'

/*
  Shown when there is no licensed photo of a place: a drawn setting for its category with one
  object for its kind. It is plainly a drawing, so nobody mistakes it for the venue.
*/
const box = (x: number, y: number, w: number, h: number, f: string, q = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q}" fill="${f}"/>`
const dot = (x: number, y: number, q: number, f: string) => `<circle cx="${x}" cy="${y}" r="${q}" fill="${f}"/>`
const fill = (d: string, f: string) => `<path d="${d}" fill="${f}"/>`
const row = (n: number, draw: (i: number) => string) => Array.from({ length: n }, (_, i) => draw(i)).join('')
const pine = (x: number, y: number, k: number, f: string) => `<g transform="translate(${x} ${y}) scale(${k})">${fill('M0-34 11-16H6L14-2h-28l8-14h-5z', f)}${box(-2, -2, 4, 8, '#6b4528')}</g>`

const settings: Record<CategoryId, string> = {
  food: box(0, 0, 300, 200, '#ffdf9e') + dot(150, 78, 74, '#ffeec6') + row(15, (i) => fill(`M${i * 20} 0h20v16a10 10 0 0 1-20 0z`, i % 2 ? '#fff' : '#e0614a')) + box(0, 132, 300, 68, '#b8693a') + box(0, 132, 300, 7, '#d98a52') + row(2, (i) => box(30 + i * 214, 104, 26, 28, '#4b8fb8', 5) + `<path d="M${43 + i * 214} 104V84m0 10-8-8m8 8 8-8" fill="none" stroke="#2b8a60" stroke-width="5" stroke-linecap="round"/>`),
  outdoors: box(0, 0, 300, 200, '#a9def5') + dot(236, 42, 20, '#fff3b8') + `<g fill="#fff"><ellipse cx="62" cy="40" rx="26" ry="9"/><ellipse cx="78" cy="33" rx="17" ry="10"/></g>` + fill('M0 112q70-44 150-10t150-14v112H0z', '#8fcf8a') + pine(30, 126, 1.5, '#2f8f5b') + pine(60, 134, 1.2, '#3fa35f') + pine(268, 128, 1.6, '#2f8f5b') + pine(238, 136, 1.2, '#3fa35f') + fill('M0 134q150-24 300 0v66H0z', '#63b765') + `<path d="M150 200c-20-24 34-30 6-66" fill="none" stroke="#f3dfb0" stroke-width="14" stroke-linecap="round"/>`,
  shopping: box(0, 0, 300, 200, '#ffd3c2') + dot(150, 80, 74, '#ffe6db') + [38, 82].map((y) => box(0, y, 72, 6, '#b06f0c') + box(228, y, 72, 6, '#b06f0c')).join('') + [['#2878e8', 6, 18, 14, 20], ['#f6c560', 24, 12, 18, 26], ['#2b8a60', 48, 20, 14, 18], ['#d9573f', 8, 58, 20, 24], ['#a99be0', 34, 64, 26, 18], ['#72c3b4', 236, 12, 18, 26], ['#d9573f', 260, 20, 22, 18], ['#f6c560', 240, 62, 14, 20], ['#2878e8', 262, 56, 20, 26]].map(([f, x, y, w, h]) => box(Number(x), Number(y), Number(w), Number(h), String(f), 3)).join('') + box(0, 134, 300, 66, '#e9a06a') + box(0, 134, 300, 6, '#c97b30'),
  recreation: box(0, 0, 300, 200, '#5aa5ea') + row(4, (i) => box(0, 14 + i * 22, 300, 9, i % 2 ? '#7cbcf2' : '#8fc7f5')) + dot(150, 78, 70, '#b9defa') + box(0, 122, 300, 78, '#f1f9ff') + box(0, 118, 300, 7, '#ffcf4d') + `<ellipse cx="150" cy="160" rx="92" ry="22" fill="none" stroke="#d8453b" stroke-width="5"/>` + box(0, 157, 58, 5, '#2878e8') + box(242, 157, 58, 5, '#2878e8'),
  culture: box(0, 0, 300, 200, '#cfc4f3') + fill('M150-20 62 140h176z', '#e4ddfb') + [14, 262].map((x) => box(x - 6, 14, 36, 9, '#f7edd8', 2) + box(x, 23, 24, 112, '#f7edd8') + box(x + 6, 23, 4, 112, '#e0cfa8') + box(x + 14, 23, 4, 112, '#e0cfa8')).join('') + box(0, 134, 300, 66, '#8a78dc') + box(96, 126, 108, 18, '#f7edd8', 3) + box(104, 144, 92, 56, '#e6d3ac'),
  stay: box(0, 0, 300, 200, '#24346b') + dot(238, 38, 16, '#fbe7ae') + dot(246, 33, 14, '#24346b') + [[30, 30], [70, 18], [120, 34], [190, 20], [270, 74], [22, 80]].map(([x, y]) => dot(x ?? 0, y ?? 0, 1.8, '#fff')).join('') + box(84, 40, 132, 112, '#f0b27a', 4) + box(78, 34, 144, 10, '#c25a35', 3) + row(3, (y) => row(4, (i) => box(97 + i * 29, 54 + y * 27, 18, 17, (i + y) % 3 ? '#ffe79a' : '#6b7bb8', 2))) + box(136, 128, 28, 24, '#0f7f86', 3) + pine(56, 152, 1.6, '#1f5c42') + pine(246, 152, 1.8, '#1f5c42') + box(0, 150, 300, 50, '#35664d'),
}

const objects: Record<string, string> = {
  kerris: 'croissant', bloom: 'teapot', basiles: 'slice', ramzis: 'burger', apollo: 'fullpie', 'alberta-cafe': 'takeout', 'boston-pizza': 'slice', subway: 'sandwich', aw: 'burger', mcdonalds: 'burger',
  kfc: 'chefhat', 'home-hardware': 'drafting', 'ufa-store': 'wheatset', 'peavey-mart': 'boot', 'giant-tiger': 'register', 'windsor-plywood': 'bench', 'the-brick': 'chairs', 'flower-barn': 'tulip', 'pristine-floral': 'butterfly', 'health-smart': 'jar', 'pet-valu': 'dog', 'pets-plus': 'parrot',
  sobeys: 'bag', independent: 'bag', butcher: 'sausages', 'am-clothing': 'boot', lous: 'gramophone', 'red-apple': 'bag',
  belvedere: 'squirrel', eastglen: 'mitten', lions: 'butterfly', southview: 'robin', whissell: 'kite', whissellville: 'duck', polymanth: 'slide', 'dog-park': 'dog', campground: 'tent',
  'spirit-centre': 'skate', 'aquatic-centre': 'goggles', curling: 'curlingstone', altador: 'stopwatch', 'skate-park': 'skateboard',
  'tractor-museum': 'tractor', 'pioneer-museum': 'wagon', 'barrhead-daily-bread': 'donut', 'barrhead-west-of-the-5th': 'cutlery', 'barrhead-hong-kong': 'takeout', 'barrhead-aw': 'burger', 'barrhead-kfc': 'chefhat', 'barrhead-tim-hortons': 'teapot',
  'barrhead-all-wheel-park': 'skateboard', 'barrhead-cecile-martin': 'kite', 'barrhead-lions': 'squirrel', 'barrhead-denthor': 'butterfly', 'barrhead-rosemary-empey': 'slide', 'barrhead-splash-park': 'duck', 'barrhead-triangle': 'bench', 'barrhead-rotary': 'tent', 'barrhead-yuill': 'robin', 'barrhead-thunder-lake': 'fish',
  'barrhead-agrena': 'skate', 'barrhead-aquatics': 'goggles', 'barrhead-curling': 'curlingstone', 'barrhead-bowling': 'trophy', 'barrhead-paddle-river': 'mitten', 'barrhead-golf-club': 'binoculars',
  'barrhead-museum': 'wagon', 'barrhead-library': 'openbook', 'barrhead-elevators': 'wheatset', 'barrhead-johns': 'boot', 'barrhead-coop': 'bag', 'barrhead-iga': 'register', 'barrhead-home-hardware': 'lifebuoy',
  theatre: 'masks', 'art-club': 'palette', library: 'openbook',
}

export function PlaceArt({ place }: { place: Place }) {
  const it = objects[place.id]
  const art = settings[place.category] + (it ? `<g transform="translate(99 29)"><g transform="scale(.85)">${object(it)}</g></g>` : '')
  return <svg viewBox="0 0 300 200" preserveAspectRatio="xMidYMid slice" role="img" aria-label={`Drawing for ${place.name}`} className="block size-full" dangerouslySetInnerHTML={{ __html: art }} />
}

/** A small round drawing for empty screens. */
export function Spot({ art, size = 88 }: { art: string; size?: number }) {
  return <svg viewBox="0 0 120 120" width={size} height={size} aria-hidden="true" className="block shrink-0 rounded-full" dangerouslySetInnerHTML={{ __html: drawn[art] ?? '' }} />
}
