import type { ReactNode } from 'react'
import { categories } from '../data/sample'
import type { CheckIn, Collection, Person, Place, Review, Tip } from '../data/types'
import { go } from '../router'
import { placeById, ratingOf, timeAgo, useApp } from '../state'
import { Icon } from './Icons'
import { MapMarker } from './MapMarker'
import { Photo } from './Photo'
import { Avatar, AvatarStack, IconButton } from './ui'

export const categoryLabel = (id: string) => categories.find((c) => c.id === id)?.label ?? ''

export function listNames(people: Person[]): string {
  const names = people.map((p) => p.name)
  if (names.length < 3) return names.join(' and ')
  return `${names.slice(0, 2).join(', ')} and ${names.length - 2} more`
}

export function Heading({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="text-title font-bold">{children}</h2>
      {action}
    </div>
  )
}

export function Stars({ value, size = 16 }: { value: number; size?: number }) {
  const row = [0, 1, 2, 3, 4].map((i) => <Icon key={i} name="star" size={size} filled />)
  return (
    <span role="img" aria-label={`${value.toFixed(1)} out of 5 stars`} className="relative inline-flex text-line">
      <span className="flex">{row}</span>
      <span className="absolute inset-y-0 left-0 flex overflow-hidden text-star" style={{ width: `${value * 20}%` }}>{row}</span>
    </span>
  )
}

export function RatingLine({ placeId, onPhoto = false }: { placeId: string; onPhoto?: boolean }) {
  const rating = ratingOf(placeId)
  if (!rating) return <span className={`text-small ${onPhoto ? '' : 'text-muted'}`}>No reviews yet</span>
  return (
    <span className="inline-flex items-center gap-1 text-small font-bold">
      <span className="text-star"><Icon name="star" size={15} filled /></span>
      {rating.stars.toFixed(1)}
      <span className={`font-normal ${onPhoto ? 'opacity-85' : 'text-muted'}`}>({rating.count})</span>
    </span>
  )
}

export function SaveButton({ place, onPhoto = false }: { place: Place; onPhoto?: boolean }) {
  const { saved, toggleSaved, say } = useApp()
  const on = saved.includes(place.id)
  return (
    <button type="button" aria-pressed={on} aria-label={`Save ${place.name}`} onClick={() => { toggleSaved(place.id); say(on ? `Removed ${place.name} from saved places` : `Saved ${place.name}`) }} className={`grid size-11 shrink-0 place-items-center rounded-control ${onPhoto ? 'bg-surface/92 text-action' : on ? 'text-action' : 'text-muted'}`}>
      <Icon name="save" size={22} filled={on} />
    </button>
  )
}

/** Compact row: search results, lists, check-in. */
export function PlaceRow({ place, onOpen, save = true }: { place: Place; onOpen: (id: string) => void; save?: boolean }) {
  const { peopleAt } = useApp()
  const people = peopleAt(place.id)
  return (
    <div className="flex items-center gap-1 pr-2">
      <button type="button" onClick={() => onOpen(place.id)} className="flex min-w-0 flex-1 items-center gap-3 py-2.5 pl-3 text-left active:bg-canvas">
        <span className="size-18 shrink-0 overflow-hidden rounded-control"><Photo id={place.photos[0]} size="thumb" category={place.category} decorative /></span>
        <span className="min-w-0 flex-1">
          <span className="block font-bold">{place.name}</span>
          <span className="block text-small text-muted">{place.kind}, {place.neighbourhood}</span>
          <span className="mt-1 flex items-center gap-2">
            <RatingLine placeId={place.id} />
            {people.length > 0 && <><AvatarStack people={people} size={24} /><span className="sr-only">{listNames(people)} checked in recently</span></>}
          </span>
        </span>
      </button>
      {save && <SaveButton place={place} />}
    </div>
  )
}

/** Tall photo card for carousels. */
export function PlaceCard({ place }: { place: Place }) {
  const { peopleAt } = useApp()
  const people = peopleAt(place.id)
  return (
    <article className="relative h-68 w-52 overflow-hidden rounded-card bg-brand text-on-photo">
      <button type="button" onClick={() => go(`place-${place.id}`)} className="absolute inset-0 text-left">
        <Photo id={place.photos[0]} size="card" category={place.category} decorative />
        <span className="scrim absolute inset-0" />
        <span className="absolute inset-x-3.5 bottom-3">
          {people.length > 0 && <span className="mb-1.5 flex"><AvatarStack people={people} size={34} /></span>}
          <span className="block text-title font-bold">{place.name}</span>
          <span className="block text-small">{people.length ? `${listNames(people)}, recently` : `${place.kind}, ${place.neighbourhood}`}</span>
        </span>
      </button>
      <span className="absolute top-2 right-2"><SaveButton place={place} onPhoto /></span>
    </article>
  )
}

/** Wide card with the story underneath. */
export function FeatureCard({ place }: { place: Place }) {
  return (
    <article className="relative overflow-hidden rounded-card border border-line bg-surface">
      <button type="button" onClick={() => go(`place-${place.id}`)} className="block w-full text-left">
        <span className="block aspect-[5/2] overflow-hidden"><Photo id={place.photos[1] ?? place.photos[0]} size="wide" category={place.category} decorative /></span>
        <span className="relative block p-4 pt-3">
          <span className="absolute -top-9 left-3 scale-110"><MapMarker category={place.category} /></span>
          <span className="flex items-baseline justify-between gap-3 pl-14"><span className="text-small text-muted">{place.kind}, {place.neighbourhood}</span><RatingLine placeId={place.id} /></span>
          <span className="mt-2 block text-title font-bold">{place.name}</span>
          <span className="mt-0.5 block text-muted">{place.blurb}</span>
        </span>
      </button>
      <span className="absolute top-2 right-2"><SaveButton place={place} onPhoto /></span>
    </article>
  )
}

