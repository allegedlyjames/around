import { useState } from 'react'
import type { ChangeEvent } from 'react'
import { forgetPictures, rpc } from '../api'
import { Screen } from '../components/AppShell'
import { BadgeArt } from '../components/BadgeArt'
import { Mark } from '../components/Brand'
import { ActivityCard, BlankRow, CollectionCard, Heading, nameOf, PlaceCard, SignInCard } from '../components/cards'
import { Icon } from '../components/Icons'
import { Photo } from '../components/Photo'
import { PictureSheet } from '../components/PictureSheet'
import { Stamp } from '../components/Stamp'
import { MiniMap } from '../components/TownMap'
import { Avatar, Button, Card, FounderMark, IconButton, Modal, Sheet } from '../components/ui'
import { badges } from '../data/badges'
import { CONTACT } from '../data/contact'
import { categories, collections, placeById, places } from '../data/places'
import type { Place } from '../data/types'
import { back, go, useScrollMemory } from '../router'
import { useApp } from '../state'
import { Field, ProfileForm } from './Account'
import { LevelCard, Settings } from './Settings'

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
const row = 'flex min-h-14 w-full items-center justify-between px-4 text-left font-semibold active:bg-canvas'

function About() {
  return (
    <section>
      <Heading>About around</Heading>
      <Card className="divide-y divide-line overflow-hidden">
        <button type="button" className={row} onClick={() => go('help')}>Help and credits<Icon name="chevron" size={18} /></button>
        <button type="button" className={row} onClick={() => go('privacy')}>Privacy notice<Icon name="chevron" size={18} /></button>
        <button type="button" className={row} onClick={() => go('terms')}>Terms and conditions<Icon name="chevron" size={18} /></button>
        <a className={row} href={`mailto:${CONTACT}`}><span>Contact us<span className="block text-small font-normal break-all text-muted">{CONTACT}</span></span><Icon name="chevron" size={18} /></a>
      </Card>
    </section>
  )
}

function DeleteAccount({ onClose }: { onClose: () => void }) {
  const { me, signOut, say } = useApp()
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const erase = async () => {
    setBusy(true)
    try { await forgetPictures('everything'); await rpc('delete_my_account') } catch { setBusy(false); return setProblem("Your account wasn't deleted. Check your connection and try again.") }
    await signOut()
    say('Your account is deleted')
    go('map')
  }
  return (
    <Sheet title="Delete your account?" onClose={onClose}>
      <p>This removes your profile, check-ins, friends, photos, reviews, points and badges straight away. It can't be undone.</p>
      <Field label="Type your username to confirm" autoCapitalize="none" autoComplete="off" value={typed} hint={me?.username ?? ''} onChange={(e: ChangeEvent<HTMLInputElement>) => setTyped(e.target.value)} />
      {problem && <p role="alert" className="font-semibold text-danger">{problem}</p>}
      <Button block variant="danger" disabled={busy || typed.trim().toLowerCase() !== me?.username} onClick={() => void erase()}>{busy ? 'Deleting…' : 'Delete my account'}</Button>
    </Sheet>
  )
}

