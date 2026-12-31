import type { CategoryId } from '../data/types'
import { Icon } from './Icons'

/* One silhouette and one colour per category, so places read at a glance and never look like people. */
const bodies: Record<CategoryId, string> = {
  food: 'M24 3a20 20 0 0 1 8 38.3L24 51l-8-9.7A20 20 0 0 1 24 3z',
  outdoors: 'M24 2c5 5 9 9 14 13 5 5 6 10 6 14 0 8-5 13-13 13l-7 9-7-9C9 42 4 37 4 29c0-4 1-9 6-14 5-4 9-8 14-13z',
  shopping: 'M10 4h28a6 6 0 0 1 6 6v26a6 6 0 0 1-6 6h-7l-7 9-7-9h-7a6 6 0 0 1-6-6V10a6 6 0 0 1 6-6z',
  recreation: 'M14 4h20l10 11v16L34 42h-3l-7 9-7-9h-3L4 31V15z',
  stay: 'M8 4h32a6 6 0 0 1 6 6v20c0 8-6 12-14 12h-1l-7 9-7-9h-1C8 42 2 38 2 30V10a6 6 0 0 1 6-6z',
  culture: 'M24 2 45 14v22a6 6 0 0 1-6 6h-8l-7 9-7-9H9a6 6 0 0 1-6-6V14z',
}

export const categoryColour = (c: CategoryId) => `var(--role-cat-${c})`

export function MapMarker({ category, selected = false }: { category: CategoryId; selected?: boolean }) {
  return (
    <span className="relative block h-13 w-12">
      <svg viewBox="0 0 48 54" className="absolute inset-0 size-full overflow-visible" aria-hidden="true">
        <ellipse cx="24" cy="52" rx={selected ? 11 : 8} ry="3" fill="var(--around-navy)" opacity=".28" />
        <path d={bodies[category]} fill={selected ? 'var(--role-brand)' : categoryColour(category)} stroke="var(--role-surface)" strokeWidth="3" strokeLinejoin="round" />
      </svg>
      <span className={`absolute inset-x-0 grid place-items-center text-on-brand ${category === 'outdoors' || category === 'culture' ? 'top-[15px]' : 'top-[12px]'}`}><Icon name={category} size={22} /></span>
    </span>
  )
}

export function CategoryTile({ category, size = 44 }: { category: CategoryId; size?: number }) {
  return (
    <span className="grid shrink-0 place-items-center rounded-control text-on-brand" style={{ width: size, height: size, background: categoryColour(category) }}>
      <Icon name={category} size={size * 0.55} />
    </span>
  )
}
