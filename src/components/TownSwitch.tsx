import { useState } from 'react'
import type { ChangeEvent } from 'react'
import { homeTown, town, towns, visiting, visitTown } from '../data/towns'
import { Icon } from './Icons'
import { Sheet } from './ui'

/** Says which town is open, and lets you visit another without moving. */
export function TownSwitch({ to = 'map', dark = false }: { to?: 'map' | 'check-in'; dark?: boolean }) {
  const [open, setOpen] = useState(false)
  const [find, setFind] = useState('')
  const shown = towns.filter((t) => t.name.toLowerCase().includes(find.trim().toLowerCase()))
  return (
    <>
      <button type="button" aria-label={`${visiting ? 'Visiting' : 'In'} ${town.name}. Change town`} onClick={() => setOpen(true)} className={`flex min-h-11 min-w-0 items-center gap-1 rounded-control px-1 font-semibold ${dark ? 'max-[359px]:text-small' : 'border border-line bg-surface text-action'}`}>{!dark && <Icon name="pin" size={18} />}<span className="truncate">{town.name}</span><Icon name="down" size={16} /></button>
      {open && (
        <Sheet title="Where are you today?" onClose={() => setOpen(false)}>
          <p className="text-muted">Visiting another town? Open it here to see its map and check in. {homeTown.name} stays your home.</p>
          {towns.length > 5 && <input type="search" aria-label="Find a town" placeholder="Find a town" value={find} onChange={(e: ChangeEvent<HTMLInputElement>) => setFind(e.target.value)} className="h-12 w-full rounded-control border border-muted bg-surface px-3 placeholder:text-muted" />}
          <ul className="divide-y divide-line rounded-card border border-line">
            {shown.map((t) => <li key={t.id}><button type="button" aria-current={t.id === town.id ? 'true' : undefined} onClick={() => { if (!visitTown(t.id, to)) setOpen(false) }} className="flex min-h-16 w-full items-center gap-3 px-4 text-left"><span className="text-action"><Icon name="pin" size={22} /></span><span className="min-w-0 flex-1"><span className="block font-bold">{t.name}</span><span className="block text-small text-muted">{t.id === homeTown.id ? 'Home, ' : ''}{t.places.length} places</span></span>{t.id === town.id && <span className="text-action"><Icon name="check" size={22} /></span>}</button></li>)}
          </ul>
          <p className="text-small text-muted">Moved for good? Change your home town in Edit profile.</p>
        </Sheet>
      )}
    </>
  )
}

/** A quiet reminder while you're away. */
export function VisitBar() {
  if (!visiting) return null
  return <p className="flex items-center justify-between gap-3 bg-highlight px-4 text-small font-semibold text-brand"><span>Visiting {town.name}</span><button type="button" onClick={() => visitTown(homeTown.id)} className="min-h-11 underline underline-offset-2">Back to {homeTown.name}</button></p>
}
