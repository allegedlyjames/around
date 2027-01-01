import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ChangeEvent, PointerEvent, ReactNode, SyntheticEvent } from 'react'
import { dropFile, rpc } from '../api'
import { Screen } from '../components/AppShell'
import { BadgeArt } from '../components/BadgeArt'
import { Heading } from '../components/cards'
import { Icon } from '../components/Icons'
import type { IconName } from '../components/Icons'
import { MapMarker } from '../components/MapMarker'
import { MiniMap } from '../components/TownMap'
import { Avatar, Button, Card, ErrorState, FounderMark, IconButton, LoadingRows, Sheet } from '../components/ui'
import { badges } from '../data/badges'
import { town, townNamed } from '../data/towns'
import { categories, placeById, places, toLatLon } from '../data/places'
import type { BadgeDefinition, CategoryId, Person, Place } from '../data/types'
import { back } from '../router'
import { timeAgo, useApp } from '../state'
import { Field } from './Account'
import { Decisions } from './ModerationScreen'
import type { Suggestion } from './ModerationScreen'

/*
  The founder console. Opening this screen proves nothing: every number and every change comes from
  a database function that checks for the founder account first and writes changes to the log.
*/
interface Home {
  stats: Record<'people' | 'new_people' | 'active' | 'paused' | 'check_ins' | 'reviews' | 'tips' | 'places' | 'badges', number>
  health: { database_mb: number; files: number; uploads: number; failed_uploads: number; errors: { screen: string; message: string; at: string; times: number }[] }
  log: { id: number; at: string; by: string | null; action: string; target: string | null; detail: Record<string, unknown> }[]
  config: { announcement: string; uploads_on: boolean; suggestions_on: boolean }
  points: Record<string, number>
}
type Section = 'decisions' | 'people' | 'places' | 'badges' | 'settings' | 'log' | 'health'
const sections: { id: Section; title: string; body: string; icon: IconName }[] = [
  { id: 'decisions', title: 'Waiting for you', body: 'Reports, suggestions, photos, corrections', icon: 'flag' },
  { id: 'people', title: 'People', body: 'Accounts, pauses, moderators', icon: 'friends' },
  { id: 'places', title: 'Places', body: 'Add, edit, remove, restore', icon: 'map' },
  { id: 'badges', title: 'Badges', body: 'Words, targets, pause', icon: 'badges' },
  { id: 'settings', title: 'Settings', body: 'Announcement, switches, points', icon: 'pencil' },
  { id: 'log', title: 'Activity log', body: 'Who changed what, and when', icon: 'calendar' },
  { id: 'health', title: 'Health', body: 'Storage, uploads, errors', icon: 'activity' },
]
const area = 'mt-1.5 block w-full resize-none rounded-control border border-muted bg-surface p-3 font-normal'

function Check({ label, on, set }: { label: string; on: boolean; set: (v: boolean) => void }) {
  return <label className="flex min-h-11 items-start gap-3 py-1.5"><input type="checkbox" checked={on} onChange={(e: ChangeEvent<HTMLInputElement>) => set(e.target.checked)} className="mt-0.5 size-5 shrink-0" />{label}</label>
}

/** Drag the map so the pin sits on the front door. */
function PinPicker({ at, onMove }: { at: { x: number; y: number }; onMove: (at: { x: number; y: number }) => void }) {
  const last = useRef<{ x: number; y: number } | null>(null)
  const zoom = 0.8
  const end = () => { last.current = null }
  return (
    <div className="relative h-56 cursor-grab touch-none overflow-hidden rounded-card border border-line" role="application" aria-label="Move the pin by dragging the map"
      onPointerDown={(e: PointerEvent<HTMLDivElement>) => { e.currentTarget.setPointerCapture(e.pointerId); last.current = { x: e.clientX, y: e.clientY } }}
      onPointerMove={(e: PointerEvent) => { if (!last.current) return; onMove({ x: at.x - (e.clientX - last.current.x) / zoom, y: at.y - (e.clientY - last.current.y) / zoom }); last.current = { x: e.clientX, y: e.clientY } }}
      onPointerUp={end} onPointerCancel={end}>
      <MiniMap places={[]} centre={at} zoom={zoom} label="" />
      <span className="pointer-events-none absolute top-1/2 left-1/2 -mt-[50px] -ml-6"><MapMarker category="culture" selected /></span>
    </div>
  )
}

