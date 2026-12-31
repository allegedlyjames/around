import { memo, useEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent, WheelEvent } from 'react'
import type { Person, Place } from '../data/types'
import { MapMarker } from './MapMarker'
import { AvatarStack, IconButton } from './ui'

interface View { x: number; y: number; z: number }
const HOME: View = { x: 500, y: 470, z: 1 }
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const settle = (v: View): View => ({ x: clamp(v.x, 60, 940), y: clamp(v.y, 60, 940), z: clamp(v.z, 0.55, 2.6) })

/* A repeatable shuffle, so the town looks the same every time it is drawn. */
function shuffle(seed: number) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
}

const streets = [180, 260, 340, 420, 500, 580, 660, 740, 820]
const buildings = (() => {
  const next = shuffle(42)
  const out: { x: number; y: number; w: number; h: number; roof: boolean }[] = []
  for (const x of streets.slice(0, -1)) for (const y of streets.slice(0, -1)) {
    const centre = Math.hypot(x - 460, y - 460) < 150
    for (let row = 0; row < 2; row++) {
      let at = x + 10
      while (at < x + 62) {
        const w = (centre ? 15 : 9) + next() * 9
        const h = (centre ? 18 : 11) + next() * 8
        if (next() > (centre ? 0.08 : 0.26) && at + w < x + 71) out.push({ x: at, y: row ? y + 70 - h : y + 10, w, h, roof: next() > 0.55 })
        at += w + 4 + next() * 5
      }
    }
  }
  return out
})()
const trees = (() => {
  const next = shuffle(7)
  const spots: [number, number, number][] = []
  const scatter = (n: number, cx: number, cy: number, rx: number, ry: number, hole = 0) => {
    while (n > 0) {
      const a = next() * Math.PI * 2
      const r = Math.sqrt(next())
      if (r < hole) continue
      spots.push([cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r, 5 + next() * 5])
      n -= 1
    }
  }
  scatter(46, 682, 306, 108, 92, 0.72)
  scatter(22, 203, 515, 66, 58, 0.35)
  scatter(60, 1080, 120, 230, 160)
  scatter(50, -40, 860, 200, 130)
  return spots
})()

/* A drawn, invented town. Phase 7 swaps this for Leaflet and OpenStreetMap; the markers,
   clusters and everything around the map stay the same. */