export function ProfileScreen() {
  const { me, checkIns, saved, friends, blocked, points, earned: won, act, signOut, say } = useApp()
  const [open, setOpen] = useState<'edit' | 'delete' | 'out' | 'everywhere' | null>(null)
  const [picture, setPicture] = useState(false)
  if (!me) return <Screen title="Profile"><SignInCard art={<Mark size={110} />} title="Your story starts here" body="Sign up for a profile, a passport and a place to keep your favourites." /><About /></Screen>

  const visited = new Set(checkIns.map((c) => c.placeId))
  const earned = badges.filter((b) => won[b.id])
  const kept = saved.flatMap((id) => placeById(id) ?? [])
  const started = collections.filter((c) => c.placeIds.some((id) => visited.has(id)))
  const download = async () => {
    try {
      const file = URL.createObjectURL(new Blob([JSON.stringify(await rpc('export_my_data'), null, 2)], { type: 'application/json' }))
      const a = document.createElement('a')
      a.href = file
      a.download = 'around-my-data.json'
      a.click()
      window.setTimeout(() => URL.revokeObjectURL(file), 10_000)
    } catch { say("Your data couldn't be prepared. Try again in a moment.") }
  }
  return (
    <Screen title="Profile" flush>
      <header>
        <div className="relative h-44 overflow-hidden bg-brand sm:rounded-b-card"><Photo id="road" size="wide" eager decorative /></div>
        <div className="relative px-4">
          <div className="-mt-14 flex items-end justify-between"><button type="button" aria-label="Change your picture" onClick={() => setPicture(true)} className="relative rounded-full"><Avatar person={me} size={112} /><span className="absolute right-0 bottom-0 grid size-9 place-items-center rounded-full border-2 border-surface bg-action text-on-brand"><Icon name="camera" size={18} /></span></button><Button variant="secondary" className="min-h-11" onClick={() => setOpen('edit')}>Edit profile</Button></div>
          <h2 className="mt-1 text-[2rem] leading-tight font-extrabold tracking-tight">{nameOf(me)}<FounderMark of={me} size={26} /></h2>
          <p className="text-muted">{me.username}</p>
          {me.founder && <p className="mt-1 inline-block rounded-control bg-brand px-2.5 py-1 text-small font-bold text-on-brand">Founder and CEO of around</p>}
          {me.bio && <p className="mt-1 text-title leading-snug">{me.bio}</p>}
          <p className="mt-2 text-small text-muted">{plural(friends.length, 'friend')}, {plural(checkIns.length, 'check-in')}, {plural(points, 'point')}</p>
        </div>
      </header>

      <LevelCard points={points} />

      <button type="button" onClick={() => go('passport')} className="map-night relative block h-48 w-full overflow-hidden rounded-card bg-brand text-left text-on-brand">
        <span className="absolute inset-0 opacity-70"><MiniMap places={[]} centre={{ x: -330, y: -200 }} zoom={0.4} label="" /></span>
        <span className="absolute inset-0 flex flex-col justify-between p-4">
          <span className="flex items-center justify-between"><Mark size={44} /><Icon name="chevron" size={24} /></span>
          <span><span className="block text-display font-extrabold">Your passport</span><span className="block text-on-brand-muted">{visited.size ? `${plural(visited.size, 'stamp')} so far` : 'No stamps yet. The first one is the best one.'}</span></span>
        </span>
      </button>

      <section>
        <Heading action={<button type="button" onClick={() => go('badges')} className="-my-3 min-h-11 text-small font-semibold text-action">All badges</button>}>Badges</Heading>
        {earned.length ? <div className="carousel -mx-4 px-4 py-1">{earned.map((b) => <figure key={b.id} className="flex w-26 flex-col items-center gap-1 text-center"><BadgeArt badge={b} size={96} /><figcaption className="text-small font-semibold">{b.name}</figcaption></figure>)}</div> : (
          <div className="flex items-center gap-4 rounded-card border border-dashed border-muted p-4">{badges[0] && <BadgeArt badge={badges[0]} size={84} state="locked" />}<div><p className="mb-2">Your first badge is one check-in away.</p><Button className="min-h-11" onClick={() => go('check-in')}>Check in</Button></div></div>
        )}
      </section>

      {kept.length > 0 && <section><Heading>Saved places</Heading><div className="carousel -mx-4 px-4">{kept.map((p) => <PlaceCard key={p.id} place={p} />)}</div></section>}
      <section><Heading>Collections you've started</Heading>{started.length ? <div className="carousel -mx-4 px-4">{started.map((c) => <CollectionCard key={c.id} collection={c} />)}</div> : <BlankRow art="jar" title="None started" body="A collection is a short list of places that go together. Finish one for 25 points." action="Browse collections" onAction={() => go('explore')} />}</section>

      {blocked.length > 0 && <section><Heading>Blocked people</Heading><Card className="divide-y divide-line">{blocked.map((p) => <div key={p.id} className="flex min-h-14 items-center justify-between gap-3 px-4"><span className="font-semibold">{nameOf(p)}</span><button type="button" onClick={() => void act(() => rpc('set_blocked', { person: p.id, block: false }), `${nameOf(p)} unblocked`)} className="min-h-11 font-semibold text-action">Unblock</button></div>)}</Card></section>}

      <Settings />
      {me.moderator && <Button block onClick={() => go(me.founder ? 'console' : 'moderation')}>{me.founder ? 'Open the founder console' : 'Open moderation'}</Button>}
      <About />
      <section>
        <Heading>Account</Heading>
        <Card className="divide-y divide-line overflow-hidden">
          <button type="button" className={row} onClick={() => setOpen('out')}>Sign out</button>
          <button type="button" className={row} onClick={() => setOpen('everywhere')}>Sign out on every device</button>
          <button type="button" className={row} onClick={() => void download()}>Download my data</button>
          {!me.founder && <button type="button" className={`${row} text-danger`} onClick={() => setOpen('delete')}>Delete my account</button>}
        </Card>
      </section>
      {open === 'edit' && <Sheet title="Edit profile" onClose={() => setOpen(null)}><ProfileForm button="Save profile" onSaved={() => { setOpen(null); say('Profile saved') }} /></Sheet>}
      {picture && <PictureSheet kind="avatar" onClose={() => setPicture(false)} />}
      {open === 'everywhere' && <Modal title="Sign out everywhere?" body="Every phone and browser signed in to your account will need your password again, including this one. Other devices can take up to an hour." confirmLabel="Sign out" onClose={() => setOpen(null)} onConfirm={() => void signOut(true).then(() => go('map'))} />}
      {open === 'delete' && <DeleteAccount onClose={() => setOpen(null)} />}
      {open === 'out' && <Modal title="Sign out?" body="Your check-ins and friends will be here when you come back." confirmLabel="Sign out" onClose={() => setOpen(null)} onConfirm={() => void signOut()} />}
    </Screen>
  )
}

