import { useEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent, WheelEvent } from 'react'
import { town } from '../data/towns'
import type { Person, Place } from '../data/types'
import { categoryColour, MapMarker } from './MapMarker'
import { timeAgo } from '../state'
import { Avatar, AvatarStack, IconButton } from './ui'

/*
  The town, drawn from OpenStreetMap data that ships with the app. Units are metres from the
  centre of town. No map server is contacted, so nobody else learns where you are looking.
*/
interface View { x: number; y: number; z: number }
const map = town.map
const HOME: View = { ...town.home, z: 0.27 }
const BOX = { x: -3300, y: -2300, w: 6200, h: 4700 }
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const settle = (v: View): View => ({ x: clamp(v.x, -2100, 1800), y: clamp(v.y, -1700, 1100), z: clamp(v.z, 0.12, 1.6) })

/* Every building keeps its own roof colour, so streets look like streets and not like a plan. */
const roofs = ['', '', '', '', '', '']
for (const [i, d] of (map.building.match(/M[^M]+/g) ?? []).entries()) roofs[(i * 5 + d.length) % 6] += d

/** Drawn once, then reused everywhere the map appears. */
export function TownArt() {
  const line = (d: string, stroke: string, strokeWidth: number, more = {}) => <path d={d} fill="none" stroke={`var(--role-map-${stroke})`} strokeWidth={strokeWidth} strokeLinejoin="round" strokeLinecap="round" {...more} />
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true">
      <symbol id="town" viewBox={`${BOX.x} ${BOX.y} ${BOX.w} ${BOX.h}`}>
        <rect x={BOX.x} y={BOX.y} width={BOX.w} height={BOX.h} fill="var(--role-map-field-a)" />
        {Array.from({ length: 48 }, (_, i) => <rect key={i} x={BOX.x + (i % 8) * 805 + 6} y={BOX.y + Math.floor(i / 8) * 805 + 6} width="793" height="793" fill={`var(--role-map-field-${'abcdaecbd'[(i * 4 + Math.floor(i / 8)) % 9]})`} />)}
        <path d={map.street + map.service} fill="none" stroke="var(--role-map-land)" strokeWidth="190" strokeLinejoin="round" strokeLinecap="round" />
        <path d={map.wood} fill="var(--role-map-tree)" opacity=".7" />
        <path d={map.park} fill="var(--role-map-park)" />
        <path d={map.campus} fill="var(--role-map-tree)" opacity=".55" />
        <path d={map.park} fill="none" stroke="var(--role-map-tree)" strokeWidth="5" />
        {line(map.stream, 'water', 9)}
        <path d={map.water} fill="var(--role-map-water)" stroke="var(--role-map-shore)" strokeWidth="8" />
        {roofs.map((d, i) => <path key={i} d={d} fill={`var(--role-map-roof-${i})`} stroke="var(--role-map-eave)" strokeWidth="1.5" />)}
        {line(map.trail, 'trail', 6, { strokeDasharray: '12 10' })}
        {line(map.service, 'road', 6)}
        {line(map.street, 'casing', 17)}{line(map.street, 'road', 13)}
        {line(map.main, 'casing', 29)}{line(map.main, 'main', 23)}
        {line(map.rail, 'rail', 4)}{line(map.rail, 'rail', 14, { strokeDasharray: '3 16', strokeLinecap: 'butt' })}
      </symbol>
    </svg>
  )
}

const Town = ({ scale }: { scale: number }) => <svg width={BOX.w * scale} height={BOX.h * scale} className="block" aria-hidden="true"><use href="#town" width={BOX.w * scale} height={BOX.h * scale} /></svg>

interface Group { key: string; x: number; y: number; places: Place[] }
const MAX = 1.6
const APART = 58

/* Merges the closest pair again and again until every marker has room for a thumb. The chosen place always stands alone. */
function cluster(places: Place[], scale: number, alone: string | null): Group[] {
  const groups: Group[] = places.map((p) => ({ key: p.id, x: p.x, y: p.y, places: [p] }))
  for (;;) {
    let best: [number, number] | null = null
    let near = APART / scale
    for (let i = 0; i < groups.length; i += 1) for (let j = i + 1; j < groups.length; j += 1) {
      const a = groups[i]!
      const b = groups[j]!
      if (a.key === alone || b.key === alone) continue
      const d = Math.hypot(a.x - b.x, a.y - b.y)
      if (d < near) { near = d; best = [i, j] }
    }
    if (!best) return groups
    const a = groups[best[0]]!
    const b = groups[best[1]]!
    const all = [...a.places, ...b.places]
    groups[best[0]] = { key: all.map((p) => p.id).join('+'), x: all.reduce((n, p) => n + p.x, 0) / all.length, y: all.reduce((n, p) => n + p.y, 0) / all.length, places: all }
    groups.splice(best[1], 1)
  }
}