function PlaceEditor({ place, from, onDone, onClose }: { place?: Place | undefined; from?: Suggestion | undefined; onDone: () => void; onClose: () => void }) {
  const { act } = useApp()
  const [f, setF] = useState({ name: place?.name ?? from?.name ?? '', category: place?.category ?? from?.category ?? ('food' as CategoryId), kind: place?.kind ?? '', address: place?.address ?? from?.address ?? '', about: place?.about ?? '', phone: place?.phone ?? '', website: place?.website ?? '', hours: (place?.hours ?? []).join('\n') })
  const [at, setAt] = useState(place ? { x: place.x, y: place.y } : town.home)
  const [open, setOpen] = useState(true)
  const [rural, setRural] = useState(place ? place.locality !== townNamed(place.town)?.name : false)
  const text = (k: keyof typeof f) => ({ value: f[k], onChange: (e: ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value }) })
  const save = (e: SyntheticEvent) => {
    e.preventDefault()
    void act(() => rpc('admin_save_place', { place: place?.id ?? null, suggestion: from?.id ?? null, data: { ...f, hours: f.hours.split('\n').filter((h) => h.trim()), ...toLatLon(at.x, at.y), check_ins: open, town: place?.town ?? town.id, rural } }), place ? 'Place updated' : 'Place added').then((ok) => ok && onDone())
  }
  return (
    <Sheet title={place ? 'Edit place' : 'Add a place'} onClose={onClose}>
      <form noValidate onSubmit={save} className="flex flex-col gap-4">
        {from?.note && <p className="rounded-control bg-canvas p-3 text-small">They wrote: {from.note}</p>}
        <Field label="Name" maxLength={60} {...text('name')} />
        <label className="font-semibold">Category<select value={f.category} onChange={(e: ChangeEvent<HTMLSelectElement>) => setF({ ...f, category: e.target.value as CategoryId })} className="mt-1.5 block h-12 w-full rounded-control border border-muted bg-surface px-3 font-normal">{categories.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
        <Field label="Kind" maxLength={40} hint="Like Bakery, or Hardware store" {...text('kind')} />
        <Field label="Address" maxLength={80} {...text('address')} />
        <div><p className="mb-1.5 font-semibold">Drag the map to place the pin</p><PinPicker at={at} onMove={setAt} /></div>
        <label className="font-semibold">Description<textarea rows={3} maxLength={240} value={f.about} onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setF({ ...f, about: e.target.value })} className={area} /></label>
        <Field label="Phone" type="tel" maxLength={20} {...text('phone')} />
        <Field label="Website" type="url" maxLength={190} hint="Starts with https://" {...text('website')} />
        <label className="font-semibold">Hours, one line each<textarea rows={3} value={f.hours} onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setF({ ...f, hours: e.target.value })} className={area} /></label>
        <Check label={`It's outside town, in the ${town.county}.`} on={rural} set={setRural} />
        <Check label="People can check in here. Turn off for schools, clinics, shelters or anywhere sensitive." on={open} set={setOpen} />
        <Button type="submit" block>{place ? 'Save changes' : 'Add to the map'}</Button>
      </form>
    </Sheet>
  )
}

/** Anything serious asks for a reason, which goes in the log. */
function Reason({ title, body, confirm, onClose, onConfirm }: { title: string; body: string; confirm: string; onClose: () => void; onConfirm: (why: string) => void }) {
  const [why, setWhy] = useState('')
  return (
    <Sheet title={title} onClose={onClose}>
      <p>{body}</p>
      <label className="font-semibold">Why? Only you can read this.<textarea rows={3} maxLength={300} value={why} onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setWhy(e.target.value)} className={area} /></label>
      <Button block variant="danger" disabled={why.trim().length < 3} onClick={() => onConfirm(why)}>{confirm}</Button>
    </Sheet>
  )
}

