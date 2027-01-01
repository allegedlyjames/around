import { useEffect, useState } from 'react'
import type { ChangeEvent, ReactNode } from 'react'
import { AppError, rpc } from '../api'
import { Screen } from '../components/AppShell'
import { Blank, Heading, nameOf } from '../components/cards'
import { Icon } from '../components/Icons'
import { Spot } from '../components/PlaceArt'
import { Avatar, Button, Card, ErrorState, FounderMark, IconButton, LoadingRows } from '../components/ui'
import { homeTown, townNamed } from '../data/towns'
import type { Person } from '../data/types'
import { back, go } from '../router'
import { useApp } from '../state'

export type Status = 'self' | 'friend' | 'incoming' | 'sent' | 'none'
export interface Found extends Person { town: string | null; mutual: number; status: Status }
interface Home { mutual: Found[]; town: Found[]; new: Found[] }

export const mutualText = (n: number) => `${n} ${n === 1 ? 'friend' : 'friends'} in common`

/** Add, cancel or accept, whichever fits. Sends the same neutral request as typing a username. */
export function FriendButton({ person, status, onChange, block = false }: { person: Person; status: Status; onChange: (next: Status) => void; block?: boolean }) {
  const { act } = useApp()
  const [busy, setBusy] = useState(false)
  const run = (work: () => Promise<unknown>, done: string, next: Status) => { setBusy(true); void act(work, done).then((ok) => { setBusy(false); if (ok) onChange(next) }) }
  const name = nameOf(person)
  const size = block ? 'w-full' : 'min-h-11 shrink-0 px-3.5'
  if (status === 'self' || (status === 'friend' && !block)) return <span className="shrink-0 pr-2 text-small font-semibold text-muted">{status === 'self' ? 'You' : 'Friends'}</span>
  if (status === 'friend') return null
  if (status === 'sent') return <Button variant="secondary" className={size} disabled={busy} {...(block ? {} : { 'aria-label': `Cancel request to ${name}` })} onClick={() => run(() => rpc('cancel_friend_request', { to_username: person.username }), 'Request cancelled', 'none')}>{block ? 'Request sent. Cancel it' : 'Cancel'}</Button>
  if (status === 'incoming') return <Button className={size} disabled={busy} {...(block ? {} : { 'aria-label': `Accept ${name}` })} onClick={() => run(() => rpc('answer_friend_request', { sender: person.id, accept: true }), `You and ${name} are friends`, 'friend')}>Accept</Button>
  return <Button className={size} disabled={busy} {...(block ? {} : { 'aria-label': `Add ${name}` })} onClick={() => run(() => rpc('send_friend_request', { to_username: person.username }), `Request sent to ${name}`, 'sent')}>{block ? 'Add friend' : 'Add'}</Button>
}

function PersonRow({ person, onChange }: { person: Found; onChange: (next: Status) => void }) {
  const line = [person.username, townNamed(person.town)?.name].filter(Boolean).join(', ')
  return (
    <div className="flex items-center gap-2 pr-3">
      <button type="button" onClick={() => go(person.status === 'self' ? 'profile' : `person-${person.id}`)} className="flex min-h-18 min-w-0 flex-1 items-center gap-3 py-2.5 pl-3.5 text-left active:bg-canvas">
        <Avatar person={person} size={52} ring={false} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[1.0625rem] font-bold">{nameOf(person)}<FounderMark of={person} /></span>
          <span className="block truncate text-small text-muted">{line}</span>
          {person.mutual > 0 ? <span className="block text-small font-semibold text-action">{mutualText(person.mutual)}</span> : person.bio && <span className="block truncate text-small">{person.bio}</span>}
        </span>
      </button>
      <FriendButton person={person} status={person.status} onChange={onChange} />
    </div>
  )
}