export const Town = memo(function Town() {
  return (
    <svg viewBox="-500 -500 2000 2000" width="2000" height="2000" aria-hidden="true" className="block">
      <rect x="-500" y="-500" width="2000" height="2000" fill="var(--role-map-field-a)" />
      <g transform="rotate(-8 500 500)">
        {Array.from({ length: 49 }, (_, i) => {
          const c = i % 7
          const r = Math.floor(i / 7)
          return <rect key={i} x={-700 + c * 340 + 4} y={-700 + r * 340 + 4} width="332" height="332" fill={`var(--role-map-field-${'abcbcab'[(c * 3 + r * 2) % 7]})`} />
        })}
        <rect x="136" y="136" width="728" height="728" rx="70" fill="var(--role-map-land)" />
        <g>{buildings.map((b, i) => <rect key={i} x={b.x} y={b.y} width={b.w} height={b.h} rx="1.5" fill={b.roof ? 'var(--role-map-roof)' : 'var(--role-map-building)'} />)}</g>
        <g fill="none">
          <g stroke="var(--role-map-casing)" strokeWidth="11">{streets.map((s) => <path key={s} d={`M${s} 150V850M150 ${s}H850`} />)}</g>
          <g stroke="var(--role-map-road)" strokeWidth="8">{streets.map((s) => <path key={s} d={`M${s} 150V850M150 ${s}H850`} />)}</g>
          <path d="M-700 500H1700M500 -700V1700" stroke="var(--role-map-casing)" strokeWidth="22" />
          <path d="M-700 500H1700M500 -700V1700" stroke="var(--role-map-main)" strokeWidth="17" />
        </g>
      </g>
      <path d="M735 300C860 250 900 90 1040 40S1300-60 1500-160" stroke="var(--role-map-shore)" strokeWidth="26" fill="none" strokeLinecap="round" />
      <path d="M130 452q70-25 142 0l12 124q-80 32-152 8z" fill="var(--role-map-park)" />
      <path d="M585 215q115-45 205 25 45 95-20 165-95 55-190 5-55-100 5-195z" fill="var(--role-map-park)" />
      <path d="M735 300C860 250 900 90 1040 40S1300-60 1500-160" stroke="var(--role-map-water)" strokeWidth="15" fill="none" strokeLinecap="round" />
      <path d="M620 258q64-38 122 8 30 60-22 98-66 24-106-20-20-48 6-86z" fill="var(--role-map-shore)" />
      <path d="M632 268q56-30 100 8 22 50-20 80-56 18-90-18-14-40 10-70z" fill="var(--role-map-water)" />
      <path d="M650 300q12-7 24 0t24 0M668 326q9-5 18 0t18 0" stroke="var(--role-map-shore)" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M606 238q75-46 146 8 44 78-14 138-80 44-146-8-34-80 14-138z" fill="none" stroke="var(--role-map-road)" strokeWidth="4" strokeDasharray="7 5" />
      <path d="M126 500q70-14 150 24" fill="none" stroke="var(--role-map-road)" strokeWidth="5" strokeDasharray="7 5" />
      <g fill="var(--role-map-tree)">{trees.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} />)}</g>
      <path d="M-500 380C0 560 200 720 470 760s600 40 1030 330" stroke="var(--role-map-casing)" strokeWidth="13" fill="none" />
      <path d="M-500 380C0 560 200 720 470 760s600 40 1030 330" stroke="var(--role-map-rail)" strokeWidth="3" fill="none" />
      <path d="M-500 380C0 560 200 720 470 760s600 40 1030 330" stroke="var(--role-map-rail)" strokeWidth="10" strokeDasharray="2.5 9" fill="none" />
      <path d="m352 700 84 22-5 18-84-22z" fill="var(--role-map-roof)" stroke="var(--role-map-road)" strokeWidth="3" />
      <g fill="var(--role-map-label)" fontWeight="700" fontSize="19" textAnchor="middle" opacity=".78">
        <text x="352" y="238">Northside</text><text x="556" y="452">Old Town</text><text x="800" y="528">Eastgate</text><text x="245" y="622">Westfield</text><text x="480" y="808">Station Quarter</text>
      </g>
      <g fill="var(--role-map-label)" fontWeight="600" fontSize="11.5" textAnchor="middle">
        <text transform="translate(330 527) rotate(-8)">Mill Street</text><text transform="translate(705 474) rotate(-8)">Mill Street</text>
        <text transform="translate(474 316) rotate(82)">Station Road</text><text transform="translate(536 640) rotate(82)">Station Road</text>
      </g>
    </svg>
  )
})

interface Group { key: string; x: number; y: number; places: Place[] }

/* Markers that would overlap become one numbered cluster. */
function cluster(places: Place[], scale: number, keepApart: string | null): Group[] {
  const groups: Group[] = []
  for (const p of places) {
    const near = p.id === keepApart ? undefined : groups.find((g) => g.key !== keepApart && Math.hypot((g.x - p.x) * scale, (g.y - p.y) * scale) < 66)
    if (near) {
      near.places.push(p)
      near.x = near.places.reduce((n, q) => n + q.x, 0) / near.places.length
      near.y = near.places.reduce((n, q) => n + q.y, 0) / near.places.length
    } else groups.push({ key: p.id, x: p.x, y: p.y, places: [p] })
  }
  return groups
}