interface Account extends Person { cover: string | null; town: string; joined: string; paused: string | null; moderator: boolean; today: number; reports: number }
function People() {
  const { act } = useApp()
  const [search, setSearch] = useState('')
  const [list, setList] = useState<Account[] | null>(null)
  const [open, setOpen] = useState<Account | null>(null)
  const [pausing, setPausing] = useState(false)
  const load = useCallback(() => rpc<Account[]>('admin_people', { search }).then(setList, () => setList([])), [search])
  useEffect(() => { const t = window.setTimeout(() => void load(), 250); return () => window.clearTimeout(t) }, [load])
  const change = (what: string, reason = '') => {
    if (!open) return
    void act(async () => {
      const old = await rpc<string | null>('admin_set_person', { who: open.id, change: what, reason })
      if (old) await dropFile(what === 'remove cover' ? 'covers' : 'avatars', old).catch(() => undefined)
    }, 'Done').then(() => { setOpen(null); setPausing(false); void load() })
  }
  const row = 'flex min-h-14 w-full items-center px-4 text-left font-semibold active:bg-canvas'
  return (
    <>
      <Field label="Find by username" autoCapitalize="none" value={search} onChange={(e: ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)} />
      {!list ? <LoadingRows /> : list.length ? <Card className="divide-y divide-line overflow-hidden">{list.map((p) => (
        <button key={p.id} type="button" onClick={() => setOpen(p)} className="flex w-full items-center gap-3 p-3 text-left active:bg-canvas">
          <Avatar person={p} size={44} ring={false} />
          <span className="min-w-0 flex-1"><span className="block truncate font-bold">{p.name}<FounderMark of={p} /></span><span className="block text-small text-muted">{p.username}, joined {timeAgo(p.joined)}</span></span>
          <span className={`text-small font-semibold ${p.paused || p.reports ? 'text-danger' : 'text-action'}`}>{p.founder ? 'Founder, CEO' : p.paused ? 'Paused' : p.reports ? `${p.reports} ${p.reports === 1 ? 'report' : 'reports'}` : p.moderator ? 'Moderator' : ''}</span>
        </button>
      ))}</Card> : <p className="text-muted">Nobody by that name.</p>}
      <p className="text-small text-muted">Emails, private check-ins and locations aren't shown here, even to you.</p>
      {open && !pausing && (
        <Sheet title={open.name ?? 'Account'} onClose={() => setOpen(null)}>
          <p className="text-muted">{open.username}. {open.today} check-ins today, reported {open.reports} {open.reports === 1 ? 'time' : 'times'}.</p>
          {open.founder ? <p>This is the founder account. It can't be paused or changed here.</p> : (
            <div className="divide-y divide-line overflow-hidden rounded-card border border-line">
              <button type="button" className={row} onClick={() => change(open.moderator ? 'remove moderator' : 'add moderator')}>{open.moderator ? 'Remove as moderator' : 'Make moderator'}</button>
              {open.avatar && <button type="button" className={row} onClick={() => change('remove picture')}>Remove their picture</button>}
              {open.cover && <button type="button" className={row} onClick={() => change('remove cover')}>Remove their cover</button>}
              {open.paused ? <button type="button" className={row} onClick={() => change('restore')}>Restore account</button> : <button type="button" className={`${row} text-danger`} onClick={() => setPausing(true)}>Pause account</button>}
            </div>
          )}
        </Sheet>
      )}
      {open && pausing && <Reason title={`Pause ${open.name ?? ''}?`} body="They can't use around until you restore them. Nothing of theirs is deleted." confirm="Pause account" onClose={() => setPausing(false)} onConfirm={(why) => change('pause', why)} />}
    </>
  )
}

