import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { badges, previewProgress } from './data/badges'
import type { Progress } from './data/badges'
import { looks } from './data/looks'
import { friends as sampleFriends, places, requester, sampleCheckIns, sampleReviews, YOU } from './data/sample'
import type { Audience, BadgeDefinition, CheckIn, Person, Place } from './data/types'

/*
  Preview state. Your own check-ins, likes and profile are kept in this browser only.
  They earn nothing: points, badges and cooldowns belong to the server.
*/
const KEY = 'around.preview.v1'
export const REPEAT_MINUTES = 60
const RECENT_MINUTES = 180
export const NAME_MAX = 24
export const BIO_MAX = 80

export interface Profile { name: string; bio: string; look: number }

interface Saved {
  checkIns: CheckIn[]
  saved: string[]
  liked: string[]
  request: 'pending' | 'accepted' | 'declined'
  profile: Profile
  welcomed: boolean
}

const blank: Saved = { checkIns: [], saved: [], liked: [], request: 'pending', profile: { name: '', bio: '', look: 6 }, welcomed: false }
const placeMap = new Map(places.map((p) => [p.id, p]))
export const placeById = (id: string): Place | undefined => placeMap.get(id)

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '')
const ids = (v: unknown) => (Array.isArray(v) ? v.filter((s): s is string => typeof s === 'string') : [])

function isCheckIn(v: unknown): v is CheckIn {
  if (typeof v !== 'object' || v === null) return false
  const c = v as Record<string, unknown>
  return typeof c.id === 'string' && c.personId === YOU && typeof c.placeId === 'string' && placeMap.has(c.placeId) && typeof c.at === 'string' && !Number.isNaN(Date.parse(c.at)) && (c.audience === 'friends' || c.audience === 'private') && (c.caption === undefined || typeof c.caption === 'string') && (c.photo === undefined || (typeof c.photo === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(c.photo))) && c.likedBy === undefined && c.comments === undefined && c.photoId === undefined
}

/* Stored data can be edited by anyone with the phone, so check it on the way in. */
function load(): Saved {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Record<string, unknown> | null
    if (typeof raw !== 'object' || raw === null) return blank
    const p = (typeof raw.profile === 'object' && raw.profile !== null ? raw.profile : {}) as Record<string, unknown>
    return {
      checkIns: Array.isArray(raw.checkIns) ? raw.checkIns.filter(isCheckIn) : [],
      saved: ids(raw.saved).filter((s) => placeMap.has(s)),
      liked: ids(raw.liked),
      request: raw.request === 'accepted' || raw.request === 'declined' ? raw.request : 'pending',
      profile: { name: text(p.name, NAME_MAX), bio: text(p.bio, BIO_MAX), look: typeof p.look === 'number' && looks[p.look] ? p.look : 6 },
      welcomed: raw.welcomed === true,
    }
  } catch {
    return blank
  }
}

export const minutesSince = (iso: string) => Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 60_000))
export function timeAgo(iso: string): string {
  const m = minutesSince(iso)
  if (m < 1) return 'just now'
  if (m < 60) return `${m} min ago`
  const h = Math.floor(m / 60)
  if (h < 24) return h === 1 ? '1 hour ago' : `${h} hours ago`
  const d = Math.floor(h / 24)
  if (d < 14) return d === 1 ? 'yesterday' : `${d} days ago`
  return `${Math.floor(d / 7)} weeks ago`
}

/** Averages only the reviews we can show. No reviews means no rating. */
export function ratingOf(placeId: string): { stars: number; count: number } | null {
  const all = sampleReviews.filter((r) => r.placeId === placeId)
  return all.length ? { stars: all.reduce((n, r) => n + r.stars, 0) / all.length, count: all.length } : null
}