export function TownMap({ places, peopleAt, selected, onSelect, bottomInset }: { places: Place[]; peopleAt: (id: string) => Person[]; selected: string | null; onSelect: (id: string | null) => void; bottomInset: number }) {
  const box = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 390, h: 500 })
  const [view, setView] = useState<View>(HOME)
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

  const fit = clamp(size.w / 560, 0.68, 1.15)
  const scale = view.z * fit
  const cx = size.w / 2
  const cy = Math.max(120, (size.h - bottomInset) / 2 + 20)
  const screen = (x: number, y: number) => ({ left: (x - view.x) * scale + cx, top: (y - view.y) * scale + cy })
  const origin = screen(-500, -500)
  const groups = useMemo(() => cluster(places, scale, selected), [places, scale, selected])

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
    } else {
      setView((v) => settle({ ...v, x: v.x - (now.x - last.x) / scale, y: v.y - (now.y - last.y) / scale }))
    }
  }

  return (
    <div ref={box} role="region" aria-label="Sample map" className="absolute inset-0 overflow-hidden bg-map-land">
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
          if (!moved.current) onSelect(null)
        }}
        onPointerCancel={(e: PointerEvent<HTMLDivElement>) => { pointers.current.delete(e.pointerId) }}
        onWheel={(e: WheelEvent) => setView((v) => settle({ ...v, z: v.z * (e.deltaY < 0 ? 1.1 : 1 / 1.1) }))}
      >
        <div className="size-0" style={{ transform: `translate(${origin.left}px, ${origin.top}px) scale(${scale})`, transformOrigin: '0 0' }}>
          <Town />
        </div>
      </div>

      {groups.map((g) => {
        const at = screen(g.x, g.y)
        const [p] = g.places
        if (!p) return null
        if (g.places.length > 1) {
          const people = [...new Set(g.places.flatMap((q) => peopleAt(q.id)))]
          return (
            <button key={g.key} type="button" aria-label={`${g.places.length} places here. Zoom in`} onClick={() => glide({ x: g.x, y: g.y, z: view.z * 1.8 })} className="absolute z-3 grid size-13 place-items-center rounded-control border-3 border-surface bg-brand text-title font-bold text-on-brand shadow-float" style={{ left: at.left - 26, top: at.top - 26 }}>
              {g.places.length}
              {people.length > 0 && <span className="absolute -top-3 left-8"><AvatarStack people={people} size={26} max={2} /></span>}
            </button>
          )
        }
        const people = peopleAt(p.id)
        const on = p.id === selected
        const who = people.map((x) => x.name).join(', ')
        return (
          <button key={p.id} type="button" aria-pressed={on} onClick={() => { onSelect(p.id); glide({ x: p.x, y: p.y }) }} aria-label={who ? `${p.name}. Checked in recently: ${who}` : p.name} className="pointer-events-none absolute flex w-28 flex-col items-center rounded-control" style={{ left: at.left - 56, top: at.top - 50, zIndex: on ? 4 : people.length ? 3 : 2 }}>
            <span className={`pointer-events-auto relative origin-bottom ${on ? 'marker-pop scale-125' : ''}`}>
              <MapMarker category={p.category} selected={on} />
              {people.length > 0 && <span className="absolute -top-2.5 left-8"><AvatarStack people={people} size={30} max={3} /></span>}
            </span>
            {(on || view.z > 1.15 || (people.length > 0 && view.z > 0.85)) && <span className="map-label pointer-events-auto mt-1 text-center text-small leading-tight font-bold text-balance text-text">{p.name}</span>}
          </button>
        )
      })}

      <div className="absolute right-3 z-10 flex flex-col overflow-hidden rounded-control bg-surface text-brand shadow-float transition-[bottom] duration-200" style={{ bottom: bottomInset + 12 }}>
        <IconButton icon="plus" label="Zoom in" className="rounded-none" onClick={() => glide({ z: view.z * 1.4 })} />
        <IconButton icon="minus" label="Zoom out" onClick={() => glide({ z: view.z / 1.4 })} className="rounded-none border-y border-line" />
        <IconButton icon="recentre" label="Recentre the map" className="rounded-none" onClick={() => glide(HOME)} />
      </div>
      <p className="absolute left-3 z-10 rounded bg-surface px-2 py-1 text-small text-muted transition-[bottom] duration-200" style={{ bottom: bottomInset + 12 }}>Sample town, not a real map</p>
    </div>
  )
}

/** A still picture of the map, for place pages and the passport. */
export function MiniMap({ places, centre, zoom = 0.6, label }: { places: Place[]; centre: { x: number; y: number }; zoom?: number; label: string }) {
  return (
    <div role="img" aria-label={label} className="relative size-full overflow-hidden bg-map-land">
      <div className="absolute top-1/2 left-1/2 size-0">
        <div className="size-0" style={{ transform: `translate(${(-500 - centre.x) * zoom}px, ${(-500 - centre.y) * zoom}px) scale(${zoom})`, transformOrigin: '0 0' }}><Town /></div>
        {places.map((p) => <span key={p.id} className="absolute" style={{ left: (p.x - centre.x) * zoom - 24, top: (p.y - centre.y) * zoom - 50 }}><MapMarker category={p.category} /></span>)}
      </div>
    </div>
  )
}
