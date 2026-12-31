import type { ReactNode } from 'react'
import { categories, placeById } from '../data/places'
import type { CheckIn, Collection, Person, Place } from '../data/types'
import { go } from '../router'
import { timeAgo, useApp } from '../state'
import { Icon } from './Icons'
import { MapMarker } from './MapMarker'
import { Cover } from './Photo'
import { Avatar, AvatarStack, Button, IconButton } from './ui'

export const categoryLabel = (id: string) => categories.find((c) => c.id === id)?.label ?? ''
export const nameOf = (p: Person) => p.name ?? 'Someone'

export function listNames(people: Person[]): string {
  const names = people.map(nameOf)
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

/** Shown wherever something needs an account. */
export function SignInCard({ title, body, art }: { title: string; body: string; art?: ReactNode }) {
  return (
    <section className="on-brand flex flex-col items-center gap-2 rounded-card bg-brand px-5 py-7 text-center text-on-brand">
      {art}
      <h2 className="text-display font-extrabold text-balance">{title}</h2>
      <p className="max-w-xs text-on-brand-muted">{body}</p>
      <div className="mt-4 grid w-full max-w-xs gap-3">
        <button type="button" onClick={() => go('sign-up')} className="min-h-12 rounded-control bg-surface font-bold text-action">Create an account</button>
        <button type="button" onClick={() => go('sign-in')} className="min-h-12 rounded-control border border-on-brand-muted font-semibold">Sign in</button>
      </div>
    </section>
  )
}

export function SaveButton({ place, onPhoto = false }: { place: Place; onPhoto?: boolean }) {
  const { me, saved, toggleSaved } = useApp()
  const on = saved.includes(place.id)
  return (
    <button type="button" aria-pressed={on} aria-label={`Save ${place.name}`} onClick={() => (me ? toggleSaved(place.id) : go('sign-up'))} className={`grid size-11 shrink-0 place-items-center rounded-control ${onPhoto ? 'bg-surface/92 text-action' : on ? 'text-action' : 'text-muted'}`}>
      <Icon name="save" size={22} filled={on} />
    </button>
  )
}

/** Compact row: search results, lists, check-in. */
export function PlaceRow({ place, onOpen, save = true, note }: { place: Place; onOpen: (id: string) => void; save?: boolean; note?: string }) {
  const { peopleAt } = useApp()
  const people = peopleAt(place.id)
  return (
    <div className="flex items-center gap-1 pr-2">
      <button type="button" onClick={() => onOpen(place.id)} className="flex min-w-0 flex-1 items-center gap-3 py-2.5 pl-3 text-left active:bg-canvas">
        <span className="size-18 shrink-0 overflow-hidden rounded-control"><Cover place={place} size="thumb" /></span>
        <span className="min-w-0 flex-1">
          <span className="block font-bold">{place.name}</span>
          <span className="block text-small text-muted">{place.kind}</span>
          <span className="block text-small text-muted">{note ?? place.address}</span>
          {people.length > 0 && <span className="mt-1 flex items-center gap-2 text-small"><AvatarStack people={people} size={24} />{listNames(people)}<span className="sr-only">checked in recently</span></span>}
        </span>
      </button>
      {save && <SaveButton place={place} />}
    </div>
  )
}

/** Tall picture card for carousels. */
export function PlaceCard({ place }: { place: Place }) {
  const { peopleAt } = useApp()
  const people = peopleAt(place.id)
  return (
    <article className="relative h-68 w-52 overflow-hidden rounded-card bg-brand text-on-photo">
      <button type="button" onClick={() => go(`place-${place.id}`)} className="absolute inset-0 text-left">
        <Cover place={place} size="card" />
        <span className="scrim absolute inset-0" />
        <span className="absolute inset-x-3.5 bottom-3">
          {people.length > 0 && <span className="mb-1.5 flex"><AvatarStack people={people} size={34} /></span>}
          <span className="block text-title font-bold">{place.name}</span>
          <span className="block text-small">{people.length ? `${listNames(people)}, recently` : place.kind}</span>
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
        <span className="block aspect-[5/2] overflow-hidden"><Cover place={place} size="card" /></span>
        <span className="relative block p-4 pt-3">
          {place.photo && <span className="absolute -top-9 left-3 scale-110"><MapMarker category={place.category} /></span>}
          <span className={`block text-small text-muted ${place.photo ? 'pl-14' : ''}`}>{place.kind}, {place.address}</span>
          <span className="mt-2 block text-title font-bold">{place.name}</span>
          <span className="mt-0.5 block text-muted">{place.about}</span>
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
  const cover = list.find((p) => p.photo) ?? list[0]
  return (
    <button type="button" onClick={() => go(`collection-${collection.id}`)} className="block w-64 overflow-hidden rounded-card border border-line bg-surface text-left">
      <span className="grid h-36 grid-cols-3 grid-rows-2 gap-0.5">
        {[...(cover ? [cover] : []), ...list.filter((p) => p !== cover)].slice(0, 3).map((p, i) => <span key={p.id} className={`overflow-hidden ${i ? '' : 'col-span-2 row-span-2'}`}><Cover place={p} size="thumb" /></span>)}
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
  const { me, person } = useApp()
  const who = person(item.personId)
  const place = placeById(item.placeId)
  if (!place || !who) return null
  const mine = item.personId === me?.id
  return (
    <article className="overflow-hidden rounded-card border border-line bg-surface">
      <div className="flex items-start gap-3 p-3.5">
        <button type="button" aria-label={mine ? 'Your profile' : `${nameOf(who)}'s profile`} onClick={() => go(mine ? 'profile' : `friend-${who.id}`)} className="rounded-full"><Avatar person={who} size={46} ring={false} /></button>
        <div className="min-w-0 flex-1">
          <p className="leading-snug">
            <span className="font-bold">{mine ? 'You' : nameOf(who)}</span> checked in{!atPlace && ' at '}
            {!atPlace && <button type="button" onClick={() => go(`place-${place.id}`)} className="text-left font-bold text-action">{place.name}</button>}
          </p>
          <p className="mt-0.5 flex items-center gap-1 text-small text-muted">{item.audience === 'private' && <><Icon name="lock" size={14} />Only you, </>}{timeAgo(item.at)}</p>
          {item.caption && <p className="mt-2 text-[1.0625rem] break-words">{item.caption}</p>}
        </div>
        {onRemove ? <IconButton icon="close" label={`Remove check-in at ${place.name}`} onClick={onRemove} className="-mt-1.5 -mr-1.5 text-muted" /> : <span className="scale-90"><MapMarker category={place.category} /></span>}
      </div>
    </article>
  )
}

export function Blank({ art, title, body, action, onAction }: { art: ReactNode; title: string; body: string; action?: string; onAction?: () => void }) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-card border border-line bg-surface px-6 py-8 text-center">
      {art}
      <h2 className="mt-3 text-title font-bold">{title}</h2>
      <p className="max-w-xs text-muted">{body}</p>
      {action && <Button className="mt-4" onClick={onAction}>{action}</Button>}
    </div>
  )
}