export function CollectionCard({ collection }: { collection: Collection }) {
  const { checkIns } = useApp()
  const list = collection.placeIds.flatMap((id) => placeById(id) ?? [])
  const done = list.filter((p) => checkIns.some((c) => c.placeId === p.id)).length
  return (
    <button type="button" onClick={() => go(`collection-${collection.id}`)} className="block w-64 overflow-hidden rounded-card border border-line bg-surface text-left">
      <span className="grid h-36 grid-cols-3 grid-rows-2 gap-0.5">
        {list.slice(0, 3).map((p, i) => <span key={p.id} className={`overflow-hidden ${i ? '' : 'col-span-2 row-span-2'}`}><Photo id={p.photos[0]} size={i ? 'thumb' : 'card'} category={p.category} decorative /></span>)}
      </span>
      <span className="block p-3.5">
        <span className="block text-title font-bold">{collection.title}</span>
        <span className="mt-0.5 block text-small text-muted">{done ? `${done} of ${list.length} visited` : `${list.length} places`}</span>
      </span>
    </button>
  )
}

/** A check-in as a social update. */
export function ActivityCard({ item, onRemove, atPlace = false }: { item: CheckIn; onRemove?: () => void; atPlace?: boolean }) {
  const { person, liked, toggleLike } = useApp()
  const who = person(item.personId)
  const mine = item.personId === 'you'
  const place = placeById(item.placeId)
  if (!place) return null
  const like = liked.includes(item.id)
  const likes = (item.likedBy ?? []).filter((id) => id !== 'you').map(person)
  const likeText = like ? (likes.length ? `You and ${listNames(likes)}` : 'You like this') : listNames(likes)
  return (
    <article className="overflow-hidden rounded-card border border-line bg-surface">
      <div className="flex items-start gap-3 p-3.5">
        <button type="button" aria-label={mine ? 'Your profile' : `${who.name}'s profile`} onClick={() => go(mine ? 'profile' : `friend-${who.id}`)} className="rounded-full"><Avatar person={who} size={46} ring={false} /></button>
        <div className="min-w-0 flex-1">
          <p className="leading-snug">
            <span className="font-bold">{mine ? 'You' : who.name}</span> checked in{!atPlace && ' at '}
            {!atPlace && <button type="button" onClick={() => go(`place-${place.id}`)} className="text-left font-bold text-action">{place.name}</button>}
          </p>
          <p className="mt-0.5 flex items-center gap-1 text-small text-muted">{item.audience === 'private' && <><Icon name="lock" size={14} />Only you, </>}{timeAgo(item.at)}</p>
        </div>
        {onRemove && <IconButton icon="close" label={`Remove check-in at ${place.name}`} onClick={onRemove} className="-mt-1.5 -mr-1.5 text-muted" />}
      </div>
      {item.caption && <p className="px-3.5 pb-3 text-[1.0625rem] break-words">{item.caption}</p>}
      {(item.photoId || item.photo) && (
        <div className="aspect-[3/2] overflow-hidden">
          {item.photo ? <img src={item.photo} alt="Photo added to this check-in" className="size-full object-cover" /> : item.photoId && <Photo id={item.photoId} size="wide" category={place.category} />}
        </div>
      )}
      {!mine && (
        <div className="flex items-center gap-1 px-2 py-1">
          <button type="button" aria-pressed={like} aria-label={`Like ${who.name}'s check-in at ${place.name}`} onClick={() => toggleLike(item.id)} className={`grid size-11 place-items-center rounded-control ${like ? 'text-like' : 'text-muted'}`}><Icon name="heart" size={23} filled={like} /></button>
          <span className="text-small text-muted">{likeText || 'Be the first to like this'}</span>
        </div>
      )}
      {item.comments?.map((c) => {
        const by = person(c.personId)
        return <p key={c.text} className="flex items-center gap-2 border-t border-line px-3.5 py-2.5 text-small"><Avatar person={by} size={28} ring={false} /><span><strong>{by.name}</strong> {c.text}</span></p>
      })}
    </article>
  )
}

export function ReviewCard({ review }: { review: Review }) {
  const { person } = useApp()
  const who = person(review.personId)
  return (
    <article className="rounded-card border border-line bg-surface p-4">
      <div className="flex items-center gap-3">
        <Avatar person={who} size={40} ring={false} />
        <div className="flex-1"><p className="font-bold">{who.name}</p><p className="text-small text-muted">{timeAgo(review.at)}</p></div>
        <Stars value={review.stars} />
      </div>
      <p className="mt-3">{review.text}</p>
    </article>
  )
}

export function TipCard({ tip }: { tip: Tip }) {
  const { person } = useApp()
  const who = person(tip.personId)
  return (
    <article className="flex gap-3 rounded-card bg-brand p-4 text-on-brand">
      <span className="text-highlight"><Icon name="bulb" size={24} /></span>
      <div><p className="font-semibold">{tip.text}</p><p className="mt-1.5 flex items-center gap-2 text-small text-on-brand-muted"><Avatar person={who} size={24} ring={false} />{who.name}</p></div>
    </article>
  )
}