export function PassportScreen() {
  const { me, checkIns } = useApp()
  const scroller = useScrollMemory('passport')
  const first = new Map<string, string>()
  for (const c of [...checkIns].reverse()) if (!first.has(c.placeId)) first.set(c.placeId, c.at)
  const stamps = [...first].flatMap(([id, at]) => { const place = placeById(id); return place ? [{ place, at }] : [] })
  const visited: Place[] = stamps.map((s) => s.place)
  const kinds = new Set(visited.map((p) => p.category))
  const centre = visited.length ? { x: visited.reduce((n, p) => n + p.x, 0) / visited.length, y: visited.reduce((n, p) => n + p.y, 0) / visited.length } : { x: -330, y: -170 }
  const milestones = [
    { label: 'First stamp', done: visited.length > 0 },
    { label: 'Three different places', done: visited.length >= 3 },
    { label: 'Ten different places', done: visited.length >= 10 },
    { label: 'Every kind of place', done: kinds.size === categories.length },
  ]
  return (
    <div ref={scroller} className="h-full overflow-y-auto">
      <div className="mx-auto max-w-2xl pb-12">
        <header className="map-night on-brand relative h-76 overflow-hidden bg-brand text-on-brand md:rounded-b-card">
          <span className="absolute inset-0 opacity-55"><MiniMap places={[]} centre={{ x: -330, y: -200 }} zoom={0.5} label="" /></span>
          <IconButton icon="back" label="Back" onClick={back} className="absolute top-[max(0.75rem,env(safe-area-inset-top))] left-3 bg-surface/92 text-brand" />
          <div className="absolute inset-x-0 bottom-7 flex flex-col items-center text-center"><Mark size={92} /><h1 className="mt-2 text-[2rem] leading-tight font-extrabold tracking-tight">Passport</h1><p className="text-on-brand-muted">{me ? nameOf(me) : 'Nobody yet'}</p></div>
        </header>
        <div className="flex flex-col gap-8 px-4 pt-6">
          {visited.length ? (
            <>
              <p className="text-[1.5rem] leading-tight font-extrabold tracking-tight text-balance">{plural(visited.length, 'place')} in Westlock, and {kinds.size} of {categories.length} kinds of place explored.</p>
              <section>
                <Heading>Stamps</Heading>
                <ul className="grid grid-cols-2 place-items-center gap-x-4 gap-y-6 rounded-card border border-line bg-surface px-4 py-7 sm:grid-cols-3">{stamps.map(({ place, at }, i) => <li key={place.id} className="flex w-full justify-center"><button type="button" onClick={() => go(`place-${place.id}`)} className="w-full max-w-38 rounded-control"><Stamp place={place} date={at} tilt={[-6, 4, 3, -4][i % 4] ?? 0} /></button></li>)}</ul>
              </section>
              <section><Heading>Your map</Heading><div className="h-64 overflow-hidden rounded-card border border-line"><MiniMap places={visited} centre={centre} zoom={0.2} label={`Map with ${plural(visited.length, 'place')} you have visited`} /></div></section>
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
          <p className="flex gap-2 text-small text-muted"><Icon name="lock" size={18} />Only you can see this page.</p>
        </div>
      </div>
    </div>
  )
}