/** The ring around a cluster shows what kinds of place are inside it. */
function ring(places: Place[]) {
  const order = [...places].sort((a, b) => a.category.localeCompare(b.category))
  return `conic-gradient(${order.map((p, i) => `${categoryColour(p.category)} ${(i / order.length) * 360}deg ${((i + 1) / order.length) * 360}deg`).join(', ')})`
}

type Rect = [number, number, number, number]
const hit = (a: Rect, b: Rect) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]

export function TownMap({ places: all, peopleAt, selected, onSelect, bottomInset, here, onLocate, sharing }: { sharing: { who: Person; at: string; x: number; y: number }[]; places: Place[]; peopleAt: (id: string) => Person[]; selected: string | null; onSelect: (id: string | null) => void; bottomInset: number; here: { x: number; y: number } | null; onLocate: () => void }) {
  /* Places out in the county are in the lists, but this map only covers the town. */
  const places = useMemo(() => all.filter((p) => !p.rural), [all])
  const box = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 390, h: 500 })
  const [view, setView] = useState<View>(() => { const p = places.find((q) => q.id === selected); return p ? { x: p.x, y: p.y, z: 0.7 } : HOME })
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const moved = useRef(false)
  const frame = useRef(0)

  useEffect(() => {
    const el = box.current
    if (!el) return
    const watcher = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }))
    watcher.observe(el)
    return () => {
      watcher.disconnect()
      cancelAnimationFrame(frame.current)
    }
  }, [])

  const glide = (to: Partial<View>) => {
    cancelAnimationFrame(frame.current)
    const from = view
    const end = settle({ ...from, ...to })
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return setView(end)
    const start = performance.now()
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / 320)
      const e = 1 - (1 - t) ** 3
      setView({ x: from.x + (end.x - from.x) * e, y: from.y + (end.y - from.y) * e, z: from.z + (end.z - from.z) * e })
      if (t < 1) frame.current = requestAnimationFrame(step)
    }
    frame.current = requestAnimationFrame(step)
  }
  useEffect(() => { if (here) glide({ ...here, z: 0.5 }) }, [here]) // eslint-disable-line

  const scale = view.z
  const cx = size.w / 2
  const cy = Math.max(120, (size.h - bottomInset) / 2 + 20)
  const screen = (x: number, y: number) => ({ left: (x - view.x) * scale + cx, top: (y - view.y) * scale + cy })
  const origin = screen(BOX.x, BOX.y)
  /* Regrouping in small steps keeps markers steady while you pinch. */
  const step = Math.exp(Math.round(Math.log(scale) / 0.08) * 0.08)
  const [fanned, setFanned] = useState<string | null>(null)
  const groups = useMemo(() => cluster(places, step, selected), [places, step, selected])

  /* Names appear only where they don't cover a marker or another name. */
  const taken: Rect[] = groups.map((g) => { const p = screen(g.x, g.y); return [p.left - 24, p.top - 50, p.left + 24, p.top + 2] })
  const named = new Set<string>()
  if (scale > 0.36) {
    for (const g of [...groups].sort((a, b) => Number(peopleAt(b.places[0]!.id).length > 0) - Number(peopleAt(a.places[0]!.id).length > 0))) {
      const [p] = g.places
      if (g.places.length > 1 || !p || p.id === selected) continue
      const at = screen(g.x, g.y)
      const w = Math.min(112, p.name.length * 7 + 8)
      const lines = Math.ceil((p.name.length * 7) / 104)
      const r: Rect = [at.left - w / 2, at.top + 3, at.left + w / 2, at.top + 6 + lines * 17]
      if (taken.some((t) => hit(t, r))) continue
      taken.push(r)
      named.add(p.id)
    }
  }
  const labels = scale < 0.3 ? [] : (map.labels as [string, number, number, number][]).filter(([name, x, y, deg]) => {
    const p = screen(x, y)
    if (p.left < -40 || p.left > size.w + 40 || p.top < 0 || p.top > size.h) return false
    const long = name.length * 3.4
    const up = Math.abs(Math.sin((deg * Math.PI) / 180))
    const r: Rect = [p.left - long * (1 - up) - 6, p.top - long * up - 6, p.left + long * (1 - up) + 6, p.top + long * up + 6]
    if (taken.some((t) => hit(t, r))) return false
    taken.push(r)
    return true
  })
  const openCluster = (g: Group) => {
    const wide = Math.max(...g.places.map((p) => Math.abs(p.x - g.x)), 1)
    const tall = Math.max(...g.places.map((p) => Math.abs(p.y - g.y)), 1)
    const fit = Math.min((size.w / 2 - 60) / wide, ((size.h - bottomInset) / 2 - 80) / tall, MAX)
    if (view.z > MAX * 0.94) setFanned(fanned === g.key ? null : g.key)
    else glide({ x: g.x, y: g.y, z: Math.max(fit, Math.min(MAX, view.z * 1.6)) })
  }

  const move = (e: PointerEvent<HTMLDivElement>) => {
    const all = pointers.current
    const last = all.get(e.pointerId)
    if (!last) return
    const other = [...all].find(([id]) => id !== e.pointerId)?.[1]
    const now = { x: e.clientX, y: e.clientY }
    all.set(e.pointerId, now)
    if (Math.hypot(now.x - last.x, now.y - last.y) > 2) moved.current = true
    if (other) {
      const before = Math.hypot(last.x - other.x, last.y - other.y)
      const after = Math.hypot(now.x - other.x, now.y - other.y)
      if (before > 0) setView((v) => settle({ ...v, z: (v.z * after) / before }))
    } else setView((v) => settle({ ...v, x: v.x - (now.x - last.x) / scale, y: v.y - (now.y - last.y) / scale }))
  }

  return (
    <div ref={box} role="region" aria-label={`Map of ${town.name}`} className="absolute inset-0 overflow-hidden bg-map-land">
      <div
        className="absolute inset-0 cursor-grab touch-none active:cursor-grabbing"
        onPointerDown={(e: PointerEvent<HTMLDivElement>) => {
          cancelAnimationFrame(frame.current)
          e.currentTarget.setPointerCapture(e.pointerId)
          if (!pointers.current.size) moved.current = false
          pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
        }}
        onPointerMove={move}
        onPointerUp={(e: PointerEvent<HTMLDivElement>) => {
          pointers.current.delete(e.pointerId)
          if (!moved.current) { onSelect(null); setFanned(null) }
        }}
        onPointerCancel={(e: PointerEvent<HTMLDivElement>) => { pointers.current.delete(e.pointerId) }}
        onWheel={(e: WheelEvent) => setView((v) => settle({ ...v, z: v.z * (e.deltaY < 0 ? 1.12 : 1 / 1.12) }))}
      >
        <div className="size-0" style={{ transform: `translate(${origin.left}px, ${origin.top}px)` }}><Town scale={scale} /></div>
      </div>

      {labels.map(([name, x, y, deg]) => { const at = screen(x, y); return <span key={name} aria-hidden="true" className="street-label pointer-events-none absolute text-[0.6875rem] font-semibold whitespace-nowrap" style={{ left: at.left, top: at.top, transform: `translate(-50%, -50%) rotate(${deg}deg)` }}>{name}</span> })}
      {here && <span role="img" aria-label="You are here" className="pointer-events-none absolute z-3 size-6 -translate-1/2 rounded-full border-4 border-surface bg-accent shadow-float" style={screen(here.x, here.y)} />}

      {sharing.map((s) => <span key={s.who.id} role="img" aria-label={`${s.who.name ?? 'A friend'} shared their location, ${timeAgo(s.at)}`} className="pointer-events-none absolute z-3 flex -translate-1/2 flex-col items-center" style={screen(s.x, s.y)}><span className="rounded-full border-3 border-accent shadow-float"><Avatar person={s.who} size={40} ring={false} /></span><span className="mt-0.5 rounded bg-brand px-1.5 text-[0.6875rem] font-semibold whitespace-nowrap text-on-brand">{timeAgo(s.at)}</span></span>)}

      {groups.flatMap((g): { p: Place | null; at: { left: number; top: number }; g: Group | null }[] => {
        const at = screen(g.x, g.y)
        if (at.left < -60 || at.left > size.w + 60 || at.top < -60 || at.top > size.h + 60) return []
        if (g.places.length === 1) return [{ p: g.places[0]!, at, g: null }]
        /* Neighbours that touch even at full zoom fan out around their shared spot. */
        if (fanned === g.key && view.z > MAX * 0.94) return g.places.map((p, i) => { const a = (i / g.places.length) * Math.PI * 2 - Math.PI; const far = Math.max(60, g.places.length * 13); return { p, at: { left: at.left + Math.cos(a) * far, top: at.top + 10 + Math.sin(a) * far }, g: null } })
        return [{ p: null, at, g }]
      }).map(({ p, at, g }) => {
        if (g) {
          const people = [...new Set(g.places.flatMap((q) => peopleAt(q.id)))]
          return (
            <button key={g.key} type="button" aria-label={`${g.places.length} places here: ${g.places.map((q) => q.name).join(', ')}. ${view.z > MAX * 0.94 ? 'Spread out' : 'Zoom in'}`} onClick={() => openCluster(g)} className="absolute z-2 grid size-13 place-items-center rounded-full p-1 shadow-float" style={{ left: at.left - 26, top: at.top - 48, background: ring(g.places) }}>
              <span className="grid size-full place-items-center rounded-full bg-surface text-title font-extrabold text-brand">{g.places.length}</span>
              {people.length > 0 && <span className="absolute -top-3 left-8"><AvatarStack people={people} size={26} max={2} /></span>}
            </button>
          )
        }
        if (!p) return null
        const people = peopleAt(p.id)
        const on = p.id === selected
        const who = people.map((x) => x.name).join(', ')
        return (
          <button key={p.id} type="button" aria-pressed={on} onClick={() => { onSelect(p.id); glide({ x: p.x, y: p.y, z: Math.max(view.z, 0.7) }) }} aria-label={who ? `${p.name}. Checked in recently: ${who}` : p.name} className={`pointer-events-none absolute flex w-28 flex-col items-center rounded-control transition-opacity ${selected && !on ? 'opacity-60' : ''}`} style={{ left: at.left - 56, top: at.top - 50, zIndex: on ? 5 : people.length ? 4 : 3 }}>
            {on && <span aria-hidden="true" className="marker-halo absolute -top-1 size-14 rounded-full bg-accent" />}
            <span className={`pointer-events-auto relative origin-bottom ${on ? 'marker-pop scale-130' : ''}`}>
              <MapMarker category={p.category} selected={on} />
              {people.length > 0 && <span className="absolute -top-2.5 left-8"><AvatarStack people={people} size={30} max={3} /></span>}
            </span>
            {on ? <span className="mt-1.5 rounded-control bg-brand px-2 py-1 text-center text-small leading-tight font-bold text-balance text-on-brand shadow-float">{p.name}</span> : named.has(p.id) && <span className="map-label pointer-events-auto mt-1 text-center text-small leading-tight font-bold text-balance text-text">{p.name}</span>}
          </button>
        )
      })}

      <div className="absolute right-3 z-10 flex flex-col overflow-hidden rounded-control bg-surface text-brand shadow-float transition-[bottom] duration-200" style={{ bottom: bottomInset + 12 }}>
        <IconButton icon="plus" label="Zoom in" className="rounded-none" onClick={() => glide({ z: view.z * 1.6 })} />
        <IconButton icon="minus" label="Zoom out" onClick={() => glide({ z: view.z / 1.6 })} className="rounded-none border-y border-line" />
        <IconButton icon="recentre" label="Find me on the map" className="rounded-none" onClick={onLocate} />
      </div>
      <p className="absolute left-3 z-10 rounded bg-surface px-2 py-1 text-[0.6875rem] text-muted transition-[bottom] duration-200" style={{ bottom: bottomInset + 12 }}><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="pointer-events-auto underline">© OpenStreetMap contributors</a></p>
    </div>
  )
}

/** A still picture of the map, for covers, place pages and the passport. */
export function MiniMap({ places, centre, zoom, label }: { places: Place[]; centre: { x: number; y: number }; zoom: number; label: string }) {
  return (
    <span role={label ? 'img' : undefined} aria-label={label || undefined} aria-hidden={label ? undefined : true} className="relative block size-full overflow-hidden bg-map-land">
      <span className="absolute top-1/2 left-1/2 block size-0">
        <span className="block size-0" style={{ transform: `translate(${(BOX.x - centre.x) * zoom}px, ${(BOX.y - centre.y) * zoom}px)` }}><Town scale={zoom} /></span>
        {places.map((p) => <span key={p.id} className="absolute" style={{ left: (p.x - centre.x) * zoom - 24, top: (p.y - centre.y) * zoom - 50 }}><MapMarker category={p.category} /></span>)}
      </span>
    </span>
  )
}
