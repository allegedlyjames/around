import { useState } from 'react'
import type { ChangeEvent } from 'react'
import { Screen } from '../components/AppShell'
import { Icon } from '../components/Icons'
import { FeedRow, PlaceRow } from '../components/Rows'
import { PlaceRing } from '../components/PlaceRing'
import { Avatar, Button, Card, EmptyState, Modal, SampleNote, Segmented, Sheet } from '../components/ui'
import { badges, categories, friends, places } from '../data/sample'
import type { BadgeDefinition, CategoryId } from '../data/types'
import { go } from '../router'
import { placeById, timeAgo, useApp } from '../state'

const Heading = ({ children }: { children: string }) => <h2 className="mb-3 text-title font-bold">{children}</h2>

export function ExploreScreen({ onCategory }: { onCategory: (c: CategoryId) => void }) {
  const { peopleAt, openPlace, saved } = useApp()
  const visited = places.filter((p) => peopleAt(p.id).length)
  const rest = places.filter((p) => !peopleAt(p.id).length)
  const kept = places.filter((p) => saved.includes(p.id))
  return (
    <Screen title="Explore">
      <section>
        <Heading>Where your friends have been</Heading>
        <Card className="divide-y divide-line overflow-hidden">{visited.map((p) => <PlaceRow key={p.id} place={p} onOpen={openPlace} />)}</Card>
      </section>
      <section>
        <Heading>Browse the map by category</Heading>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {categories.map((c) => (
            <button key={c.id} type="button" onClick={() => onCategory(c.id)} className="flex min-h-24 flex-col items-start justify-between rounded-card bg-brand p-3 text-left font-semibold text-on-brand active:bg-brand-raised">
              <span className="text-highlight"><Icon name={c.id} size={26} /></span>
              {c.label}
            </button>
          ))}
        </div>
      </section>
      <section>
        <Heading>Saved places</Heading>
        <Card className="divide-y divide-line overflow-hidden">
          {kept.length ? kept.map((p) => <PlaceRow key={p.id} place={p} onOpen={openPlace} />) : <EmptyState icon="save" title="Nothing saved yet" body="Open a place and tap Save to keep it here for later." />}
        </Card>
      </section>
      <section>
        <Heading>No friends here yet</Heading>
        <Card className="divide-y divide-line overflow-hidden">{rest.map((p) => <PlaceRow key={p.id} place={p} onOpen={openPlace} />)}</Card>
      </section>
      <SampleNote>All places are invented samples. Verified Westlock places arrive in Phase 5.</SampleNote>
    </Screen>
  )
}

export function CheckInScreen({ onPick }: { onPick: (id: string) => void }) {
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const shown = places.filter((p) => p.name.toLowerCase().includes(q))
  return (
    <Screen title="Check In">
      <div>
        <h2 className="text-display font-bold">Where are you?</h2>
        <p className="mt-1 text-muted">Pick a place. You choose who sees it before anything is shared.</p>
        <label htmlFor="find" className="sr-only">Find a place</label>
        <div className="mt-4 flex items-center gap-2 rounded-control border border-muted bg-surface pl-3">
          <Icon name="search" size={20} />
          <input id="find" type="search" placeholder="Find a place" value={query} onChange={(e: ChangeEvent<HTMLInputElement>) => setQuery(e.target.value)} className="h-12 min-w-0 flex-1 rounded-control bg-transparent pr-3 placeholder:text-muted" />
        </div>
      </div>
      <Card className="divide-y divide-line overflow-hidden">
        {shown.length ? shown.map((p) => <PlaceRow key={p.id} place={p} onOpen={onPick} />) : <EmptyState icon="search" title="No place by that name" body="Check the spelling, or see the full list." action={<Button variant="secondary" onClick={() => setQuery('')}>Show all places</Button>} />}
      </Card>
    </Screen>
  )
}

export function FriendsScreen({ view }: { view: 'friends' | 'activity' }) {
  const { feed, checkIns, removeCheckIn, openPlace } = useApp()
  const [removing, setRemoving] = useState<string | null>(null)
  return (
    <Screen title="Friends">
      <Segmented label="View" value={view} onChange={go} options={[{ value: 'friends', label: 'Friends' }, { value: 'activity', label: 'Activity' }]} />
      {view === 'friends' ? (
        <>
          <Card className="divide-y divide-line overflow-hidden">
            {friends.map((f) => {
              const last = feed.find((c) => c.personId === f.id)
              const place = last && placeById(last.placeId)
              return last && place && (
                <button key={f.id} type="button" onClick={() => openPlace(place.id)} className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-canvas">
                  <Avatar name={f.name} tone={f.tone} size={48} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold">{f.name}</span>
                    <span className="block text-small text-muted">{place.name}, {timeAgo(last.at)}</span>
                  </span>
                </button>
              )
            })}
          </Card>
          <div className="flex gap-3">
            <span className="text-action"><Icon name="lock" size={22} /></span>
            <p className="text-small text-muted"><strong className="text-text">Your location isn't shared.</strong> Friends only see places you check in at. This preview never asks for your location.</p>
          </div>
          <SampleNote>These friends are samples. Adding real friends needs accounts, which arrive in Phases 3 and 4.</SampleNote>
        </>
      ) : (
        <>
          <Card className="divide-y divide-line">
            {feed.map((c) => <FeedRow key={c.id} item={c} onRemove={checkIns.some((m) => m.id === c.id) ? () => setRemoving(c.id) : undefined} />)}
          </Card>
          <SampleNote>Newest first. Everyone except you is a sample.</SampleNote>
        </>
      )}
      {removing && <Modal title="Remove this check-in?" body="It disappears from your activity, the map and your passport." confirmLabel="Remove" onClose={() => setRemoving(null)} onConfirm={() => { removeCheckIn(removing); setRemoving(null) }} />}
    </Screen>
  )
}

