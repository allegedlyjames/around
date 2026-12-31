import { useCallback, useEffect, useState } from 'react'
import { rpc } from '../api'
import { Screen } from '../components/AppShell'
import { Heading } from '../components/cards'
import { Button, Card, ErrorState, IconButton, LoadingRows } from '../components/ui'
import { placeById } from '../data/places'
import type { Person } from '../data/types'
import { back } from '../router'
import { timeAgo, useApp } from '../state'

interface Queue { reports: { id: string; kind: string; reason: string; at: string; about: Person | null; text: string | null }[]; corrections: { id: string; place: string; text: string; at: string }[] }

/** For moderators only. The server checks that, not this screen. */
export function ModerationScreen() {
  const { act } = useApp()
  const [queue, setQueue] = useState<Queue | null>(null)
  const [failed, setFailed] = useState(false)
  const load = useCallback(() => rpc<Queue>('mod_queue').then((q) => { setQueue(q); setFailed(false) }, () => setFailed(true)), [])
  useEffect(() => { void load() }, [load])
  const decide = (kind: 'report' | 'correction', item: string, accept: boolean) => void act(() => rpc('mod_resolve', { kind, item, accept }), 'Done').then(load)
  return (
    <Screen title="Moderation" action={<IconButton icon="back" label="Back" onClick={back} className="-ml-2" />}>
      {failed ? <ErrorState title="The queue didn't load" body="Check your connection and try again." onRetry={() => void load()} /> : !queue ? <LoadingRows /> : (
        <>
          <section>
            <Heading>Reports ({queue.reports.length})</Heading>
            {queue.reports.length ? <Card className="divide-y divide-line">{queue.reports.map((r) => (
              <article key={r.id} className="p-4">
                <p className="font-bold">{r.kind.replace('_', '-')} by {r.about?.name ?? 'someone who left'}{r.about?.username && ` (${r.about.username})`}</p>
                {r.text && <blockquote className="my-2 rounded-control bg-canvas p-3 break-words">{r.text}</blockquote>}
                <p className="break-words">{r.reason}</p><p className="text-small text-muted">Reported {timeAgo(r.at)}</p>
                <div className="mt-3 grid grid-cols-2 gap-3"><Button variant="secondary" onClick={() => decide('report', r.id, false)}>{r.kind === 'person' ? 'Close' : 'Keep it'}</Button>{r.kind !== 'person' && <Button variant="danger" onClick={() => decide('report', r.id, true)}>Hide it</Button>}</div>
              </article>
            ))}</Card> : <p className="text-muted">Nothing waiting.</p>}
          </section>
          <section>
            <Heading>Corrections ({queue.corrections.length})</Heading>
            {queue.corrections.length ? <Card className="divide-y divide-line">{queue.corrections.map((c) => (
              <article key={c.id} className="p-4">
                <p className="font-bold">{placeById(c.place)?.name ?? c.place}</p><p className="break-words">{c.text}</p><p className="text-small text-muted">{timeAgo(c.at)}</p>
                <div className="mt-3 grid grid-cols-2 gap-3"><Button variant="secondary" onClick={() => decide('correction', c.id, false)}>Decline</Button><Button onClick={() => decide('correction', c.id, true)}>Approve</Button></div>
              </article>
            ))}</Card> : <p className="text-muted">Nothing waiting.</p>}
            <p className="mt-2 text-small text-muted">Approving thanks the person. The place itself is updated in the next release of around.</p>
          </section>
        </>
      )}
    </Screen>
  )
}