function Places({ onEdit, onAdd }: { onEdit: (p: Place) => void; onAdd: () => void }) {
  const { act, loadContent, version } = useApp()
  const [query, setQuery] = useState('')
  const [removing, setRemoving] = useState<Place | null>(null)
  const [gone, setGone] = useState<{ id: string; name: string }[]>([])
  const shown = useMemo(() => places.filter((p) => p.name.toLowerCase().includes(query.trim().toLowerCase())).sort((a, b) => a.name.localeCompare(b.name)), [query, version]) // eslint-disable-line
  useEffect(() => { rpc<{ places: { id: string; name: string; hidden: boolean }[] }>('content').then((c) => setGone(c.places.filter((p) => p.hidden)), () => undefined) }, [version])
  const hide = (id: string, hide_it: boolean, reason = '') => void act(() => rpc('admin_hide_place', { place: id, hide_it, reason }), hide_it ? 'Place removed' : 'Place restored').then(async (ok) => { if (ok) { setRemoving(null); await loadContent() } })
  return (
    <>
      <Button block onClick={onAdd}>Add a place</Button>
      <Field label="Find a place" value={query} onChange={(e: ChangeEvent<HTMLInputElement>) => setQuery(e.target.value)} />
      <Card className="divide-y divide-line">{shown.map((p) => <div key={p.id} className="flex items-center gap-1 py-1 pr-1 pl-4"><p className="min-w-0 flex-1 py-1.5"><strong className="block">{p.name}</strong><span className="text-small text-muted">{p.kind}, {p.address}</span></p><IconButton icon="pencil" label={`Edit ${p.name}`} className="text-action" onClick={() => onEdit(p)} /><IconButton icon="close" label={`Remove ${p.name}`} className="text-danger" onClick={() => setRemoving(p)} /></div>)}</Card>
      {gone.length > 0 && <section><Heading>Removed</Heading><Card className="divide-y divide-line">{gone.map((p) => <div key={p.id} className="flex items-center justify-between gap-3 py-2 pr-2 pl-4"><span>{p.name}</span><Button variant="secondary" className="min-h-11" onClick={() => hide(p.id, false)}>Restore</Button></div>)}</Card></section>}
      {removing && <Reason title={`Remove ${removing.name}?`} body="It leaves the map, lists and check-in. People keep their old stamps, and you can restore it." confirm="Remove place" onClose={() => setRemoving(null)} onConfirm={(why) => hide(removing.id, true, why)} />}
    </>
  )
}

function Badges() {
  const { act, loadContent } = useApp()
  const [open, setOpen] = useState<BadgeDefinition | null>(null)
  const [f, setF] = useState({ name: '', description: '', unlock: '', target: '1', paused: false })
  const edit = (b: BadgeDefinition) => { setF({ name: b.name, description: b.description, unlock: b.unlock, target: String(b.rule.target), paused: !!b.paused }); setOpen(b) }
  return (
    <>
      <ul className="grid grid-cols-3 gap-x-2 gap-y-4 sm:grid-cols-5">{badges.map((b) => <li key={b.id}><button type="button" disabled={b.id === 'founder'} onClick={() => edit(b)} className="flex w-full flex-col items-center gap-1 text-center"><BadgeArt badge={b} size={84} state={b.paused ? 'locked' : 'earned'} /><span className="text-small font-semibold">{b.name}</span><span className="text-small text-muted">{b.id === 'founder' ? 'Yours only' : b.paused ? 'Paused' : `Target ${b.rule.target}`}</span></button></li>)}</ul>
      {open && (
        <Sheet title={`Edit ${open.name}`} onClose={() => setOpen(null)}>
          <form noValidate className="flex flex-col gap-4" onSubmit={(e: SyntheticEvent) => { e.preventDefault(); void act(() => rpc('admin_save_badge', { badge: open.id, new_name: f.name, new_description: f.description, new_unlock: f.unlock, new_target: Number(f.target) || 0, pause: f.paused }), 'Badge saved').then(async (ok) => { if (ok) { await loadContent(); setOpen(null) } }) }}>
            <Field label="Badge name" maxLength={32} value={f.name} onChange={(e: ChangeEvent<HTMLInputElement>) => setF({ ...f, name: e.target.value })} />
            <Field label="One-liner" maxLength={100} value={f.description} onChange={(e: ChangeEvent<HTMLInputElement>) => setF({ ...f, description: e.target.value })} />
            <Field label="How to earn it" maxLength={100} value={f.unlock} onChange={(e: ChangeEvent<HTMLInputElement>) => setF({ ...f, unlock: e.target.value })} />
            <Field label="Target" inputMode="numeric" maxLength={4} value={f.target} hint={`Counts: ${open.rule.kind.replace('_', ' ')}. Match this number in the text above.`} onChange={(e: ChangeEvent<HTMLInputElement>) => setF({ ...f, target: e.target.value.replace(/\D/g, '') })} />
            <Check label="Pause: nobody new can earn it. People who have it keep it." on={f.paused} set={(paused) => setF({ ...f, paused })} />
            <Button type="submit" block>Save badge</Button>
          </form>
        </Sheet>
      )}
    </>
  )
}

