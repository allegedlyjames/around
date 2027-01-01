import { useEffect, useState } from 'react'
import type { ChangeEvent, ReactNode, SyntheticEvent } from 'react'
import { openPhoto, rpc } from '../api'
import { categories, listed, placeById } from '../data/places'
import type { Audience, CheckIn, Collection, Person, Place } from '../data/types'
import { go } from '../router'
import { timeAgo, useApp } from '../state'
import { Icon } from './Icons'
import { CategoryTile } from './MapMarker'
import { Cover } from './Photo'
import { Spot } from './PlaceArt'
import { Avatar, AvatarStack, Button, FounderMark, IconButton, Sheet } from './ui'

export const categoryLabel = (id: string) => categories.find((c) => c.id === id)?.label ?? ''
export const audienceName: Record<Audience, string> = { private: 'Only me', friends: 'Approved friends', members: 'Everyone on around' }
export const audienceIcon = { private: 'lock', friends: 'friends', members: 'explore' } as const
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
          <span className="block text-small text-muted">{place.kind}, {place.address}</span>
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
  const list = collection.placeIds.flatMap(listed)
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

/** Stars out of five, or an honest "Not rated yet". */
export function Stars({ id }: { id: string }) {
  const rating = useApp().ratings[id]
  return <span className="inline-flex items-center gap-1"><Icon name="star" size={15} filled={!!rating} />{rating ? `${rating.stars.toFixed(1)} from ${rating.count} ${rating.count === 1 ? 'review' : 'reviews'}` : 'Not rated yet'}</span>
}

export type Reportable = 'list' | 'review' | 'tip' | 'comment' | 'check_in'
export function ReportSheet({ kind, target, onClose }: { kind: Reportable; target: string; onClose: () => void }) {
  const { act } = useApp()
  const [reason, setReason] = useState('')
  return (
    <Sheet title="Report this" onClose={onClose}>
      <label className="font-semibold">What's wrong with it?<textarea rows={4} maxLength={500} value={reason} onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setReason(e.target.value)} className="mt-1.5 block w-full resize-none rounded-control border border-muted bg-surface p-3 font-normal" /></label>
      <p className="text-small text-muted">Only moderators can read this. If someone is in danger, call 911.</p>
      <Button block onClick={() => void act(() => rpc('report_content', { kind, target, reason }), 'Report sent. Thank you.').then((ok) => ok && onClose())}>Send report</Button>
    </Sheet>
  )
}

/** A photo from a check-in, opened from private storage. */
function Moment({ path, alt }: { path: string; alt: string }) {
  const [url, setUrl] = useState<string | null>(null)
  const [gone, setGone] = useState(false)
  useEffect(() => {
    let here = true
    openPhoto(path).then((u) => { if (here) setUrl(u) }, () => { if (here) setGone(true) })
    return () => { here = false }
  }, [path])
  if (gone) return <p className="mt-3 rounded-control bg-canvas p-3 text-small text-muted">This photo couldn't be loaded.</p>
  return <span className="mt-3 block aspect-[16/10] overflow-hidden rounded-control bg-canvas">{url && <img src={url} alt={alt} className="size-full object-cover" />}</span>
}

