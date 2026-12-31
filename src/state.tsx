import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { friends, places, sampleCheckIns, YOU } from './data/sample'
import type { Audience, CheckIn, Person, Place } from './data/types'

/*
  Phase 1 preview state. Your own check-ins are kept in this browser only.
  They earn nothing: points, badges and cooldowns belong to the server.
*/
const KEY = 'around.preview.v1'
export const REPEAT_MINUTES = 60

interface Saved {
  checkIns: CheckIn[]
  saved: string[]
  welcomed: boolean
}

const blank: Saved = { checkIns: [], saved: [], welcomed: false }
const placeIds = new Set(places.map((p) => p.id))

function isCheckIn(v: unknown): v is CheckIn {
  if (typeof v !== 'object' || v === null) return false
  const c = v as Record<string, unknown>
  return typeof c.id === 'string' && c.personId === YOU && typeof c.placeId === 'string' && placeIds.has(c.placeId) && typeof c.at === 'string' && !Number.isNaN(Date.parse(c.at)) && (c.audience === 'friends' || c.audience === 'private') && (c.caption === undefined || typeof c.caption === 'string')
}

/* Stored data can be edited by anyone with the phone, so check it on the way in. */
function load(): Saved {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Record<keyof Saved, unknown>> | null
    if (!raw) return blank
    return {
      checkIns: Array.isArray(raw.checkIns) ? raw.checkIns.filter(isCheckIn) : [],
      saved: Array.isArray(raw.saved) ? raw.saved.filter((s): s is string => typeof s === 'string' && placeIds.has(s)) : [],
      welcomed: raw.welcomed === true,
    }
  } catch {
    return blank
  }
}

export const you: Person = { id: YOU, name: 'You', tone: 'sky' }
const people = new Map([...friends, you].map((p) => [p.id, p]))
const placeMap = new Map(places.map((p) => [p.id, p]))
export const personById = (id: string): Person => people.get(id) ?? you
export const placeById = (id: string): Place | undefined => placeMap.get(id)

export const minutesSince = (iso: string) => Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 60_000))
export function timeAgo(iso: string): string {
  const m = minutesSince(iso)
  if (m < 1) return 'just now'
  if (m < 60) return `${m} min ago`
  const h = Math.floor(m / 60)
  if (h < 24) return h === 1 ? '1 hour ago' : `${h} hours ago`
  const d = Math.floor(h / 24)
  return d === 1 ? 'yesterday' : `${d} days ago`
}

interface AppState extends Saved {
  feed: CheckIn[]
  peopleAt: (placeId: string) => Person[]
  checkIn: (placeId: string, audience: Audience, caption: string) => void
  removeCheckIn: (id: string) => void
  clearAll: () => void
  toggleSaved: (placeId: string) => void
  setWelcomed: (v: boolean) => void
  openPlace: (placeId: string | null) => void
  openPlaceId: string | null
}

const Ctx = createContext<AppState | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Saved>(load)
  const [openPlaceId, openPlace] = useState<string | null>(null)

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(data))
    } catch {
      /* Storage can be blocked. The preview still works until it is closed. */
    }
  }, [data])

  const feed = useMemo(() => [...data.checkIns, ...sampleCheckIns].sort((a, b) => b.at.localeCompare(a.at)), [data.checkIns])

  /* "There" means a check-in within three hours. It is never a live position. */
  const peopleAt = useCallback(
    (placeId: string) => {
      const ids = new Set(feed.filter((c) => c.placeId === placeId && minutesSince(c.at) < 180).map((c) => c.personId))
      return [...ids].map(personById)
    },
    [feed],
  )

  const value: AppState = {
    ...data,
    feed,
    peopleAt,
    openPlace,
    openPlaceId,
    checkIn: (placeId, audience, caption) => {
      const text = caption.trim()
      const entry: CheckIn = { id: `${Date.now()}-${placeId}`, personId: YOU, placeId, at: new Date().toISOString(), audience, ...(text ? { caption: text } : {}) }
      setData((d) => ({ ...d, checkIns: [entry, ...d.checkIns] }))
    },
    removeCheckIn: (id) => setData((d) => ({ ...d, checkIns: d.checkIns.filter((c) => c.id !== id) })),
    clearAll: () => setData((d) => ({ ...d, checkIns: [], saved: [] })),
    toggleSaved: (id) => setData((d) => ({ ...d, saved: d.saved.includes(id) ? d.saved.filter((s) => s !== id) : [...d.saved, id] })),
    setWelcomed: (welcomed) => setData((d) => ({ ...d, welcomed })),
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useApp(): AppState {
  const v = useContext(Ctx)
  if (!v) throw new Error('useApp must be used inside AppProvider')
  return v
}
