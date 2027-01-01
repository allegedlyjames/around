import { useState } from 'react'
import type { ReactNode } from 'react'
import { rpc } from '../api'
import { BadgeArt } from '../components/BadgeArt'
import { Mark, Tagline } from '../components/Brand'
import { Icon } from '../components/Icons'
import type { IconName } from '../components/Icons'
import { Stamp } from '../components/Stamp'
import { MiniMap } from '../components/TownMap'
import { Button } from '../components/ui'
import { badges } from '../data/badges'
import { placeById, places } from '../data/places'
import { town } from '../data/towns'
import { useApp } from '../state'
import { CircleArt } from './Welcome'

const Point = ({ icon, children }: { icon: IconName; children: ReactNode }) => <li className="flex gap-3"><span className="text-action"><Icon name={icon} size={22} /></span><span>{children}</span></li>
const museum = placeById(town.starters[1] ?? '')
const show = ['legend', 'curator', 'fresh'].flatMap((id) => badges.find((b) => b.id === id) ?? [])

const steps: { title: string; art: ReactNode; body: ReactNode }[] = [
  { title: 'Your world, all around you.', art: <span className="flex flex-col items-center gap-6 text-on-brand"><CircleArt size="min(13rem, 28dvh)" /><Tagline className="text-[min(1.0625rem,4.4vw)] whitespace-nowrap" /></span>, body: <p>around helps you find places in {town.name}, keep up with friends, and remember where you've been.</p> },
  { title: 'Discover places', art: <span className="absolute inset-0"><MiniMap places={places.filter((p) => town.starters.includes(p.id) || p.category === 'culture')} centre={town.id === 'westlock' ? { x: -560, y: -190 } : { x: -120, y: -60 }} zoom={0.33} label="" /></span>, body: <ul className="flex flex-col gap-3"><Point icon="map">Cafés, shops, parks, museums and rinks on a real map of town.</Point><Point icon="search">Search by name, street or kind of place.</Point><Point icon="alert">Each place says where its details came from, and when they were checked.</Point></ul> },
  { title: 'Check in when you\'re there', art: museum && <span className="block w-52 rounded-card bg-surface p-5"><Stamp place={museum} date={new Date().toISOString()} tilt={-6} /></span>, body: <ul className="flex flex-col gap-3"><Point icon="check">Tap Check In at a place you're actually visiting.</Point><Point icon="calendar">Every new place adds a stamp to your Passport.</Point><Point icon="lock">You choose who sees it each time. It starts as only you.</Point></ul> },
  { title: 'Find your people', art: <span className="text-on-brand"><Mark size={170} /></span>, body: <ul className="flex flex-col gap-3"><Point icon="friends">Search for members who chose to be found, or add a friend by username. Both of you have to agree.</Point><Point icon="activity">See the check-ins they choose to share.</Point><Point icon="lock">You're hidden from search until you turn it on, and strangers can't message you.</Point></ul> },
  { title: 'Collect experiences', art: <span className="flex items-center">{show.map((b, i) => <span key={b.id} className={i === 1 ? '' : '-mx-3'} style={{ order: [1, 0, 2][i] }}><BadgeArt badge={b} size={i === 0 ? 150 : 104} /></span>)}</span>, body: <ul className="flex flex-col gap-3"><Point icon="badges">Earn badges for visits, from Common to Legendary. One is a secret.</Point><Point icon="star">New places are worth more points than repeat visits.</Point><Point icon="save">Save places and work through collections at your own pace.</Point></ul> },
  { title: 'Your privacy matters', art: <span className="grid size-36 place-items-center rounded-full bg-surface text-action"><Icon name="lock" size={76} /></span>, body: <ul className="flex flex-col gap-3"><Point icon="lock">Your location isn't shared unless you choose to, with friends, for a set time.</Point><Point icon="recentre">"Find me" on the map is optional, and your position stays on your phone.</Point><Point icon="friends">Block or report anyone from their profile.</Point><Point icon="profile">Download your data or delete your account at any time, in Profile.</Point></ul> },
]

export function Onboarding({ replay, onDone }: { replay: boolean; onDone: () => void }) {
  const { act } = useApp()
  const [at, setAt] = useState(0)
  const [busy, setBusy] = useState(false)
  const step = steps[at]
  const last = at === steps.length - 1
  const finish = async () => {
    if (replay) return onDone()
    setBusy(true)
    /* Saved to the account, so it never comes back on another phone or after signing in again. */
    if (await act(() => rpc('finish_onboarding'))) onDone()
    setBusy(false)
  }
  if (!step) return null
  return (
    <main className="flex h-dvh flex-col bg-surface">
      <div className="on-brand relative grid min-h-0 flex-[1.1] place-items-center overflow-hidden bg-brand pt-[env(safe-area-inset-top)]">
        {step.art}
        {!last && <button type="button" disabled={busy} onClick={() => void finish()} className="absolute top-[max(0.5rem,env(safe-area-inset-top))] right-2 min-h-11 rounded-control bg-brand/80 px-4 font-semibold text-on-brand">Skip</button>}
      </div>
      <div className="mx-auto flex min-h-0 w-full max-w-md flex-1 flex-col px-6 pt-6 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="min-h-0 flex-1 overflow-y-auto" aria-live="polite"><h1 className="mb-4 text-[1.875rem] leading-[1.05] font-extrabold tracking-tight text-balance">{step.title}</h1>{step.body}</div>
        <div role="progressbar" aria-label="Tutorial" aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={at + 1} className="my-4 flex gap-1.5">{steps.map((s, i) => <span key={s.title} className={`h-1.5 flex-1 rounded-full ${i <= at ? 'bg-accent' : 'bg-line'}`} />)}</div>
        <div className="grid grid-cols-[1fr_2fr] gap-3">
          <Button variant="secondary" disabled={at === 0 || busy} onClick={() => setAt(at - 1)}>Back</Button>
          <Button disabled={busy} onClick={() => (last ? void finish() : setAt(at + 1))}>{busy ? 'Saving…' : last ? 'Start exploring' : 'Next'}</Button>
        </div>
      </div>
    </main>
  )
}
