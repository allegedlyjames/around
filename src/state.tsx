import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { accountsReady, AppError, arrival, forgetSession, hasSession, removePhotos, rpc, shrink, signOut as endSession, upload, visit } from './api'
import { badges, forTown, updateBadges } from './data/badges'
import { updatePlaces } from './data/places'
import { endVisit, openTown, town } from './data/towns'
import type { Audience, BadgeDefinition, CategoryId, CheckIn, Comment, Person } from './data/types'

export const NAME_MAX = 24
export const BIO_MAX = 160
export const RECENT_MINUTES = 180

forTown(town.id)

export type Part = 'about' | 'town' | 'friends' | 'saved' | 'picks' | 'badges' | 'words'
export interface Links { website?: string; instagram?: string; facebook?: string }
export interface PlaceList { id: string; title: string; audience: Audience; places: string[] }
export interface Asked { username: string; at: string; person: Person | null }
export interface Me extends Person { cover: string | null; town: string; discoverable: boolean; shows: Record<Part, Audience>; interests: string[]; favourite_kinds: CategoryId[]; favourite_places: string[]; links: Links; onboarded: boolean; adult: boolean; joined: string; mayor_opt_in: boolean; muted: string[]; moderator: boolean }
export type NoticeKind = 'request' | 'accepted' | 'like' | 'comment' | 'helpful' | 'mayor' | 'correction'
export interface Notice { id: number; kind: NoticeKind; actor: Person | null; place: string | null; at: string; read: boolean }
export interface Spot { id: string; lat: number; lon: number; at: string }
export interface Rating { stars: number; count: number }
interface Row { id: string; user_id: string; place_id: string; audience: Audience; caption: string; created_at: string; photo: string | null; likes: number; liked: boolean; comments: Comment[] }
interface Remote { profile: Me; saved: string[]; friends: Person[]; incoming: Person[]; outgoing: Asked[]; picks: string[]; lists: PlaceList[]; blocked: Person[]; points: number; badges: Record<string, string>; mine: Row[]; theirs: Row[]; notifications: Notice[]; sharing: string | null; nearby: Spot[] }

const toCheckIn = (r: Row): CheckIn => ({ id: r.id, personId: r.user_id, placeId: r.place_id, at: r.created_at, audience: r.audience, caption: r.caption, photo: r.photo, likes: r.likes, liked: r.liked, comments: r.comments })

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

/** For words other people wrote in public: the day, never the time. */
export function dayAgo(iso: string): string {
  const d = Math.max(0, Math.round((new Date().setHours(12, 0, 0, 0) - new Date(iso).setHours(12, 0, 0, 0)) / 86_400_000))
  return d === 0 ? 'today' : d === 1 ? 'yesterday' : d < 14 ? `${d} days ago` : new Date(iso).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
}

interface AppState {
  /** starting: checking for a session. guest: browsing. in: signed in. recovery: choosing a new password. failed: signed in, but the server can't be reached. */
  status: 'starting' | 'guest' | 'in' | 'recovery' | 'failed'
  problem: string
  me: Me | null
  saved: string[]
  friends: Person[]
  incoming: Person[]
  outgoing: Asked[]
  /** Places you recommend. */
  picks: string[]
  lists: PlaceList[]
  blocked: Person[]
  points: number
  earned: Record<string, string>
  checkIns: CheckIn[]
  feed: CheckIn[]
  notices: Notice[]
  unread: number
  /** When your location stops being shared, or null. */
  sharing: string | null
  nearby: Spot[]
  ratings: Record<string, Rating>
  /** Goes up when places or badges change, so screens draw again. */
  version: number
  announcement: string
  loadContent: () => Promise<void>
  loadRatings: () => Promise<void>
  person: (id: string) => Person | undefined
  peopleAt: (placeId: string) => Person[]
  refresh: () => Promise<void>
  /** Runs a change on the server, reloads, and reports any problem. Resolves false if it failed. */
  act: (work: () => Promise<unknown>, done?: string) => Promise<boolean>
  toggleSaved: (placeId: string) => void
  like: (item: CheckIn) => void
  removeCheckIn: (item: CheckIn) => Promise<boolean>
  checkIn: (placeId: string, audience: Audience, caption: string, photo: File | null) => Promise<{ points: number; badges: BadgeDefinition[] }>
  signOut: (everywhere?: boolean) => Promise<void>
  toast: string | null
  say: (message: string) => void
}

interface Content { places: Parameters<typeof updatePlaces>[0]; photos: Parameters<typeof updatePlaces>[1]; badges: Parameters<typeof updateBadges>[0]; announcement: string | null }
const CONTENT = 'around.content'

