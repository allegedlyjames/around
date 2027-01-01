import { useMemo, useRef, useState } from 'react'
import type { ChangeEvent, PointerEvent } from 'react'
import { Wordmark } from '../components/Brand'
import { categoryColour } from '../components/MapMarker'
import { Icon } from '../components/Icons'
import { Cover } from '../components/Photo'
import { listNames, nameOf, PlaceRow, SaveButton } from '../components/cards'
import { TownMap } from '../components/TownMap'
import { Avatar, AvatarStack, Button, EmptyState, IconButton } from '../components/ui'
import { categories, listed, placeById, places, toMap } from '../data/places'
import { TownSwitch, VisitBar } from '../components/TownSwitch'
import { town } from '../data/towns'
import type { CategoryId } from '../data/types'
import { go } from '../router'
import { minutesSince, RECENT_MINUTES, timeAgo, useApp } from '../state'

const PEEK = 164

export function MapScreen({ category, setCategory, selected, setSelected, onCheckIn, here, onLocate }: { category: CategoryId | null; setCategory: (c: CategoryId | null) => void; selected: string | null; setSelected: (id: string | null) => void; onCheckIn: (id: string) => void; here: { x: number; y: number } | null; onLocate: () => void }) {
  const { me, feed, peopleAt, person, nearby, unread, version, announcement } = useApp()
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const dragFrom = useRef(0)
  const dragged = useRef(false)

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return places.filter((p) => (!category || p.category === category) && (!q || `${p.name} ${p.kind} ${p.address}`.toLowerCase().includes(q)))
  }, [query, category, version]) // eslint-disable-line

  const place = selected && !open ? shown.find((p) => p.id === selected) : undefined
  const latest = feed.filter((c, i) => minutesSince(c.at) < RECENT_MINUTES && feed.findIndex((o) => o.personId === c.personId) === i)
  const count = latest.filter((c) => c.personId !== me?.id).length
  const reset = () => { setQuery(''); setCategory(null) }
  const sharing = nearby.flatMap((s) => { const who = person(s.id); return who ? [{ who, at: s.at, ...toMap(s.lat, s.lon) }] : [] })
  const visitors = place ? peopleAt(place.id) : []

  return (
    <div className="flex h-full flex-col">
      <header className="on-brand z-10 bg-brand pt-[env(safe-area-inset-top)] text-on-brand">
        <div className="flex h-14 items-center justify-between pr-2 pl-4">
          <span className="flex min-w-0 flex-1 items-center gap-1"><h1 className="shrink-0"><Wordmark height={27} /></h1><TownSwitch dark /></span>
          <span className="flex items-center">
            {me && <span className="relative"><IconButton icon="bell" label={unread ? `Notifications, ${unread} new` : 'Notifications'} onClick={() => go('notifications')} />{unread > 0 && <span className="pointer-events-none absolute top-1.5 right-1.5 size-3 rounded-full border-2 border-brand bg-highlight" />}</span>}
            <button type="button" onClick={() => go('activity')} className="grid size-11 place-items-center rounded-control"><Icon name="activity" size={22} /><span className="sr-only">Activity</span></button>
          </span>
        </div>
        <div className="px-4 pb-3">
          <div className="flex items-center gap-2 rounded-control bg-brand-raised pl-3 focus-within:outline-2 focus-within:outline-highlight">
            <Icon name="search" size={20} />
            <input type="search" aria-label="Search places" placeholder="Search places or streets" value={query} onChange={(e: ChangeEvent<HTMLInputElement>) => { setQuery(e.target.value); setOpen(e.target.value !== '') }} className="h-11 min-w-0 flex-1 bg-transparent outline-none placeholder:text-on-brand-muted [&::-webkit-search-cancel-button]:hidden" />
            {query && <IconButton icon="close" label="Clear search" onClick={() => { setQuery(''); setOpen(false) }} />}
          </div>
        </div>
        <VisitBar />
        {announcement && <p role="status" className="bg-highlight px-4 py-2 text-small font-semibold text-brand">{announcement}</p>}
      </header>

      <div className="relative min-h-0 flex-1">
        <TownMap places={shown} peopleAt={peopleAt} selected={place?.id ?? null} onSelect={setSelected} bottomInset={PEEK} sharing={sharing} here={here} onLocate={onLocate} />

        <div className="no-scrollbar absolute inset-x-0 top-0 z-10 flex gap-2 overflow-x-auto px-3 py-3" role="group" aria-label="Filter by category">
          {categories.map((c) => {
            const on = category === c.id
            return (
              <button key={c.id} type="button" aria-pressed={on} onClick={() => setCategory(on ? null : c.id)} className={`flex min-h-11 shrink-0 items-center gap-2 rounded-control py-1.5 pr-3 pl-1.5 text-small font-bold shadow-float ${on ? 'bg-brand text-on-brand' : 'bg-surface'}`}>
                <span className="grid size-8 place-items-center rounded-md text-on-brand" style={{ background: categoryColour(c.id) }}><Icon name={c.id} size={19} /></span>
                {c.short}
              </button>
            )
          })}
        </div>

        <section aria-label="Friends and places" className="absolute inset-x-0 bottom-0 z-20 flex flex-col rounded-t-sheet bg-surface shadow-sheet transition-[height] duration-250 ease-out md:right-auto md:left-3 md:w-96" style={{ height: open ? 'calc(100% - 0.5rem)' : PEEK }}>
          {place ? (
            <div className="relative flex h-full flex-col justify-between p-3">
              <button type="button" onClick={() => go(`place-${place.id}`)} className="flex min-w-0 gap-3 pr-12 text-left">
                <span className="h-22 w-28 shrink-0 overflow-hidden rounded-control"><Cover key={place.id} place={place} size="thumb" /></span>
                <span className="min-w-0">
                  <span className="block truncate text-title font-bold">{place.name}</span>
                  <span className="block truncate text-small text-muted">{place.kind}</span>
                  <span className="mt-1.5 flex items-center gap-2 text-small">{visitors.length ? <><AvatarStack people={visitors} size={26} /><span className="truncate">{listNames(visitors)}</span><span className="sr-only">checked in recently</span></> : <span className="truncate text-muted">{place.address}</span>}</span>
                </span>
              </button>
              <span className="absolute top-2 right-2"><SaveButton place={place} /></span>
              <div className="grid grid-cols-2 gap-3">
                <Button variant="secondary" className="min-h-11" onClick={() => go(`place-${place.id}`)}>View place</Button>
                <Button className="min-h-11" onClick={() => onCheckIn(place.id)}>Check in</Button>
              </div>
            </div>
          ) : (
            <>
              <button
                type="button"
                aria-expanded={open}
                onClick={() => { if (!dragged.current) setOpen(!open); dragged.current = false }}
                onPointerDown={(e: PointerEvent) => {
                  e.currentTarget.setPointerCapture(e.pointerId)
                  dragFrom.current = e.clientY
                  dragged.current = false
                }}
                onPointerUp={(e: PointerEvent) => {
                  const d = e.clientY - dragFrom.current
                  dragged.current = Math.abs(d) > 24
                  if (dragged.current) setOpen(d < 0)
                }}
                className="flex min-h-13 w-full shrink-0 touch-none items-center justify-between gap-3 px-4 text-left"
              >
                <span className="text-title font-bold">{open ? 'Places on the map' : count === 1 ? '1 friend around' : count ? `${count} friends around` : 'Start with these'}</span>
                <span className="flex items-center gap-1 text-small font-semibold whitespace-nowrap text-action">{open ? 'Show map' : 'All places'}<Icon name={open ? 'down' : 'up'} size={18} /></span>
              </button>
              {open ? (
                <div className="min-h-0 flex-1 divide-y divide-line overflow-y-auto border-t border-line pb-6">
                  {shown.length ? shown.map((p) => <PlaceRow key={p.id} place={p} onOpen={(id) => go(`place-${id}`)} />) : <EmptyState icon="search" title="Nothing matches" body="Try a shorter name, or look across every category." action={<Button variant="secondary" onClick={reset}>Clear search and filters</Button>} />}
                </div>
              ) : (
                <div className="carousel px-4 pb-4">
                  {count === 0 && town.starters.slice(0, 5).flatMap(listed).map((p) => (
                    <button key={p.id} type="button" onClick={() => setSelected(p.id)} className="flex h-24 w-68 items-center gap-3 overflow-hidden rounded-card border border-line text-left active:bg-canvas">
                      <span className="h-full w-24 shrink-0"><Cover place={p} size="thumb" /></span>
                      <span className="min-w-0 pr-2"><span className="block leading-tight font-bold">{p.name}</span><span className="block truncate text-small text-muted">{p.kind}</span></span>
                    </button>
                  ))}
                  {count > 0 && latest.map((c) => {
                    const who = person(c.personId)
                    const at = placeById(c.placeId)
                    return at && who && (
                      <button key={c.id} type="button" onClick={() => setSelected(at.id)} className="flex h-24 w-68 items-center overflow-hidden rounded-card border border-line text-left active:bg-canvas">
                        <span className="relative h-full w-24 shrink-0"><span className="block size-full overflow-hidden"><Cover place={at} size="thumb" /></span><span className="absolute -right-4 bottom-2"><Avatar person={who} size={42} /></span></span>
                        <span className="min-w-0 pr-2 pl-6"><span className="block truncate font-bold">{c.personId === me?.id ? 'You' : nameOf(who)}</span><span className="block truncate text-small">{at.name}</span><span className="block text-small text-muted">{timeAgo(c.at)}</span></span>
                      </button>
                    )
                  })}
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  )
}