interface AppState extends Saved {
  you: Person
  friends: Person[]
  person: (id: string) => Person
  feed: CheckIn[]
  peopleAt: (placeId: string) => Person[]
  progress: (badge: BadgeDefinition) => Progress
  checkIn: (entry: { placeId: string; audience: Audience; caption: string; photo?: string }) => BadgeDefinition[]
  removeCheckIn: (id: string) => void
  clearAll: () => void
  toggleSaved: (placeId: string) => void
  toggleLike: (checkInId: string) => void
  answerRequest: (answer: 'accepted' | 'declined') => void
  setProfile: (p: Profile) => void
  setWelcomed: (v: boolean) => void
  toast: string | null
  say: (message: string) => void
}

const Ctx = createContext<AppState | null>(null)
const flip = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id])

const hadCompany = (c: CheckIn) =>
  sampleCheckIns.some((s) => s.placeId === c.placeId && s.personId !== requester.id && Date.parse(c.at) >= Date.parse(s.at) && Date.parse(c.at) - Date.parse(s.at) < RECENT_MINUTES * 60_000)
const progressFor = (badge: BadgeDefinition, mine: CheckIn[]) => previewProgress(badge, mine, placeById, hadCompany)

export function AppProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Saved>(load)
  const [toast, setToast] = useState<string | null>(null)
  const timer = useRef(0)

  const say = (message: string) => {
    setToast(message)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setToast(null), 3200)
  }

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(data))
    } catch {
      setToast("This phone's storage is full or blocked, so changes last until you close around.")
    }
  }, [data])

  const you: Person = useMemo(() => ({ id: YOU, name: data.profile.name || 'You', bio: data.profile.bio, look: looks[data.profile.look], favourites: data.saved, badges: [] }), [data.profile, data.saved])
  const friends = useMemo(() => (data.request === 'accepted' ? [...sampleFriends, requester] : sampleFriends), [data.request])
  const people = useMemo(() => new Map([...friends, requester, you].map((p) => [p.id, p])), [friends, you])
  const person = (id: string) => people.get(id) ?? you

  const feed = useMemo(() => {
    const visible = new Set(friends.map((f) => f.id))
    return [...data.checkIns, ...sampleCheckIns.filter((c) => visible.has(c.personId))].sort((a, b) => b.at.localeCompare(a.at))
  }, [data.checkIns, friends])

  /* "There" means a check-in within three hours. It is never a live position. */
  const recent = useMemo(() => {
    const map = new Map<string, Person[]>()
    for (const c of feed) {
      const who = people.get(c.personId)
      if (!who || minutesSince(c.at) >= RECENT_MINUTES) continue
      const list = map.get(c.placeId) ?? []
      if (!list.includes(who)) map.set(c.placeId, [...list, who])
    }
    return map
  }, [feed, people])

  const value: AppState = {
    ...data,
    you,
    friends,
    person,
    feed,
    toast,
    say,
    peopleAt: (id) => recent.get(id) ?? [],
    progress: (badge) => progressFor(badge, data.checkIns),
    checkIn: ({ placeId, audience, caption, photo }) => {
      const words = caption.trim()
      const entry: CheckIn = { id: `${Date.now()}-${placeId}`, personId: YOU, placeId, at: new Date().toISOString(), audience, ...(words ? { caption: words } : {}), ...(photo ? { photo } : {}) }
      const after = [entry, ...data.checkIns]
      setData((d) => ({ ...d, checkIns: [entry, ...d.checkIns] }))
      return badges.filter((b) => !progressFor(b, data.checkIns).unlockedAt && progressFor(b, after).unlockedAt)
    },
    removeCheckIn: (id) => setData((d) => ({ ...d, checkIns: d.checkIns.filter((c) => c.id !== id) })),
    clearAll: () => setData((d) => ({ ...blank, welcomed: d.welcomed })),
    toggleSaved: (id) => setData((d) => ({ ...d, saved: flip(d.saved, id) })),
    toggleLike: (id) => setData((d) => ({ ...d, liked: flip(d.liked, id) })),
    answerRequest: (request) => setData((d) => ({ ...d, request })),
    setProfile: (profile) => setData((d) => ({ ...d, profile })),
    setWelcomed: (welcomed) => setData((d) => ({ ...d, welcomed })),
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useApp(): AppState {
  const v = useContext(Ctx)
  if (!v) throw new Error('useApp must be used inside AppProvider')
  return v
}
