import { rpc } from '../api'
import { Heading } from '../components/cards'
import { Card } from '../components/ui'
import { useApp } from '../state'
import type { NoticeKind } from '../state'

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

export function Settings() {
  const { me, act } = useApp()
  if (!me) return null
  const save = (mayor: boolean, mute: string[]) => void act(() => rpc('save_settings', { mayor, mute }), 'Saved')
  return (
    <>
      <section>
        <Heading>Mayorships</Heading>
        <Card className="overflow-hidden"><Switch label="Take part" note="If you visit a place on the most days in a month, your name and portrait show publicly as its mayor. Only check-ins you share with friends count." on={me.mayor_opt_in} onChange={() => save(!me.mayor_opt_in, me.muted)} /></Card>
      </section>
      <section>
        <Heading>Notifications</Heading>
        <Card className="divide-y divide-line overflow-hidden">{kinds.map(([k, label]) => <Switch key={k} label={label} on={!me.muted.includes(k)} onChange={() => save(me.mayor_opt_in, me.muted.includes(k) ? me.muted.filter((x) => x !== k) : [...me.muted, k])} />)}</Card>
        <p className="mt-2 text-small text-muted">These appear inside around. It doesn't send push messages or email about them.</p>
      </section>
    </>
  )
}
