import type { Person, Place } from '../data/types'
import { Icon } from './Icons'
import { Avatar } from './ui'

/*
  The signature of around: a place is a ring, and the people there sit on it.
  Used on the map, in lists, on place sheets and at check-in.
*/
export function PlaceRing({ place, people = [], size = 48 }: { place: Place; people?: Person[]; size?: number }) {
  const dot = Math.round(Math.max(22, size * 0.4))
  const radius = size / 2 - 1
  const busy = people.length > 0
  return (
    <span className="relative block shrink-0" style={{ width: size, height: size }} aria-hidden="true">
      <span className={`grid size-full place-items-center rounded-full bg-surface ${busy ? 'text-brand' : 'text-muted'}`} style={{ border: `${Math.max(2, Math.round(size / 15))}px solid var(${busy ? '--role-accent' : '--role-map-rail'})` }}>
        <Icon name={place.category} size={Math.round(size * 0.44)} />
      </span>
      {people.slice(0, 4).map((p, i) => {
        const a = ((-45 + i * 62) * Math.PI) / 180
        return (
          <span key={p.id} className="absolute" style={{ left: size / 2 + radius * Math.cos(a) - dot / 2, top: size / 2 + radius * Math.sin(a) - dot / 2 }}>
            <Avatar name={p.name} tone={p.tone} size={dot} />
          </span>
        )
      })}
    </span>
  )
}
