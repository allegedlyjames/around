import { useState } from 'react'
import type { ChangeEvent } from 'react'
import { Screen } from '../components/AppShell'
import { Heading, PlaceRow } from '../components/cards'
import { Icon } from '../components/Icons'
import { Button, Card, EmptyState } from '../components/ui'
import { TownSwitch } from '../components/TownSwitch'
import { places, placeById } from '../data/places'
import { town, towns } from '../data/towns'

const metres = (m: number) => (m < 950 ? `${Math.max(10, Math.round(m / 50) * 50)} m away` : `${(m / 1000).toFixed(1)} km away`)

export function CheckInScreen({ onPick, here, onLocate }: { onPick: (id: string) => void; here: { x: number; y: number } | null; onLocate: () => void }) {
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const far = (p: { x: number; y: number }) => (here ? Math.hypot(p.x - here.x, p.y - here.y) : 0)
  const shown = places.filter((p) => `${p.name} ${p.kind} ${p.address}`.toLowerCase().includes(q)).sort((a, b) => far(a) - far(b) || a.name.localeCompare(b.name))
  /* Somewhere else for the day? A search also looks in the other towns. */
  const away = q.length > 1 ? towns.filter((t) => t.id !== town.id).flatMap((t) => t.places.flatMap((p) => placeById(p.id) ?? [])).filter((p) => !p.hidden && `${p.name} ${p.kind} ${p.address}`.toLowerCase().includes(q)).slice(0, 12) : []
  return (
    <Screen title="Check In">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-display font-extrabold">Where are you?</h2><TownSwitch to="check-in" /></div>
        <p className="mt-1 text-muted">Pick a place. You choose who sees it before anything is shared.</p>
        <label htmlFor="find" className="sr-only">Find a place</label>
        <div className="mt-4 flex items-center gap-2 rounded-control border border-muted bg-surface pl-3"><Icon name="search" size={20} /><input id="find" type="search" placeholder="Find a place" value={query} onChange={(e: ChangeEvent<HTMLInputElement>) => setQuery(e.target.value)} className="h-12 min-w-0 flex-1 rounded-control bg-transparent pr-3 placeholder:text-muted" /></div>
        {!here && <button type="button" onClick={onLocate} className="mt-2 flex min-h-11 items-center gap-2 font-semibold text-action"><Icon name="recentre" size={20} />Show the closest first</button>}
      </div>
      {(shown.length > 0 || !away.length) && <Card className="divide-y divide-line overflow-hidden">
        {shown.length ? shown.map((p) => <PlaceRow key={p.id} place={p} onOpen={onPick} save={false} {...(here ? { note: metres(far(p)) } : {})} />) : <EmptyState icon="search" title="No place by that name" body="Check the spelling, or see the full list." action={<Button variant="secondary" onClick={() => setQuery('')}>Show all places</Button>} />}
      </Card>}
      {away.length > 0 && <section><Heading>In other towns</Heading><Card className="divide-y divide-line overflow-hidden">{away.map((p) => <PlaceRow key={p.id} place={p} onOpen={onPick} save={false} note={`${p.address}, ${p.locality}`} />)}</Card></section>}
    </Screen>
  )
}