/** A check-in as a social update. */
export function ActivityCard({ item, onRemove, atPlace = false }: { item: CheckIn; onRemove?: () => void; atPlace?: boolean }) {
  const { me, person, like, act } = useApp()
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [report, setReport] = useState<{ kind: Reportable; target: string } | null>(null)
  const who = person(item.personId)
  const place = placeById(item.placeId)
  if (!place || !who) return null
  const mine = item.personId === me?.id
  const name = mine ? 'You' : nameOf(who)
  const send = (e: SyntheticEvent) => {
    e.preventDefault()
    if (text.trim()) void act(() => rpc('add_comment', { check_in: item.id, body: text })).then((ok) => ok && setText(''))
  }
  const button = 'flex min-h-11 items-center gap-1.5 rounded-control px-2.5 text-small font-semibold'
  return (
    <article className="overflow-hidden rounded-card border border-line bg-surface">
      <div className="p-3.5">
        <div className="flex items-center gap-3">
          <button type="button" aria-label={mine ? 'Your profile' : `${name}'s profile`} onClick={() => go(mine ? 'profile' : `person-${who.id}`)} className="shrink-0 rounded-full"><Avatar person={who} size={48} ring={false} /></button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[1.0625rem] leading-snug font-bold">{name}<FounderMark of={who} /></p>
            <p className="flex items-center gap-1 text-small text-muted">{timeAgo(item.at)}{mine && ','}{mine && <><Icon name={audienceIcon[item.audience]} size={14} />{audienceName[item.audience].toLowerCase()}</>}</p>
          </div>
          {onRemove && <IconButton icon="close" label={`Remove check-in at ${place.name}`} onClick={onRemove} className="-mr-1.5 text-muted" />}
        </div>
        {!atPlace && <button type="button" onClick={() => go(`place-${place.id}`)} className="mt-2 flex min-h-11 w-full items-center gap-2.5 rounded-control bg-canvas px-2 py-1.5 text-left font-semibold"><CategoryTile category={place.category} size={30} /><span className="min-w-0 flex-1 leading-tight">{place.name}</span><Icon name="chevron" size={16} /></button>}
        {item.caption && <p className="mt-2.5 text-[1.0625rem] leading-normal break-words">{item.caption}</p>}
        {item.photo && <Moment path={item.photo} alt={`${mine ? 'Your' : `${name}'s`} photo from ${place.name}`} />}
      </div>
      {item.audience !== 'private' && (
        <div className="flex items-center gap-1 border-t border-line px-1.5">
          <button type="button" aria-pressed={item.liked} aria-label={`Like, ${item.likes}`} onClick={() => like(item)} className={`${button} ${item.liked ? 'text-like' : 'text-muted'}`}><Icon name="heart" size={20} filled={item.liked} />{item.likes || 'Like'}</button>
          <button type="button" aria-expanded={open} aria-label={`Comments, ${item.comments.length}`} onClick={() => setOpen(!open)} className={`${button} text-muted`}><Icon name="activity" size={20} />{item.comments.length || 'Comment'}</button>
          {!mine && <button type="button" onClick={() => setReport({ kind: 'check_in', target: item.id })} className={`${button} ml-auto text-muted`}><Icon name="flag" size={18} /><span className="sr-only">Report this check-in</span></button>}
        </div>
      )}
      {open && (
        <div className="border-t border-line p-3">
          <ul className="flex flex-col gap-2">
            {item.comments.map((c) => (
              <li key={c.id} className="flex items-start gap-2">
                <span className="mt-1"><Avatar person={c.by} size={32} ring={false} /></span>
                <p className="min-w-0 flex-1 rounded-control bg-canvas px-3 py-2 break-words"><strong>{c.mine ? 'You' : c.by.name ?? 'Someone'}<FounderMark of={c.by} size={15} /></strong> <span className="text-small text-muted">{timeAgo(c.at)}</span><br />{c.text}</p>
                {(c.mine || mine) && <IconButton icon="close" label="Delete comment" className="text-muted" onClick={() => void act(() => rpc('delete_comment', { comment: c.id }), 'Comment deleted')} />}
                {!c.mine && <IconButton icon="flag" label="Report comment" className="text-muted" onClick={() => setReport({ kind: 'comment', target: c.id })} />}
              </li>
            ))}
          </ul>
          <form onSubmit={send} className="mt-2 flex gap-2"><input aria-label="Write a comment" placeholder="Say something kind" maxLength={200} value={text} onChange={(e: ChangeEvent<HTMLInputElement>) => setText(e.target.value)} className="h-12 min-w-0 flex-1 rounded-control border border-muted bg-surface px-3 placeholder:text-muted" /><Button type="submit">Send</Button></form>
        </div>
      )}
      {report && <ReportSheet {...report} onClose={() => setReport(null)} />}
    </article>
  )
}

/** An empty screen: what goes here, and the one thing to do next. */
export function Blank({ art, title, body, action, onAction }: { art: ReactNode; title: string; body: string; action?: string; onAction?: () => void }) {
  return (
    <div className="flex flex-col items-center rounded-card border border-line bg-surface px-5 py-6 text-center">
      {art}
      <h3 className="mt-3 text-title font-bold text-balance">{title}</h3>
      <p className="mt-1 max-w-xs text-muted text-pretty">{body}</p>
      {action && <Button className="mt-4" onClick={onAction}>{action}</Button>}
    </div>
  )
}

/** The same idea on one line, for sections inside a page. */
export function BlankRow({ art, title, body, action, onAction }: { art: string; title: string; body: string; action?: string; onAction?: () => void }) {
  return (
    <div className="flex items-center gap-4 rounded-card border border-line bg-surface p-4">
      <Spot art={art} size={68} />
      <div className="min-w-0"><p className="font-bold">{title}</p><p className="text-small text-muted">{body}</p>{action && <button type="button" onClick={onAction} className="-mb-2 min-h-11 font-semibold text-action">{action}</button>}</div>
    </div>
  )
}
