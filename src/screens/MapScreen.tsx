import { useMemo, useRef, useState } from 'react'
import type { ChangeEvent, PointerEvent } from 'react'
import { Wordmark } from '../components/Brand'
import { Icon } from '../components/Icons'
import { PlaceRow } from '../components/Rows'
import { TownMap } from '../components/TownMap'
import { Avatar, Button, Chip, EmptyState, IconButton } from '../components/ui'
import { categories, places } from '../data/sample'
import type { CategoryId } from '../data/types'
import { go } from '../router'
import { minutesSince, personById, placeById, timeAgo, useApp } from '../state'

const PEEK = 156

export function MapScreen({ category, setCategory }: { category: CategoryId | null; setCategory: (c: CategoryId | null) => void }) {
  const { feed, peopleAt, openPlace } = useApp()
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const dragFrom = useRef(0)
  const dragged = useRef(false)

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return places.filter((p) => (!category || p.category === category) && (!q || p.name.toLowerCase().includes(q)))
  }, [query, category])

  const latest = feed.filter((c, i) => minutesSince(c.at) < 180 && feed.findIndex((o) => o.personId === c.personId) === i)
  const count = latest.filter((c) => c.personId !== 'you').length
  const reset = () => { setQuery(''); setCategory(null) }

  return (
    <div className="flex h-full flex-col">
      <header className="on-brand z-10 bg-brand pt-[env(safe-area-inset-top)] text-on-brand">
        <div className="flex h-14 items-center justify-between pr-2 pl-4">
          <h1><Wordmark height={27} /></h1>
          <button type="button" onClick={() => go('activity')} className="flex min-h-11 items-center gap-2 rounded-control px-3 font-semibold">
            <Icon name="activity" size={22} />Activity
          </button>
        </div>
        <div className="px-4 pb-3">
          <div className="flex items-center gap-2 rounded-control bg-brand-raised pl-3 focus-within:outline-2 focus-within:outline-highlight">
            <Icon name="search" size={20} />
            <input type="search" aria-label="Search places" placeholder="Search places" value={query} onChange={(e: ChangeEvent<HTMLInputElement>) => { setQuery(e.target.value); setOpen(e.target.value !== '') }} className="h-11 min-w-0 flex-1 bg-transparent outline-none placeholder:text-on-brand-muted [&::-webkit-search-cancel-button]:hidden" />
            {query && <IconButton icon="close" label="Clear search" onClick={() => { setQuery(''); setOpen(false) }} />}
          </div>
        </div>
      </header>

      <div className="relative min-h-0 flex-1">
        <TownMap places={shown} peopleAt={peopleAt} onOpen={openPlace} bottomInset={PEEK} />

        <div className="no-scrollbar absolute inset-x-0 top-0 z-10 flex gap-2 overflow-x-auto px-3 py-3" role="group" aria-label="Filter by category">
          <Chip selected={!category} onClick={() => setCategory(null)}>All</Chip>
          {categories.map((c) => (
            <Chip key={c.id} icon={c.id} selected={category === c.id} onClick={() => setCategory(category === c.id ? null : c.id)}>{c.label}</Chip>
          ))}
        </div>

        <section aria-label="Friends and places" className="absolute inset-x-0 bottom-0 z-20 flex flex-col rounded-t-sheet bg-surface shadow-sheet transition-[height] duration-250 ease-out md:right-auto md:left-3 md:w-96" style={{ height: open ? 'calc(100% - 0.5rem)' : PEEK }}>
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
            <span className="text-title font-bold">{open ? 'Places on the map' : count === 1 ? '1 friend out and about' : `${count} friends out and about`}</span>
            <span className="flex items-center gap-1 text-small font-semibold text-action">{open ? 'Show map' : 'All places'}<Icon name={open ? 'down' : 'up'} size={18} /></span>
          </button>

          {open ? (
            <div className="min-h-0 flex-1 divide-y divide-line overflow-y-auto border-t border-line pb-6">
              {shown.length ? shown.map((p) => <PlaceRow key={p.id} place={p} onOpen={openPlace} />) : (
                <EmptyState icon="search" title="Nothing matches" body="Try a shorter name, or look across every category." action={<Button variant="secondary" onClick={reset}>Clear search and filters</Button>} />
              )}
            </div>
          ) : (
            <div className="no-scrollbar flex gap-3 overflow-x-auto px-4 pb-4">
              {latest.map((c) => {
                const who = personById(c.personId)
                const place = placeById(c.placeId)
                return place && (
                  <button key={c.id} type="button" onClick={() => openPlace(place.id)} className="flex h-20 w-60 shrink-0 items-center gap-3 rounded-card border border-line px-3 text-left active:bg-canvas">
                    <Avatar name={who.name} tone={who.tone} />
                    <span className="min-w-0">
                      <span className="block truncate font-bold">{who.name}</span>
                      <span className="block truncate text-small">{place.name}</span>
                      <span className="block text-small text-muted">{timeAgo(c.at)}</span>
                    </span>
                  </button>
                )
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