const pointName: Record<string, string> = { first_check_in: 'First check-in at a place', repeat_check_in: 'Coming back', review: 'Review', tip: 'Tip', helpful: 'Helpful vote on a tip', correction: 'Approved correction', collection: 'Finished collection' }
function Config({ home, onSaved }: { home: Home; onSaved: () => void }) {
  const { act, loadContent } = useApp()
  const [words, setWords] = useState(home.config.announcement)
  const [uploads, setUploads] = useState(home.config.uploads_on)
  const [suggestions, setSuggestions] = useState(home.config.suggestions_on)
  const [points, setPoints] = useState<Record<string, string>>(() => Object.fromEntries(Object.entries(home.points).map(([k, v]) => [k, String(v)])))
  return (
    <form noValidate className="flex flex-col gap-6" onSubmit={(e: SyntheticEvent) => { e.preventDefault(); void act(() => rpc('admin_save_config', { announcement: words, uploads, suggestions, points }), 'Settings saved').then(async (ok) => { if (ok) { await loadContent(); onSaved() } }) }}>
      <label className="font-semibold">Announcement<textarea rows={2} maxLength={160} value={words} onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setWords(e.target.value)} className={area} /><span className="text-small font-normal text-muted">Shows above everyone's map. Leave empty for none.</span></label>
      <div><p className="font-semibold">Switches</p><Check label="People can add pictures" on={uploads} set={setUploads} /><Check label="People can suggest places" on={suggestions} set={setSuggestions} /></div>
      <fieldset><legend className="mb-2 font-semibold">Points</legend><Card className="divide-y divide-line">{Object.keys(points).sort().map((k) => <label key={k} className="flex min-h-14 items-center justify-between gap-3 px-4">{pointName[k] ?? k}<input inputMode="numeric" maxLength={3} value={points[k]} onChange={(e: ChangeEvent<HTMLInputElement>) => setPoints({ ...points, [k]: e.target.value.replace(/\D/g, '') })} className="h-11 w-16 rounded-control border border-muted bg-surface text-center" /></label>)}</Card></fieldset>
      <Button type="submit" block>Save settings</Button>
    </form>
  )
}

const Stat = ({ n, label }: { n: ReactNode; label: string }) => <div className="rounded-card border border-line bg-surface p-3.5"><dd className="text-display font-extrabold">{n}</dd><dt className="text-small text-muted">{label}</dt></div>

