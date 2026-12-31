import { useState } from 'react'
import { Screen } from '../components/AppShell'
import { Mark, Tagline, Wordmark } from '../components/Brand'
import { BadgeArt } from '../components/BadgeArt'
import { FeatureCard } from '../components/cards'
import { MapMarker } from '../components/MapMarker'
import { Avatar, Button, Card, EmptyState, ErrorState, IconButton, LoadingRows, Modal, Sheet } from '../components/ui'
import { badges } from '../data/badges'
import { categories, friends, places } from '../data/sample'
import { back } from '../router'

const swatches: [string, string][] = [
  ['navy', '#142B4D'], ['blue', '#2878E8'], ['sky', '#66B9F5'], ['ice', '#EAF2FC'], ['white', '#FFFFFF'], ['ink', '#101B2C'],
]

function AppIcon({ size }: { size: number }) {
  return (
    <span className="grid shrink-0 place-items-center bg-brand text-on-brand" style={{ width: size, height: size, borderRadius: size * 0.23 }}>
      <Mark size={size * 0.86} />
    </span>
  )
}

/* A living reference: it renders the real components, so it can't go stale. */
export function DesignSystem() {
  const [sheet, setSheet] = useState(false)
  const [modal, setModal] = useState(false)
  const [failed, setFailed] = useState(true)
  return (
    <Screen title="Design system" action={<IconButton icon="back" label="Back" onClick={back} className="-ml-2" />}>
      <section>
        <h2 className="mb-3 text-title font-bold">Logo and app icon</h2>
        <Card className="overflow-hidden">
          <div className="on-brand flex flex-col items-center gap-3 bg-brand px-4 py-8 text-center text-on-brand"><Wordmark height={46} /><Tagline /></div>
          <div className="flex flex-col items-center gap-3 px-4 py-8 text-center"><span className="text-brand"><Wordmark height={46} accent="var(--role-accent)" /></span><Tagline /></div>
          <div className="flex items-end justify-center gap-5 border-t border-line p-5"><AppIcon size={96} /><AppIcon size={56} /><AppIcon size={32} /><AppIcon size={20} /></div>
        </Card>
        <p className="mt-2 text-small text-muted">An open ring, and a person arriving to complete it.</p>
      </section>
      <section>
        <h2 className="mb-3 text-title font-bold">Colour</h2>
        <ul className="grid grid-cols-3 gap-3">
          {swatches.map(([name, hex]) => (
            <li key={name}><div className="h-14 rounded-control border border-line" style={{ background: `var(--around-${name})` }} /><p className="mt-1 text-small"><strong>{name}</strong><br />{hex}</p></li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className="mb-3 text-title font-bold">Type</h2>
        <Card className="flex flex-col gap-2 p-4"><p className="text-display font-bold">Where are you?</p><p className="text-title font-bold">Copper Kettle Café</p><p>Counter seats and big windows.</p><p className="text-small text-muted">12 min ago</p></Card>
      </section>
      <section>
        <h2 className="mb-3 text-title font-bold">People are circles, places are not</h2>
        <Card className="flex flex-col gap-4 p-4"><div className="flex flex-wrap gap-2">{friends.map((f) => <Avatar key={f.id} person={f} size={52} />)}<Avatar person={{ id: 'x', name: 'Sam', bio: '', favourites: [], badges: [] }} size={52} /></div><div className="flex flex-wrap gap-3">{categories.map((c) => <MapMarker key={c.id} category={c.id} />)}<MapMarker category="food" selected /></div></Card>
      </section>
      <section>
        <h2 className="mb-3 text-title font-bold">Badge rarity</h2>
        <Card className="flex flex-wrap justify-center gap-3 p-4">{['first', 'refill', 'margin', 'circle', 'legend', 'owl'].flatMap((id) => badges.find((b) => b.id === id) ?? []).map((b) => <BadgeArt key={b.id} badge={b} size={92} state={b.hidden ? 'locked' : 'earned'} />)}</Card>
      </section>
      <section>
        <h2 className="mb-3 text-title font-bold">Feature card</h2>
        {places[3] && <FeatureCard place={places[3]} />}
      </section>
      <section>
        <h2 className="mb-3 text-title font-bold">Buttons and overlays</h2>
        <div className="grid grid-cols-2 gap-3">
          <Button onClick={() => setSheet(true)}>Open a sheet</Button>
          <Button variant="secondary" onClick={() => setModal(true)}>Open a dialog</Button>
        </div>
      </section>
      <section>
        <h2 className="mb-3 text-title font-bold">Loading, empty and error</h2>
        <div className="flex flex-col gap-3">
          <Card><LoadingRows rows={2} /></Card>
          <Card><EmptyState icon="save" title="Nothing saved yet" body="Open a place and tap Save to keep it here for later." /></Card>
          <Card>{failed ? <ErrorState title="Places didn't load" body="Check your connection, then try again." onRetry={() => setFailed(false)} /> : <EmptyState icon="check" title="Back on track" body="This is an example of recovering from an error." action={<Button variant="quiet" onClick={() => setFailed(true)}>Show the error again</Button>} />}</Card>
        </div>
      </section>
      {sheet && <Sheet title="Bottom sheet" onClose={() => setSheet(false)}><p>Used for places, badges and checking in.</p><Button block onClick={() => setSheet(false)}>Close</Button></Sheet>}
      {modal && <Modal title="Dialog" body="Used only to confirm something you can't undo." confirmLabel="Confirm" onClose={() => setModal(false)} onConfirm={() => setModal(false)} />}
    </Screen>
  )
}
