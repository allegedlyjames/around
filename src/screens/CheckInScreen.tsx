import { useState } from 'react'
import type { ChangeEvent } from 'react'
import { Screen } from '../components/AppShell'
import { PlaceRow } from '../components/cards'
import { Icon } from '../components/Icons'
import { Button, Card, EmptyState } from '../components/ui'
import { places } from '../data/sample'

export function CheckInScreen({ onPick }: { onPick: (id: string) => void }) {
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const shown = places.filter((p) => `${p.name} ${p.kind} ${p.neighbourhood}`.toLowerCase().includes(q))
  return (
    <Screen title="Check In">
      <div>
        <h2 className="text-display font-extrabold">Where are you?</h2>
        <p className="mt-1 text-muted">Pick a place. You choose who sees it before anything is shared.</p>
        <label htmlFor="find" className="sr-only">Find a place</label>
        <div className="mt-4 flex items-center gap-2 rounded-control border border-muted bg-surface pl-3"><Icon name="search" size={20} /><input id="find" type="search" placeholder="Find a place" value={query} onChange={(e: ChangeEvent<HTMLInputElement>) => setQuery(e.target.value)} className="h-12 min-w-0 flex-1 rounded-control bg-transparent pr-3 placeholder:text-muted" /></div>
      </div>
      <Card className="divide-y divide-line overflow-hidden">
        {shown.length ? shown.map((p) => <PlaceRow key={p.id} place={p} onOpen={onPick} save={false} />) : <EmptyState icon="search" title="No place by that name" body="Check the spelling, or see the full list." action={<Button variant="secondary" onClick={() => setQuery('')}>Show all places</Button>} />}
      </Card>
    </Screen>
  )
}