const Ctx = createContext<AppState | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [remote, setRemote] = useState<Remote | null>(null)
  const [status, setStatus] = useState<AppState['status']>(() => (arrival === 'recovery' ? 'recovery' : hasSession() ? 'starting' : 'guest'))
  const [problem, setProblem] = useState('')
  const [toast, setToast] = useState<string | null>(null)
  const [ratings, setRatings] = useState<Record<string, Rating>>({})
  const timer = useRef(0)
  const fresh = useRef(0)

  const say = useCallback((message: string) => {
    setToast(message)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setToast(null), 4200)
  }, [])

  const leave = useCallback(() => {
    forgetSession()
    setRemote(null)
    setStatus('guest')
  }, [])

  const refresh = useCallback(async () => {
    try {
      const next = await rpc<Remote>('my_state')
      /* The town belongs to the account, so a new phone opens the right one. */
      if (openTown(next.profile.town)) return
      setRemote(next)
      setStatus('in')
      fresh.current = Date.now()
    } catch (e) {
      if (e instanceof AppError && e.message === 'signed-out') return leave()
      setProblem(e instanceof AppError ? e.message : 'Something went wrong. Try again.')
      setStatus((s) => (s === 'in' ? s : 'failed'))
    }
  }, [leave])

  /* Ratings are public. Without them places simply show as not rated. */
  const loadRatings = useCallback(async () => {
    if (accountsReady) await visit<Record<string, Rating>>('ratings').then(setRatings, () => undefined)
  }, [])
  useEffect(() => { void loadRatings() }, [loadRatings])

  /* What the founder changed since this version was built. Kept on the phone so it also works offline. */
  const [version, setVersion] = useState(0)
  const [announcement, setAnnouncement] = useState('')
  const lay = useCallback((c: Content) => {
    updatePlaces(c.places, c.photos)
    updateBadges(c.badges)
    setAnnouncement(c.announcement ?? '')
    setVersion((v) => v + 1)
  }, [])
  const loadContent = useCallback(async () => {
    if (!accountsReady) return
    try {
      const c = await visit<Content>('content')
      lay(c)
      localStorage.setItem(CONTENT, JSON.stringify(c))
    } catch { /* The copy that ships with the app is still there. */ }
  }, [lay])
  useEffect(() => {
    try { const kept = localStorage.getItem(CONTENT); if (kept) lay(JSON.parse(kept) as Content) } catch { /* Start from the shipped copy. */ }
    void loadContent()
  }, [lay, loadContent])

  /* Catch up when someone comes back to the app. */
  useEffect(() => {
    const on = () => { if (document.visibilityState === 'visible' && status === 'in' && Date.now() - fresh.current > 60_000) void refresh() }
    document.addEventListener('visibilitychange', on)
    return () => document.removeEventListener('visibilitychange', on)
  }, [status, refresh])

  useEffect(() => {
    if (arrival === 'expired') say('That link has expired or was already used. Ask for a new one.')
    if (arrival !== 'recovery' && hasSession()) void refresh()
  }, [refresh, say])

  const act = useCallback(async (work: () => Promise<unknown>, done?: string) => {
    try {
      await work()
      await refresh()
      if (done) say(done)
      return true
    } catch (e) {
      if (e instanceof AppError && e.message === 'signed-out') {
        leave()
        say('You were signed out. Sign in to carry on.')
      } else say(e instanceof AppError ? e.message : 'Something went wrong. Try again.')
      return false
    }
  }, [refresh, say, leave])

  const lists = useMemo(() => {
    const checkIns = (remote?.mine ?? []).map(toCheckIn)
    const feed = [...checkIns, ...(remote?.theirs ?? []).map(toCheckIn)].sort((a, b) => b.at.localeCompare(a.at))
    const people = new Map<string, Person>()
    for (const p of [...(remote?.friends ?? []), ...(remote ? [remote.profile] : [])]) people.set(p.id, p)
    return { checkIns, feed, people }
  }, [remote])

  const saved = remote?.saved ?? []
  const value: AppState = {
    status, problem, toast, say, refresh, act,
    me: remote?.profile ?? null,
    saved,
    friends: remote?.friends ?? [],
    incoming: remote?.incoming ?? [],
    outgoing: remote?.outgoing ?? [],
    picks: remote?.picks ?? [],
    lists: remote?.lists ?? [],
    blocked: remote?.blocked ?? [],
    points: remote?.points ?? 0,
    earned: remote?.badges ?? {},
    checkIns: lists.checkIns,
    feed: lists.feed,
    notices: remote?.notifications ?? [],
    unread: (remote?.notifications ?? []).filter((n) => !n.read).length,
    sharing: remote?.sharing ?? null,
    nearby: remote?.nearby ?? [],
    ratings, loadRatings, version, announcement, loadContent,
    person: (id) => lists.people.get(id),
    /* "There" means a check-in within three hours. It is never a live position. */
    peopleAt: (placeId) => [...new Set(lists.feed.filter((c) => c.placeId === placeId && minutesSince(c.at) < RECENT_MINUTES).map((c) => c.personId))].flatMap((id) => lists.people.get(id) ?? []),
    toggleSaved: (place) => {
      const keep = !saved.includes(place)
      setRemote((r) => r && { ...r, saved: keep ? [place, ...r.saved] : r.saved.filter((s) => s !== place) })
      void act(() => rpc('set_saved', { place, keep }), keep ? 'Saved' : 'Removed from saved places')
    },
    like: (item) => {
      const liked = !item.liked
      const flip = (rows: Row[]) => rows.map((r) => (r.id === item.id ? { ...r, liked, likes: r.likes + (liked ? 1 : -1) } : r))
      setRemote((r) => r && { ...r, mine: flip(r.mine), theirs: flip(r.theirs) })
      void act(() => rpc('set_liked', { check_in: item.id, liked }))
    },
    removeCheckIn: (item) => act(async () => {
      await rpc('delete_check_in', { check_in: item.id })
      if (item.photo) await removePhotos([item.photo]).catch(() => undefined)
    }, 'Check-in removed'),
    checkIn: async (place, audience, caption, picture) => {
      const photo = picture && remote ? await upload('check_in', await shrink(picture)) : null
      let won: { points: number; badges: string[] }
      try { won = await rpc('check_in', { place, audience, caption, photo }) } catch (e) {
        if (photo) await removePhotos([photo]).catch(() => undefined)
        throw e
      }
      await refresh()
      return { points: won.points, badges: badges.filter((b) => won.badges.includes(b.id)) }
    },
    signOut: async (everywhere = false) => {
      await endSession(everywhere)
      endVisit()
      leave()
    },
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useApp(): AppState {
  const v = useContext(Ctx)
  if (!v) throw new Error('useApp must be used inside AppProvider')
  return v
}
