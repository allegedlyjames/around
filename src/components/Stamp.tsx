import type { CategoryId, Place } from '../data/types'
import { Icon } from './Icons'

/* Passport stamps: each category has its own frame, inked in its own colour. */
const frames: Record<CategoryId, string> = {
  food: 'M70 4a56 56 0 1 1 0 112 56 56 0 1 1 0-112z',
  outdoors: 'M8 114V60a62 56 0 0 1 124 0v54z',
  shopping: 'M8 16h124v88H8z',
  recreation: 'M34 6h72l28 54-28 54H34L6 60z',
  stay: 'M20 8h100a12 12 0 0 1 12 12v80a12 12 0 0 1-12 12H20a12 12 0 0 1-12-12V20A12 12 0 0 1 20 8z',
  culture: 'M70 4l62 26v82H8V30z',
}

export function Stamp({ place, date, tilt }: { place: Place; date: string; tilt: number }) {
  const words = place.name.split(' ')
  const half = Math.ceil(words.length / 2)
  const day = new Date(date).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
  const fit = (s: string) => (s.length > 13 ? { textLength: 96, lengthAdjust: 'spacingAndGlyphs' } : {})
  return (
    <span className="relative block w-full max-w-38" style={{ color: `var(--role-cat-${place.category})`, transform: `rotate(${tilt}deg)` }}>
      <svg viewBox="0 0 140 120" className="block w-full" role="img" aria-label={`${place.name}, ${day}`}>
        <g fill="none" stroke="currentColor" strokeLinejoin="round"><path d={frames[place.category]} strokeWidth="4" /><path d={frames[place.category]} strokeWidth="1.5" strokeDasharray="4 3" transform="translate(7 6) scale(.9)" /></g>
        <g fill="currentColor" textAnchor="middle" fontWeight="800">
          <text x="70" y="67" fontSize="13" {...fit(words.slice(0, half).join(' '))}>{words.slice(0, half).join(' ')}</text><text x="70" y="81" fontSize="13" {...fit(words.slice(half).join(' '))}>{words.slice(half).join(' ')}</text>
          <text x="70" y="96" fontSize="10" fontWeight="600">{day}</text>
        </g>
      </svg>
      <span className="absolute inset-x-0 top-[18%] grid place-items-center"><Icon name={place.category} size={24} /></span>
    </span>
  )
}
