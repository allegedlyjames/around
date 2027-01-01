import { useState } from 'react'
import { rpc } from '../api'
import { Heading } from '../components/cards'
import { Icon } from '../components/Icons'
import { Button, Card, Modal } from '../components/ui'
import { useApp } from '../state'
import type { NoticeKind, Part } from '../state'
import type { Audience } from '../data/types'

/* The server gives points. Levels are only a name for how many you have. */
const levels = [['Newcomer', 0], ['Regular', 50], ['Explorer', 150], ['Local', 400], ['Pathfinder', 800], ['Insider', 1500], ['Trailblazer', 3000], ['Legend', 6000]] as const

export function LevelCard({ points }: { points: number }) {
  const at = levels.reduce((n, [, from], i) => (points >= from ? i : n), 0)
  const [name, from] = levels[at] ?? levels[0]
  const next = levels[at + 1]
  return (
    <section aria-label="Your level" className="rounded-card border border-line bg-surface p-4">
      <p className="flex items-baseline justify-between"><strong className="text-display font-extrabold">{name}</strong><span className="text-small text-muted">Level {at + 1} of {levels.length}</span></p>
      <span className="mt-2 block h-2.5 overflow-hidden rounded-full bg-line"><span className="block h-full rounded-full bg-accent" style={{ width: `${next ? ((points - from) / (next[1] - from)) * 100 : 100}%` }} /></span>
      <p className="mt-1.5 text-small text-muted">{next ? `${next[1] - points} points to ${next[0]}` : "There's nothing above this."}</p>
    </section>
  )
}

const kinds: [NoticeKind, string][] = [['request', 'Friend requests'], ['accepted', 'Accepted requests'], ['like', 'Likes'], ['comment', 'Comments'], ['helpful', 'Helpful votes on your tips'], ['mayor', 'Becoming mayor'], ['correction', 'Corrections approved']]

function Switch({ label, note, on, onChange }: { label: string; note?: string; on: boolean; onChange: () => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={onChange} className="flex min-h-14 w-full items-center justify-between gap-4 px-4 py-2 text-left">
      <span><span className="font-semibold">{label}</span>{note && <span className="block text-small text-muted">{note}</span>}</span>
      <span aria-hidden="true" className={`flex h-7 w-12 shrink-0 rounded-full p-1 ${on ? 'justify-end bg-action' : 'justify-start bg-muted'}`}><span className="size-5 rounded-full bg-surface" /></span>
    </button>
  )
}

const parts: [Part, string, string][] = [
  ['about', "What you're into", 'Interests, favourites and links'],
  ['town', 'Your town', 'Shown beside your username'],
  ['friends', 'Your friends list', 'Names and how many'],
  ['picks', 'Places you recommend', 'Also shown on the place to people who see it here'],
  ['saved', 'Saved places', 'Where you want to go'],
  ['badges', 'Badges, points and mayorships', "Badges that would give away a visit always stay with you"],
  ['words', 'Your reviews, tips and photos, listed together', "Each one is already public on its place's page"],
]

/** Who can find you, and who sees each part of your profile. */
function Visibility() {
  const { me, act } = useApp()
  if (!me) return null
  const save = (find_me: boolean, change: Partial<Record<Part, Audience>>) => void act(() => rpc('save_visibility', { find_me, parts: change }), 'Saved')
  return (
    <section>
      <Heading>Who sees your profile</Heading>
      <Card className="divide-y divide-line overflow-hidden">
        <Switch label="Let people find me" note={me.discoverable ? "Members can search for you, open your profile, and see your picture, cover, name, username, bio and how many friends you share." : 'Off: only friends, and people you ask to be friends, can open your profile.'} on={me.discoverable} onChange={() => save(!me.discoverable, {})} />
        {parts.map(([id, label, note]) => (
          <label key={id} className="flex min-h-16 items-center justify-between gap-3 px-4 py-2">
            <span className="min-w-0"><span className="block font-semibold">{label}</span><span className="block text-small text-muted">{note}</span></span>
            <select value={me.shows[id]} aria-label={`Who sees: ${label}`} onChange={(e: { target: { value: string } }) => save(me.discoverable, { [id]: e.target.value as Audience })} className="h-11 w-28 shrink-0 rounded-control border border-muted bg-surface px-2"><option value="private">Only me</option><option value="friends">Friends</option><option value="members">Everyone</option></select>
          </label>
        ))}
      </Card>
      <p className="mt-2 text-small text-muted">Everyone means signed-in members who can open your profile. Nothing here is open to the web or to search engines.</p>
    </section>
  )
}

