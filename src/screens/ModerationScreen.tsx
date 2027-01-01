import { useCallback, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { dropFile, openPhoto, rpc } from '../api'
import { Screen } from '../components/AppShell'
import { Heading } from '../components/cards'
import { Button, Card, ErrorState, IconButton, LoadingRows, Modal } from '../components/ui'
import { placeById } from '../data/places'
import { town, townNamed } from '../data/towns'
import type { CategoryId, Person } from '../data/types'
import { back } from '../router'
import { timeAgo, useApp } from '../state'

export interface Suggestion { id: string; name: string; category: CategoryId; address: string; town: string; note: string; owner: boolean; at: string }
export interface Queue {
  reports: { id: string; kind: string; reason: string; at: string; about: Person | null; text: string | null }[]
  corrections: { id: string; place: string; text: string; at: string }[]
  suggestions: Suggestion[]
  photos: { id: string; place: string; path: string; credit: string; status: 'pending' | 'approved'; at: string }[]
}

function Shot({ path }: { path: string }) {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => { openPhoto(path, 'place-photos').then(setUrl, () => undefined) }, [path])
  return <span className="block aspect-[3/2] overflow-hidden rounded-control bg-canvas">{url && <img src={url} alt="Submitted" className="size-full object-cover" />}</span>
}
const Block = ({ title, n, children }: { title: string; n: number; children: ReactNode }) => <section><Heading>{title} ({n})</Heading>{n ? <Card className="divide-y divide-line">{children}</Card> : <p className="text-muted">Nothing waiting.</p>}</section>
const Pair = ({ children }: { children: ReactNode }) => <div className="mt-3 grid grid-cols-2 gap-3">{children}</div>

/** What needs a decision. onAdd and onEdit are the founder's; moderators can't change places. The server checks all of it. */
export function Decisions({ onAdd, onEdit }: { onAdd?: (s: Suggestion) => void; onEdit?: (place: string) => void }) {
  const { act, loadContent } = useApp()
  const [queue, setQueue] = useState<Queue | null>(null)
  const [failed, setFailed] = useState(false)
  const [removing, setRemoving] = useState<Queue['photos'][number] | null>(null)
  const load = useCallback(() => rpc<Queue>('mod_queue').then((q) => { setQueue(q); setFailed(false) }, () => setFailed(true)), [])
  useEffect(() => { void load() }, [load])
  const decide = (kind: 'report' | 'correction' | 'suggestion' | 'photo', item: string, accept: boolean, path?: string) => void act(async () => {
    await rpc('mod_resolve', { kind, item, accept })
    if (path && !accept) await dropFile('place-photos', path).catch(() => undefined)
  }, 'Done').then(() => Promise.all([load(), kind === 'photo' ? loadContent() : null]))
  if (failed) return <ErrorState title="The queue didn't load" body="Check your connection and try again." onRetry={() => void load()} />
  if (!queue) return <LoadingRows />
  const waiting = queue.photos.filter((p) => p.status === 'pending')
  const showing = queue.photos.filter((p) => p.status === 'approved')
  return (
    <>
      <Block title="Reports" n={queue.reports.length}>{queue.reports.map((r) => (
        <article key={r.id} className="p-4">
          <p className="font-bold">{(r.kind === 'list' ? 'collection' : r.kind.replace('_', '-'))} by {r.about?.name ?? 'someone who left'}{r.about?.username && ` (${r.about.username})`}</p>
          {r.text && <blockquote className="my-2 rounded-control bg-canvas p-3 break-words">{r.text}</blockquote>}
          <p className="break-words">{r.reason}</p><p className="text-small text-muted">Reported {timeAgo(r.at)}</p>
          <Pair><Button variant="secondary" onClick={() => decide('report', r.id, false)}>{r.kind === 'person' ? 'Close' : 'Keep it'}</Button>{r.kind !== 'person' && <Button variant="danger" onClick={() => decide('report', r.id, true)}>Hide it</Button>}</Pair>
        </article>
      ))}</Block>
      <Block title="Suggested places" n={queue.suggestions.length}>{queue.suggestions.map((s) => (
        <article key={s.id} className="p-4">
          <p className="font-bold">{s.name}{s.owner && <span className="ml-2 rounded bg-canvas px-1.5 text-small font-semibold text-action">Says they run it</span>}</p>
          <p>{s.address}, {townNamed(s.town)?.name}</p>{s.note && <p className="mt-1 break-words text-muted">{s.note}</p>}<p className="text-small text-muted">{s.category}, {timeAgo(s.at)}</p>
          <Pair><Button variant="secondary" onClick={() => decide('suggestion', s.id, false)}>Decline</Button>{onAdd ? (s.town === town.id ? <Button onClick={() => onAdd(s)}>Add it</Button> : <p className="self-center text-small text-muted">Switch to {townNamed(s.town)?.name} in Edit profile to add this.</p>) : <p className="self-center text-small text-muted">Only the founder can add places.</p>}</Pair>
        </article>
      ))}</Block>
      <Block title="Photos to check" n={waiting.length}>{waiting.map((p) => (
        <article key={p.id} className="p-4">
          <Shot path={p.path} /><p className="mt-2 font-bold">{placeById(p.place)?.name ?? p.place}</p><p className="text-small text-muted">By {p.credit}, {timeAgo(p.at)}. They say they may share it.</p>
          <Pair><Button variant="secondary" onClick={() => decide('photo', p.id, false, p.path)}>Decline</Button><Button onClick={() => decide('photo', p.id, true)}>Approve</Button></Pair>
        </article>
      ))}</Block>
      <Block title="Corrections" n={queue.corrections.length}>{queue.corrections.map((c) => (
        <article key={c.id} className="p-4">
          <p className="font-bold">{placeById(c.place)?.name ?? c.place}</p><p className="break-words">{c.text}</p><p className="text-small text-muted">{timeAgo(c.at)}</p>
          {onEdit && <button type="button" onClick={() => onEdit(c.place)} className="min-h-11 font-semibold text-action">Edit this place</button>}
          <Pair><Button variant="secondary" onClick={() => decide('correction', c.id, false)}>Decline</Button><Button onClick={() => decide('correction', c.id, true)}>Approve</Button></Pair>
        </article>
      ))}</Block>
      {showing.length > 0 && <Block title="Photos showing now" n={showing.length}>{showing.map((p) => <div key={p.id} className="flex items-center gap-3 p-3"><span className="w-20 shrink-0"><Shot path={p.path} /></span><p className="min-w-0 flex-1"><strong className="block">{placeById(p.place)?.name ?? p.place}</strong><span className="text-small text-muted">By {p.credit}</span></p><Button variant="secondary" className="min-h-11" onClick={() => setRemoving(p)}>Remove</Button></div>)}</Block>}
      {removing && <Modal title="Remove this photo?" body="It's deleted for good and stops showing straight away." confirmLabel="Remove" onClose={() => setRemoving(null)} onConfirm={() => { decide('photo', removing.id, false, removing.path); setRemoving(null) }} />}
    </>
  )
}

export function ModerationScreen() {
  return <Screen title="Moderation" action={<IconButton icon="back" label="Back" onClick={back} className="-ml-2" />}><Decisions /></Screen>
}
