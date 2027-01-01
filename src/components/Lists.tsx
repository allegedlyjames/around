import { useState } from 'react'
import type { ChangeEvent } from 'react'
import { rpc } from '../api'
import { categories, listed, placeById, places } from '../data/places'
import type { Audience, Place } from '../data/types'
import { go } from '../router'
import { useApp } from '../state'
import type { PlaceList } from '../state'
import { audienceIcon, audienceName, PlaceRow, ReportSheet } from './cards'
import { Icon } from './Icons'
import { Cover } from './Photo'
import { Button, IconButton, Segmented, Sheet } from './ui'

/** Choose places by name. Shows what's picked first. */
export function PlacePicker({ picked, max, onChange }: { picked: string[]; max: number; onChange: (ids: string[]) => void }) {
  const [find, setFind] = useState('')
  const q = find.trim().toLowerCase()
  const have = picked.flatMap((id) => placeById(id) ?? [])
  const more = q ? places.filter((p) => !picked.includes(p.id) && `${p.name} ${p.kind} ${p.address}`.toLowerCase().includes(q)).slice(0, 6) : []
  return (
    <div>
      {have.length > 0 && <ul className="mb-2 flex flex-wrap gap-2">{have.map((p) => <li key={p.id}><button type="button" aria-label={`Remove ${p.name}`} onClick={() => onChange(picked.filter((x) => x !== p.id))} className="flex min-h-11 items-center gap-1.5 rounded-control bg-canvas px-3 text-left text-small font-semibold">{p.name}<Icon name="close" size={16} /></button></li>)}</ul>}
      {picked.length < max ? <input type="search" aria-label="Find a place to add" placeholder="Find a place to add" value={find} onChange={(e: ChangeEvent<HTMLInputElement>) => setFind(e.target.value)} className="h-12 w-full rounded-control border border-muted bg-surface px-3 placeholder:text-muted" /> : <p className="text-small text-muted">That's {max}, the most you can choose.</p>}
      {more.length > 0 && <ul className="mt-1 divide-y divide-line rounded-control border border-line">{more.map((p) => <li key={p.id}><button type="button" aria-label={`Add ${p.name}`} onClick={() => { onChange([...picked, p.id]); setFind('') }} className="flex min-h-12 w-full items-center gap-2 px-3 text-left active:bg-canvas"><Icon name="plus" size={18} /><span className="min-w-0 flex-1 truncate">{p.name}</span></button></li>)}</ul>}
      {q && !more.length && <p className="mt-1 text-small text-muted">No other place by that name here.</p>}
    </div>
  )
}

export function AudiencePicker({ label, value, onChange }: { label: string; value: Audience; onChange: (a: Audience) => void }) {
  return <Segmented label={label} value={value} onChange={onChange} options={[{ value: 'private', label: 'Only me' }, { value: 'friends', label: 'Friends' }, { value: 'members', label: 'Everyone' }]} />
}

export function ListEditor({ list, onClose }: { list?: PlaceList; onClose: () => void }) {
  const { act, me } = useApp()
  const [title, setTitle] = useState(list?.title ?? '')
  const [ids, setIds] = useState(list?.places ?? [])
  const [audience, setAudience] = useState<Audience>(list?.audience ?? 'private')
  return (
    <Sheet title={list ? 'Edit collection' : 'New collection'} onClose={onClose}>
      <label className="font-semibold">Name<input value={title} maxLength={40} placeholder="Best winter stops" onChange={(e: ChangeEvent<HTMLInputElement>) => setTitle(e.target.value)} className="mt-1.5 block h-12 w-full rounded-control border border-muted bg-surface px-3 font-normal placeholder:text-muted" /></label>
      <div><p className="mb-1.5 font-semibold">Places</p><PlacePicker picked={ids} max={30} onChange={setIds} /></div>
      <div><p className="mb-1.5 font-semibold">Who can see it?</p><AudiencePicker label="Who can see it?" value={audience} onChange={setAudience} />{audience === 'members' && !me?.discoverable && <p className="mt-1.5 text-small text-muted">People can't find your profile right now, so only friends will see this. You can change that under Privacy.</p>}</div>
      <Button block disabled={title.trim().length < 2 || !ids.length} onClick={() => void act(() => rpc('save_list', { list: list?.id ?? null, title, places: ids, audience }), list ? 'Collection saved' : 'Collection made').then((ok) => ok && onClose())}>{list ? 'Save collection' : 'Make collection'}</Button>
      {list && <Button block variant="quiet" className="text-danger" onClick={() => void act(() => rpc('delete_list', { list: list.id }), 'Collection deleted').then((ok) => ok && onClose())}>Delete collection</Button>}
    </Sheet>
  )
}

/** Someone's own collection of places, as a stack you can open. */
export function ListCard({ list, mine }: { list: PlaceList; mine: boolean }) {
  const [open, setOpen] = useState<'look' | 'edit' | 'report' | null>(null)
  const all: Place[] = list.places.flatMap(listed)
  return (
    <>
      <button type="button" onClick={() => setOpen('look')} className="block w-56 overflow-hidden rounded-card border border-line bg-surface text-left">
        <span className="grid h-28 grid-cols-3 gap-0.5">{all.slice(0, 3).map((p, i) => <span key={p.id} className={`overflow-hidden ${all.length < 3 && i === 0 ? (all.length === 1 ? 'col-span-3' : 'col-span-2') : ''}`}><Cover place={p} size="thumb" /></span>)}</span>
        <span className="block p-3"><span className="block truncate font-bold">{list.title}</span><span className="flex items-center gap-1 text-small text-muted">{all.length} {all.length === 1 ? 'place' : 'places'}{mine && <><Icon name={audienceIcon[list.audience]} size={14} /><span className="sr-only">{audienceName[list.audience]}</span></>}</span></span>
      </button>
      {open === 'look' && (
        <Sheet title={list.title} onClose={() => setOpen(null)}>
          {mine && <p className="flex items-center gap-1.5 text-small text-muted"><Icon name={audienceIcon[list.audience]} size={16} />{audienceName[list.audience]}</p>}
          <div className="-mx-2 divide-y divide-line">{all.map((p) => <PlaceRow key={p.id} place={p} note={`${categories.find((c) => c.id === p.category)?.short ?? ''}, ${p.locality}`} onOpen={(id) => { setOpen(null); go(`place-${id}`) }} />)}</div>
          {mine ? <Button block variant="secondary" onClick={() => setOpen('edit')}>Edit collection</Button> : <div className="flex justify-end"><IconButton icon="flag" label="Report this collection" className="text-muted" onClick={() => setOpen('report')} /></div>}
        </Sheet>
      )}
      {open === 'edit' && <ListEditor list={list} onClose={() => setOpen(null)} />}
      {open === 'report' && <ReportSheet kind="list" target={list.id} onClose={() => setOpen(null)} />}
    </>
  )
}