export function PeopleScreen() {
  const { me, act } = useApp()
  const [query, setQuery] = useState('')
  const [found, setFound] = useState<Found[] | null>(null)
  const [home, setHome] = useState<Home | null>(null)
  const [problem, setProblem] = useState('')
  const q = query.trim().replace(/^@/, '')
  const failed = (e: unknown) => setProblem(e instanceof AppError && e.message !== 'signed-out' ? e.message : "People didn't load. Check your connection and try again.")
  const loadHome = () => { setProblem(''); rpc<Home>('people_home').then(setHome, failed) }
  useEffect(loadHome, []) // eslint-disable-line
  useEffect(() => {
    setProblem('')
    if (q.length < 2) return setFound(null)
    let here = true
    /* A short wait, so a word is one search and not six. */
    const t = window.setTimeout(() => { rpc<Found[]>('find_people', { q }).then((list) => { if (here) setFound(list) }, (e) => { if (here) failed(e) }) }, 350)
    return () => { here = false; window.clearTimeout(t) }
  }, [q])
  if (!me) return null
  const change = (id: string) => (status: Status) => {
    const fix = (list: Found[]) => list.map((p) => (p.id === id ? { ...p, status } : p))
    setFound((f) => f && fix(f))
    setHome((h) => h && { mutual: fix(h.mutual), town: fix(h.town), new: fix(h.new) })
  }
  /* Nobody shows twice. */
  const seen = new Set<string>()
  const once = (list: Found[]) => list.filter((p) => !seen.has(p.id) && seen.add(p.id))
  const groups: [string, Found[]][] = home ? [['Friends of your friends', once(home.mutual)], [`In ${homeTown.name}`, once(home.town)], ['New on around', once(home.new)]] : []
  const some = groups.some(([, list]) => list.length)
  const list = (people: Found[]): ReactNode => <Card className="divide-y divide-line overflow-hidden">{people.map((p) => <PersonRow key={p.id} person={p} onChange={change(p.id)} />)}</Card>
  return (
    <Screen title="Find people" action={<IconButton icon="back" label="Back" onClick={back} className="-ml-2" />}>
      <div>
        <div className="flex items-center gap-2 rounded-control border border-muted bg-surface pl-3"><Icon name="search" size={20} /><input type="search" aria-label="Name or username" placeholder="Name or username" autoCapitalize="none" autoComplete="off" spellCheck={false} maxLength={40} value={query} onChange={(e: ChangeEvent<HTMLInputElement>) => setQuery(e.target.value)} className="h-12 min-w-0 flex-1 rounded-control bg-transparent pr-3 placeholder:text-muted" /></div>
        <p className="mt-2 text-small text-muted">Only members who chose to be found show up here.</p>
      </div>
      {problem ? <ErrorState title="Not just now" body={problem} onRetry={() => { if (q.length < 2) loadHome(); else { setProblem(''); rpc<Found[]>('find_people', { q }).then(setFound, failed) } }} />
        : q.length >= 2 ? (
          found === null ? <Card><LoadingRows /></Card>
            : found.length ? <section aria-label="Results" aria-live="polite">{list(found)}</section>
              : <Blank art={<Spot art="magnifier" />} title={`Nobody found for ${q}`} body="They may not be on around, or may have chosen not to be found. If you know their exact username, you can still ask." action={`Send a request to ${q.toLowerCase()}`} onAction={() => void act(() => rpc('send_friend_request', { to_username: q }), `If ${q.toLowerCase()} is on around, they'll see your request`)} />
        ) : home === null ? <Card><LoadingRows /></Card>
          : some ? groups.filter(([, people]) => people.length).map(([title, people]) => <section key={title}><Heading>{title}</Heading>{list(people)}</section>)
            : <Blank art={<Spot art="chairs" />} title="No one to suggest yet" body="around only suggests real members who chose to be found. Search for someone you know, or share your username with them." />}
      {!me.discoverable && (
        <section className="rounded-card border border-line bg-surface p-4">
          <p className="font-bold">You're hidden from search</p>
          <p className="mt-0.5 text-small text-muted">Turn this on and members can find your name, picture and bio, and see how many friends you have in common.</p>
          <Button className="mt-3" block variant="secondary" onClick={() => void act(() => rpc('save_visibility', { find_me: true, parts: {} }), 'People can find you now')}>Let people find me</Button>
        </section>
      )}
    </Screen>
  )
}