export function Settings() {
  const { me, act, checkIns, sharing } = useApp()
  const [asking, setAsking] = useState(false)
  if (!me) return null
  const save = (mayor: boolean, mute: string[]) => void act(() => rpc('save_settings', { mayor, mute }), 'Saved')
  const shared = checkIns.filter((c) => c.audience !== 'private').length
  const on = sharing !== null && Date.parse(sharing) > Date.now()
  return (
    <>
      <Visibility />
      <section>
        <Heading>Privacy</Heading>
        <Card className="divide-y divide-line">
          <p className="flex gap-3 p-4"><span className="text-action"><Icon name="lock" size={22} /></span><span><strong className="block">New check-ins start as Only me</strong><span className="text-small text-muted">Each time, you can choose friends instead. Everyone is a third choice, only while people can find you.</span></span></p>
          <p className="flex gap-3 p-4"><span className="text-action"><Icon name="friends" size={22} /></span><span><strong className="block">{shared ? `${shared} ${shared === 1 ? 'check-in is' : 'check-ins are'} shared` : 'No check-ins are shared'}</strong><span className="text-small text-muted">Friends see the place and time for 30 days. If you chose Everyone, other members see the place and day, from the next day, for 90 days.</span></span></p>
          <p className="flex gap-3 p-4"><span className="text-action"><Icon name="recentre" size={22} /></span><span><strong className="block">{on ? 'Your location is shared with friends right now' : "Your location isn't shared"}</strong><span className="text-small text-muted">It never shows publicly. You control it in Friends.</span></span></p>
          <p className="flex gap-3 p-4"><span className="text-action"><Icon name="star" size={22} /></span><span><strong className="block">Reviews and tips are public</strong><span className="text-small text-muted">They show your name, portrait and the day, never the time or your username.</span></span></p>
          {(shared > 0 || on || me.discoverable) && <div className="p-4"><Button block variant="secondary" onClick={() => setAsking(true)}>Make everything private</Button></div>}
        </Card>
        {asking && <Modal title="Make everything private?" body="All your past check-ins and collections change to Only me, people can't find you any more, and your location stops being shared. This happens straight away. Reviews and tips stay until you delete them." confirmLabel="Make private" onClose={() => setAsking(false)} onConfirm={() => { setAsking(false); void act(() => rpc('make_all_private'), 'Everything is private now') }} />}
      </section>
      <section>
        <Heading>Mayorships</Heading>
        <Card className="overflow-hidden"><Switch label="Take part" note="If you visit a place on the most days in a month, your name and portrait show publicly as its mayor. Your visits themselves aren't shown. Only check-ins you share count." on={me.mayor_opt_in} onChange={() => save(!me.mayor_opt_in, me.muted)} /></Card>
      </section>
      <section>
        <Heading>Notifications</Heading>
        <Card className="divide-y divide-line overflow-hidden">{kinds.map(([k, label]) => <Switch key={k} label={label} on={!me.muted.includes(k)} onChange={() => save(me.mayor_opt_in, me.muted.includes(k) ? me.muted.filter((x) => x !== k) : [...me.muted, k])} />)}</Card>
        <p className="mt-2 text-small text-muted">These appear inside around. It doesn't send push messages or email about them.</p>
      </section>
    </>
  )
}