function BadgeRing({ badge, size }: { badge: BadgeDefinition; size: number }) {
  return (
    <span className="relative grid shrink-0 place-items-center text-brand" style={{ width: size, height: size }}>
      <svg className="absolute inset-0" width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <circle cx="24" cy="24" r="21" fill="var(--role-surface)" />
        <circle cx="24" cy="24" r="21" pathLength="100" stroke="var(--role-map-rail)" strokeWidth="3.5" strokeDasharray="80 20" strokeLinecap="round" transform="rotate(-9 24 24)" />
      </svg>
      <span className="relative"><Icon name={badge.icon} size={size * 0.42} /></span>
    </span>
  )
}

export function BadgesScreen() {
  const [open, setOpen] = useState<BadgeDefinition | null>(null)
  return (
    <Screen title="Badges">
      <div>
        <h2 className="text-display font-bold">Close the ring</h2>
        <p className="mt-1 text-muted">Every badge starts as an open ring. Badges unlock once accounts are live, so nothing counts yet.</p>
      </div>
      <ul className="grid grid-cols-3 gap-x-2 gap-y-6 sm:grid-cols-4">
        {badges.map((b) => (
          <li key={b.id}>
            <button type="button" onClick={() => setOpen(b)} className="flex w-full flex-col items-center gap-2 rounded-control text-center">
              <BadgeRing badge={b} size={84} />
              <span className="text-small font-semibold">{b.name}</span>
              <span className="sr-only">Locked</span>
            </button>
          </li>
        ))}
      </ul>
      {open && (
        <Sheet title={open.name} onClose={() => setOpen(null)}>
          <div className="flex items-center gap-5">
            <BadgeRing badge={open} size={104} />
            <div>
              <p>{open.description}</p>
              <p className="mt-2 flex items-center gap-1.5 text-small font-semibold text-muted"><Icon name="lock" size={16} />Locked</p>
            </div>
          </div>
          <div className="rounded-control bg-canvas p-3">
            <p className="text-small text-muted">How to unlock</p>
            <p className="font-semibold">{open.unlock}</p>
          </div>
          <Button block variant="secondary" onClick={() => setOpen(null)}>Close</Button>
        </Sheet>
      )}
    </Screen>
  )
}

export function ProfileScreen() {
  const { checkIns, saved, clearAll, openPlace, setWelcomed } = useApp()
  const [clearing, setClearing] = useState(false)
  const visited = places.filter((p) => checkIns.some((c) => c.placeId === p.id))
  const kinds = new Set(visited.map((p) => p.category)).size
  const stats = [
    { n: checkIns.length, label: checkIns.length === 1 ? 'check-in' : 'check-ins' },
    { n: visited.length, label: visited.length === 1 ? 'place' : 'places' },
    { n: kinds, label: kinds === 1 ? 'category' : 'categories' },
  ]
  const row = 'flex min-h-14 w-full items-center justify-between px-4 text-left font-semibold active:bg-canvas disabled:text-muted'
  return (
    <Screen title="Profile">
      <div className="flex items-center gap-4">
        <Avatar name="You" tone="sky" size={64} />
        <div>
          <h2 className="text-display font-bold">Guest</h2>
          <p className="text-muted">Accounts arrive in Phase 3.</p>
        </div>
      </div>
      <section>
        <Heading>Your passport</Heading>
        <Card className="overflow-hidden">
          <dl className="grid grid-cols-3 bg-brand py-4 text-center text-on-brand">
            {stats.map((s) => (
              <div key={s.label} className="flex flex-col-reverse">
                <dt className="text-small text-on-brand-muted">{s.label}</dt>
                <dd className="text-display font-bold">{s.n}</dd>
              </div>
            ))}
          </dl>
          {visited.length ? (
            <ul className="grid grid-cols-3 gap-y-5 px-2 py-5">
              {visited.map((p) => (
                <li key={p.id}>
                  <button type="button" onClick={() => openPlace(p.id)} className="flex w-full flex-col items-center gap-2 rounded-control text-center text-small font-semibold">
                    <PlaceRing place={p} people={[{ id: 'you', name: 'You', tone: 'sky' }]} size={60} />{p.name}
                  </button>
                </li>
              ))}
            </ul>
          ) : <EmptyState icon="pin" title="No stamps yet" body="Check in somewhere and its ring lands here." action={<Button onClick={() => go('check-in')}>Check in</Button>} />}
        </Card>
      </section>
      <section>
        <Heading>This preview</Heading>
        <Card className="divide-y divide-line overflow-hidden">
          <button type="button" className={row} onClick={() => go('design-system')}>Design system<Icon name="chevron" size={18} /></button>
          <button type="button" className={row} onClick={() => setWelcomed(false)}>Welcome screen<Icon name="chevron" size={18} /></button>
          <button type="button" className={row} disabled={!checkIns.length && !saved.length} onClick={() => setClearing(true)}>Clear my check-ins and saved places</button>
        </Card>
      </section>
      {clearing && <Modal title="Clear everything?" body="This removes your preview check-ins and saved places from this phone." confirmLabel="Clear" onClose={() => setClearing(false)} onConfirm={() => { clearAll(); setClearing(false) }} />}
    </Screen>
  )
}
