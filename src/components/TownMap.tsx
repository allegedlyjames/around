import { useEffect, useRef, useState } from 'react'
import type { PointerEvent, WheelEvent } from 'react'
import type { Person, Place } from '../data/types'
import { PlaceRing } from './PlaceRing'
import { IconButton } from './ui'

interface View { x: number; y: number; z: number }
const HOME: View = { x: 500, y: 455, z: 1 }
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const settle = (v: View): View => ({ x: clamp(v.x, 100, 900), y: clamp(v.y, 100, 900), z: clamp(v.z, 0.7, 2.4) })

/* A drawn, invented town. Phase 7 swaps this for Leaflet and OpenStreetMap;
   the markers and everything around the map stay the same. */
function Town() {
  const streets = [180, 260, 340, 420, 500, 580, 660, 740, 820]
  return (
    <svg viewBox="-500 -500 2000 2000" width="2000" height="2000" aria-hidden="true" className="block">
      <rect x="-500" y="-500" width="2000" height="2000" fill="var(--role-map-land)" />
      <g transform="rotate(-8 500 500)">
        <rect x="180" y="180" width="640" height="640" fill="var(--role-map-block)" />
        <g stroke="var(--role-map-road)" strokeWidth="9" fill="none">
          {streets.map((s) => <path key={s} d={`M${s} 140V860M140 ${s}H860`} />)}
        </g>
        <path d="M-600 500H1600M500 -600V1600" stroke="var(--role-map-road)" strokeWidth="20" />
      </g>
      <path d="M130 455q70-25 140 0l12 118q-80 32-150 8z" fill="var(--role-map-park)" />
      <path d="M585 215q115-45 205 25 45 95-20 165-95 55-190 5-55-100 5-195z" fill="var(--role-map-park)" />
      <path d="M625 262q60-34 112 8 26 58-22 92-62 22-98-20-18-46 8-80z" fill="var(--role-map-water)" />
      <path d="M735 300C860 250 900 90 1040 40S1300-60 1500-160" stroke="var(--role-map-water)" strokeWidth="16" fill="none" strokeLinecap="round" />
      <path d="M-500 380C0 560 200 720 470 760s600 40 1030 330" stroke="var(--role-map-road)" strokeWidth="12" fill="none" />
      <path d="M-500 380C0 560 200 720 470 760s600 40 1030 330" stroke="var(--role-map-rail)" strokeWidth="4" strokeDasharray="14 8" fill="none" />
    </svg>
  )
}

export function TownMap({ places, peopleAt, onOpen, bottomInset }: { places: Place[]; peopleAt: (id: string) => Person[]; onOpen: (id: string) => void; bottomInset: number }) {
  const box = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 390, h: 500 })
  const [view, setView] = useState<View>(HOME)
  const pointers = useRef(new Map<number, { x: number; y: number }>())

  useEffect(() => {
    const el = box.current
    if (!el) return
    const watcher = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }))
    watcher.observe(el)
    return () => watcher.disconnect()
  }, [])

  const scale = view.z * clamp(size.w / 560, 0.68, 1.15)
  const cx = size.w / 2
  const cy = (size.h - bottomInset) / 2
  const screen = (x: number, y: number) => ({ left: (x - view.x) * scale + cx, top: (y - view.y) * scale + cy })
  const origin = screen(-500, -500)

  const move = (e: PointerEvent<HTMLDivElement>) => {
    const all = pointers.current
    const last = all.get(e.pointerId)
    if (!last) return
    const other = [...all].find(([id]) => id !== e.pointerId)?.[1]
    const now = { x: e.clientX, y: e.clientY }
    all.set(e.pointerId, now)
    if (other) {
      const before = Math.hypot(last.x - other.x, last.y - other.y)
      const after = Math.hypot(now.x - other.x, now.y - other.y)
      if (before > 0) setView((v) => settle({ ...v, z: (v.z * after) / before }))
    } else {
      setView((v) => settle({ ...v, x: v.x - (now.x - last.x) / scale, y: v.y - (now.y - last.y) / scale }))
    }
  }
  const drop = (e: PointerEvent<HTMLDivElement>) => { pointers.current.delete(e.pointerId) }
  const zoom = (by: number) => setView((v) => settle({ ...v, z: v.z * by }))

  return (
    <div ref={box} role="region" aria-label="Sample map" className="absolute inset-0 overflow-hidden bg-map-land">
      <div
        className="absolute inset-0 cursor-grab touch-none active:cursor-grabbing"
        onPointerDown={(e: PointerEvent<HTMLDivElement>) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
        }}
        onPointerMove={move}
        onPointerUp={drop}
        onPointerCancel={drop}
        onWheel={(e: WheelEvent) => zoom(e.deltaY < 0 ? 1.1 : 1 / 1.1)}
      >
        <div style={{ transform: `translate(${origin.left}px, ${origin.top}px) scale(${scale})`, transformOrigin: '0 0' }}>
          <Town />
        </div>
      </div>

      {places.map((p) => {
        const people = peopleAt(p.id)
        const ring = people.length ? 54 : 44
        const at = screen(p.x, p.y)
        const who = people.map((x) => x.name).join(', ')
        return (
          <button key={p.id} type="button" onClick={() => onOpen(p.id)} aria-label={who ? `${p.name}. Checked in recently: ${who}` : p.name} className="absolute flex w-28 flex-col items-center gap-1 rounded-control" style={{ left: at.left - 56, top: at.top - ring / 2, zIndex: people.length ? 2 : 1 }}>
            <PlaceRing place={p} people={people} size={ring} />
            {(people.length > 0 || view.z > 1.3) && <span className="map-label text-center text-small leading-tight font-bold text-balance text-text">{p.name}</span>}
          </button>
        )
      })}

      <div className="absolute right-3 z-10 flex flex-col overflow-hidden rounded-control bg-surface text-brand shadow-float" style={{ bottom: bottomInset + 12 }}>
        <IconButton icon="plus" label="Zoom in" className="rounded-none" onClick={() => zoom(1.3)} />
        <IconButton icon="minus" label="Zoom out" onClick={() => zoom(1 / 1.3)} className="rounded-none border-y border-line" />
        <IconButton icon="recentre" label="Recentre the map" onClick={() => setView(HOME)} />
      </div>
      <p className="absolute left-3 z-10 rounded bg-surface px-2 py-1 text-small text-muted" style={{ bottom: bottomInset + 12 }}>Sample town, not a real map</p>
    </div>
  )
}
