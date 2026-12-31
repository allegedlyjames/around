import { useState } from 'react'
import type { ChangeEvent } from 'react'
import { Screen } from '../components/AppShell'
import { BadgeArt } from '../components/BadgeArt'
import { Mark } from '../components/Brand'
import { ActivityCard, CollectionCard, Heading, PlaceCard } from '../components/cards'
import { Icon } from '../components/Icons'
import { Photo } from '../components/Photo'
import { Portrait } from '../components/Portrait'
import { Stamp } from '../components/Stamp'
import { MiniMap } from '../components/TownMap'
import { Avatar, Button, Card, IconButton, Modal, Sheet } from '../components/ui'
import { badges } from '../data/badges'
import { looks } from '../data/looks'
import { categories, collections, places } from '../data/sample'
import type { Place } from '../data/types'
import { back, go, useScrollMemory } from '../router'
import { BIO_MAX, NAME_MAX, placeById, useApp } from '../state'

const levels = ['Newcomer', 'Regular', 'Explorer', 'Local', 'Pathfinder', 'Insider', 'Trailblazer', 'Legend']
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

function EditProfile({ onClose }: { onClose: () => void }) {
  const { profile, setProfile, say } = useApp()
  const [draft, setDraft] = useState(profile)
  const field = 'mt-1.5 block w-full rounded-control border border-muted bg-surface px-3'
  return (
    <Sheet title="Edit profile" onClose={onClose}>
      <fieldset>
        <legend className="mb-2 font-semibold">Choose a portrait</legend>
        <div className="grid grid-cols-4 gap-3">
          {looks.map((look, i) => <button key={i} type="button" aria-label={`Portrait ${i + 1}`} aria-pressed={draft.look === i} onClick={() => setDraft({ ...draft, look: i })} className={`overflow-hidden rounded-full border-4 ${draft.look === i ? 'border-accent' : 'border-surface'}`}><Portrait look={look} /></button>)}
        </div>
      </fieldset>
      <label className="font-semibold">Name<input type="text" maxLength={NAME_MAX} value={draft.name} onChange={(e: ChangeEvent<HTMLInputElement>) => setDraft({ ...draft, name: e.target.value })} className={`${field} h-12 font-normal`} /></label>
      <label className="font-semibold">About you<textarea rows={2} maxLength={BIO_MAX} value={draft.bio} onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setDraft({ ...draft, bio: e.target.value })} className={`${field} resize-none py-2.5 font-normal`} /></label>
      <Button block onClick={() => { setProfile({ ...draft, name: draft.name.trim(), bio: draft.bio.trim() }); say('Profile saved on this phone'); onClose() }}>Save profile</Button>
    </Sheet>
  )
}

