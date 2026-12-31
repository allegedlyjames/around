import { categories } from '../data/sample'
import type { CheckIn, Place } from '../data/types'
import { personById, placeById, timeAgo, useApp } from '../state'
import { Icon } from './Icons'
import { PlaceRing } from './PlaceRing'
import { Avatar, IconButton } from './ui'

export const categoryLabel = (id: string) => categories.find((c) => c.id === id)?.label ?? ''

export function PlaceRow({ place, onOpen }: { place: Place; onOpen: (id: string) => void }) {
  const { peopleAt } = useApp()
  const people = peopleAt(place.id)
  const names = people.map((p) => p.name).join(' and ')
  return (
    <button type="button" onClick={() => onOpen(place.id)} className="flex w-full items-center gap-4 px-4 py-3 text-left active:bg-canvas">
      <PlaceRing place={place} people={people} size={48} />
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{place.name}</span>
        <span className="block text-small text-muted">{names ? `${names} checked in recently` : categoryLabel(place.category)}</span>
      </span>
      <span className="text-muted"><Icon name="chevron" size={18} /></span>
    </button>
  )
}

export function FeedRow({ item, onRemove, atPlace = false }: { item: CheckIn; onRemove?: () => void; atPlace?: boolean }) {
  const { openPlace } = useApp()
  const person = personById(item.personId)
  const place = placeById(item.placeId)
  if (!place) return null
  return (
    <div className="flex gap-3 px-4 py-4">
      <Avatar name={person.name} tone={person.tone} />
      <div className="min-w-0 flex-1">
        <p>
          <span className="font-bold">{person.name}</span> checked in{!atPlace && ' at '}
          {!atPlace && <button type="button" onClick={() => openPlace(place.id)} className="py-1 text-left font-semibold text-action underline-offset-2 hover:underline">{place.name}</button>}
        </p>
        {item.caption && <p className="mt-1 break-words">{item.caption}</p>}
        <p className="mt-1 flex items-center gap-1 text-small text-muted">
          {item.audience === 'private' && <><Icon name="lock" size={14} />Only you, </>}
          {timeAgo(item.at)}
        </p>
      </div>
      {onRemove && <IconButton icon="close" label={`Remove check-in at ${place.name}`} onClick={onRemove} className="text-muted" />}
    </div>
  )
}