export function ConsoleScreen() {
  const { me, loadContent } = useApp()
  const [home, setHome] = useState<Home | null>(null)
  const [failed, setFailed] = useState(false)
  const [section, setSection] = useState<Section | null>(null)
  const [editing, setEditing] = useState<{ place?: Place | undefined; from?: Suggestion | undefined } | null>(null)
  const [round, setRound] = useState(0)
  const load = useCallback(() => rpc<Home>('admin_home').then((h) => { setHome(h); setFailed(false) }, () => setFailed(true)), [])
  useEffect(() => { void load() }, [load, section])
  if (!me) return null
  const s = home?.stats
  return (
    <Screen title={sections.find((x) => x.id === section)?.title ?? 'Founder console'} action={<IconButton icon="back" label="Back" onClick={() => (section ? setSection(null) : back())} className="-ml-2" />}>
      {!section && (
        <header className="flex items-center gap-4 rounded-card bg-brand p-4 text-on-brand">
          <BadgeArt badge={badges.find((b) => b.id === 'founder')!} size={92} />
          <div className="min-w-0"><p className="text-title font-extrabold">{me.name}</p><p className="font-semibold text-highlight">Founder, CEO and owner</p><p className="mt-1 text-small text-on-brand-muted">Full control of around. Every change you make here is logged.</p></div>
        </header>
      )}
      {failed ? <ErrorState title="The console didn't load" body="Check your connection and try again." onRetry={() => void load()} /> : !home || !s ? <LoadingRows rows={5} /> : !section ? (
        <>
          <dl className="grid grid-cols-3 gap-2"><Stat n={s.people} label="people" /><Stat n={s.new_people} label="new this week" /><Stat n={s.active} label="active this week" /><Stat n={s.check_ins} label="check-ins" /><Stat n={s.reviews + s.tips} label="reviews and tips" /><Stat n={s.places} label="places" /></dl>
          <Card className="divide-y divide-line overflow-hidden">{sections.map((x) => <button key={x.id} type="button" onClick={() => setSection(x.id)} className="flex min-h-16 w-full items-center gap-3 px-4 text-left active:bg-canvas"><span className="text-action"><Icon name={x.icon} size={24} /></span><span className="min-w-0 flex-1"><strong className="block">{x.title}</strong><span className="text-small text-muted">{x.body}</span></span><Icon name="chevron" size={18} /></button>)}</Card>
        </>
      ) : section === 'decisions' ? <Decisions key={round} onAdd={(from) => setEditing({ from })} onEdit={(id) => setEditing({ place: placeById(id) })} />
        : section === 'people' ? <People />
        : section === 'places' ? <Places onAdd={() => setEditing({})} onEdit={(place) => setEditing({ place })} />
        : section === 'badges' ? <Badges />
        : section === 'settings' ? <Config home={home} onSaved={() => void load()} />
        : section === 'log' ? (
          <>
            <Card className="divide-y divide-line">{home.log.map((l) => <details key={l.id} className="px-4 py-3"><summary className="cursor-pointer"><strong>{l.action}</strong>{l.target && `: ${l.target}`}<span className="block text-small text-muted">{l.by ?? 'System'}, {new Date(l.at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</span></summary><pre className="mt-2 overflow-x-auto rounded-control bg-canvas p-3 text-small whitespace-pre-wrap break-words">{JSON.stringify(l.detail, null, 1)}</pre></details>)}</Card>
            <p className="text-small text-muted">The last 100 entries. The log can't be edited or erased from the app. Sign-ins and failed passwords are kept by Supabase, under Logs in its dashboard.</p>
          </>
        ) : (
          <>
            <dl className="grid grid-cols-2 gap-2"><Stat n={`${home.health.database_mb} MB`} label="database, of 500 MB free" /><Stat n={home.health.files} label="stored pictures" /><Stat n={home.health.uploads} label="uploads today" /><Stat n={home.health.failed_uploads} label="uploads refused or failed today" /></dl>
            <section><Heading>Errors this week</Heading>{home.health.errors.length ? <Card className="divide-y divide-line">{home.health.errors.map((x) => <div key={x.screen + x.message} className="p-4"><p className="font-semibold break-words">{x.message}</p><p className="text-small text-muted">On {x.screen}, {x.times} times, last {timeAgo(x.at)}</p></div>)}</Card> : <p className="text-muted">None reported by the app.</p>}</section>
          </>
        )}
      {editing && <PlaceEditor {...editing} onClose={() => setEditing(null)} onDone={() => { setEditing(null); setRound(round + 1); void loadContent() }} />}
    </Screen>
  )
}