export function ProfileScreen() {
  const { you, profile, checkIns, saved, friends, progress, removeCheckIn, clearAll, setWelcomed } = useApp()
  const [editing, setEditing] = useState(false)
  const [clearing, setClearing] = useState(false)
  const visited = new Set(checkIns.map((c) => c.placeId))
  const earned = badges.filter((b) => progress(b).unlockedAt)
  const kept = places.filter((p) => saved.includes(p.id))
  const started = collections.filter((c) => c.placeIds.some((id) => visited.has(id)))
  const row = 'flex min-h-14 w-full items-center justify-between px-4 text-left font-semibold active:bg-canvas'
  return (
    <Screen title="Profile" flush>
      <header>
        <div className="relative h-44 overflow-hidden bg-brand sm:rounded-b-card"><Photo id="road" size="wide" eager decorative /></div>
        <div className="relative px-4">
          <div className="-mt-14 flex items-end justify-between"><Avatar person={you} size={112} /><Button variant="secondary" className="min-h-11" onClick={() => setEditing(true)}>Edit profile</Button></div>
          <h2 className="mt-1 text-[2rem] leading-tight font-extrabold tracking-tight">{profile.name || 'Guest'}</h2>
          <p className="text-title leading-snug text-muted">{profile.bio || 'Add a line about yourself.'}</p>
          <p className="mt-2 text-small text-muted">{plural(friends.length, 'sample friend')}, {plural(checkIns.length, 'check-in')}, {plural(earned.length, 'badge')}</p>
        </div>
      </header>

      <button type="button" onClick={() => go('passport')} className="map-night relative block h-48 w-full overflow-hidden rounded-card bg-brand text-left text-on-brand">
        <span className="absolute inset-0 opacity-70"><MiniMap places={[]} centre={{ x: 560, y: 420 }} zoom={0.55} label="" /></span>
        <span className="absolute inset-0 flex flex-col justify-between p-4">
          <span className="flex items-center justify-between"><Mark size={44} /><Icon name="chevron" size={24} /></span>
          <span><span className="block text-display font-extrabold">Your passport</span><span className="block text-on-brand-muted">{visited.size ? `${plural(visited.size, 'stamp')} so far` : 'No stamps yet. The first one is the best one.'}</span></span>
        </span>
      </button>

      <section>
        <Heading>Newcomer</Heading>
        <Card className="p-4">
          <ol className="flex gap-1.5" aria-label="Levels">{levels.map((l, i) => <li key={l} className={`h-3 flex-1 rounded-full ${i ? 'bg-line' : 'bg-accent'}`}><span className="sr-only">{l}{i ? '' : ', your level'}</span></li>)}</ol>
          <p className="mt-3 text-small text-muted">Level 1 of 8, with 0 points. Next is Regular. Points are counted by the server, so they start once accounts are live.</p>
        </Card>
      </section>

      <section>
        <Heading action={<button type="button" onClick={() => go('badges')} className="-my-3 min-h-11 text-small font-semibold text-action">All badges</button>}>Badges on show</Heading>
        {earned.length ? <div className="carousel -mx-4 px-4 py-1">{earned.map((b) => <figure key={b.id} className="flex w-26 flex-col items-center gap-1 text-center"><BadgeArt badge={b} size={96} /><figcaption className="text-small font-semibold">{b.name}</figcaption></figure>)}</div> : (
          <div className="flex items-center gap-4 rounded-card border border-dashed border-muted p-4">{badges[0] && <BadgeArt badge={badges[0]} size={84} state="locked" />}<div><p className="mb-2">Your first badge is one check-in away.</p><Button className="min-h-11" onClick={() => go('check-in')}>Check in</Button></div></div>
        )}
      </section>

      {kept.length > 0 && <section><Heading>Favourite places</Heading><div className="carousel -mx-4 px-4">{kept.map((p) => <PlaceCard key={p.id} place={p} />)}</div></section>}
      {started.length > 0 && <section><Heading>Collections you've started</Heading><div className="carousel -mx-4 px-4">{started.map((c) => <CollectionCard key={c.id} collection={c} />)}</div></section>}
      {checkIns[0] && <section><Heading>Latest check-in</Heading><ActivityCard item={checkIns[0]} onRemove={() => { const c = checkIns[0]; if (c) removeCheckIn(c.id) }} /></section>}

      <section>
        <Heading>This preview</Heading>
        <Card className="divide-y divide-line overflow-hidden">
          <button type="button" className={row} onClick={() => go('design-system')}>Design system<Icon name="chevron" size={18} /></button>
          <button type="button" className={row} onClick={() => setWelcomed(false)}>Welcome screen<Icon name="chevron" size={18} /></button>
          <button type="button" className={row} onClick={() => setClearing(true)}>Erase everything on this phone</button>
        </Card>
      </section>
      {editing && <EditProfile onClose={() => setEditing(false)} />}
      {clearing && <Modal title="Erase everything?" body="This removes your check-ins, photos, saved places, likes and profile from this phone. You can't undo it." confirmLabel="Erase" onClose={() => setClearing(false)} onConfirm={() => { clearAll(); setClearing(false) }} />}
    </Screen>
  )
}

export function PassportScreen() {
  const { profile, checkIns } = useApp()
  const scroller = useScrollMemory('passport')
  const first = new Map<string, string>()
  for (const c of [...checkIns].reverse()) if (!first.has(c.placeId)) first.set(c.placeId, c.at)
  const stamps = [...first].flatMap(([id, at]) => { const place = placeById(id); return place ? [{ place, at }] : [] })
  const visited: Place[] = stamps.map((s) => s.place)
  const kinds = new Set(visited.map((p) => p.category))
  const areas = new Set(visited.map((p) => p.neighbourhood))
  const centre = visited.length ? { x: visited.reduce((n, p) => n + p.x, 0) / visited.length, y: visited.reduce((n, p) => n + p.y, 0) / visited.length } : { x: 500, y: 470 }
  const milestones = [
    { label: 'First stamp', done: visited.length > 0 },
    { label: 'Three different places', done: visited.length >= 3 },
    { label: 'Three neighbourhoods', done: areas.size >= 3 },
    { label: 'Every kind of place', done: kinds.size === categories.length },
  ]
  return (
    <div ref={scroller} className="h-full overflow-y-auto">
      <div className="mx-auto max-w-2xl pb-12">
        <header className="map-night on-brand relative h-76 overflow-hidden bg-brand text-on-brand md:rounded-b-card">
          <span className="absolute inset-0 opacity-55"><MiniMap places={[]} centre={{ x: 560, y: 420 }} zoom={0.8} label="" /></span>
          <IconButton icon="back" label="Back" onClick={back} className="absolute top-[max(0.75rem,env(safe-area-inset-top))] left-3 bg-surface/92 text-brand" />
          <div className="absolute inset-x-0 bottom-7 flex flex-col items-center text-center"><Mark size={92} /><h1 className="mt-2 text-[2rem] leading-tight font-extrabold tracking-tight">Passport</h1><p className="text-on-brand-muted">{profile.name || 'Guest'}, citizen of everywhere nearby</p></div>
        </header>
        <div className="flex flex-col gap-8 px-4 pt-6">
          {visited.length ? (
            <>
              <p className="text-[1.5rem] leading-tight font-extrabold tracking-tight text-balance">{plural(visited.length, 'place')} in {plural(areas.size, 'neighbourhood')}, and {kinds.size} of {categories.length} kinds of place explored.</p>
              <section>
                <Heading>Stamps</Heading>
                <ul className="grid grid-cols-2 place-items-center gap-x-4 gap-y-6 rounded-card border border-line bg-surface px-4 py-7 sm:grid-cols-3">{stamps.map(({ place, at }, i) => <li key={place.id} className="flex w-full justify-center"><button type="button" onClick={() => go(`place-${place.id}`)} className="w-full max-w-38 rounded-control"><Stamp place={place} date={at} tilt={[-6, 4, 3, -4][i % 4] ?? 0} /></button></li>)}</ul>
              </section>
              <section><Heading>Your map</Heading><div className="h-64 overflow-hidden rounded-card border border-line"><MiniMap places={visited} centre={centre} zoom={0.5} label={`Sample map with ${plural(visited.length, 'place')} you have visited`} /></div></section>
            </>
          ) : (
            <div className="flex flex-col items-center gap-4 rounded-card border border-line bg-surface px-6 py-8 text-center">
              <div className="flex w-full justify-center gap-4 opacity-40" aria-hidden="true">{places.slice(0, 2).map((p, i) => <Stamp key={p.id} place={p} date={new Date().toISOString()} tilt={i ? 6 : -6} />)}</div>
              <h2 className="text-title font-bold">These pages are empty</h2>
              <p className="max-w-xs text-muted">Every new place leaves a stamp. Check in somewhere to ink your first one.</p>
              <Button onClick={() => go('check-in')}>Check in</Button>
            </div>
          )}
          <section>
            <Heading>Milestones</Heading>
            <Card className="divide-y divide-line">{milestones.map((m) => <p key={m.label} className="flex min-h-14 items-center gap-3 px-4 font-semibold"><span className={`grid size-8 place-items-center rounded-full ${m.done ? 'bg-accent text-on-brand' : 'border-2 border-line'}`}>{m.done && <Icon name="check" size={18} />}</span>{m.label}<span className="sr-only">{m.done ? 'Reached' : 'Not yet'}</span></p>)}</Card>
          </section>
          {checkIns.length > 0 && <section><Heading>Journal</Heading><div className="flex flex-col gap-4">{checkIns.map((c) => <ActivityCard key={c.id} item={c} />)}</div></section>}
          <p className="flex gap-2 text-small text-muted"><Icon name="lock" size={18} />Only you can see this page. Check-ins marked "Only me" never leave it.</p>
        </div>
      </div>
    </div>
  )
}
