import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { AppError, arrival, forgetSession, hasSession, rpc, signOut as endSession } from './api'
import { badges } from './data/badges'
import type { Audience, BadgeDefinition, CheckIn, Person } from './data/types'

export const NAME_MAX = 24
export const BIO_MAX = 80
export const RECENT_MINUTES = 180

export interface Me extends Person { onboarded: boolean; adult: boolean; joined: string }
interface Row { id: string; user_id: string; place_id: string; audience: Audience; caption: string; created_at: string }
interface Remote { profile: Me; saved: string[]; friends: Person[]; incoming: Person[]; blocked: Person[]; points: number; badges: Record<string, string>; mine: Row[]; theirs: Row[] }

const toCheckIn = (r: Row): CheckIn => ({ id: r.id, personId: r.user_id, placeId: r.place_id, at: r.created_at, audience: r.audience, caption: r.caption })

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

interface AppState {
  /** starting: checking for a session. guest: browsing. in: signed in. recovery: choosing a new password. failed: signed in, but the server can't be reached. */
  status: 'starting' | 'guest' | 'in' | 'recovery' | 'failed'
  problem: string
  me: Me | null
  saved: string[]
  friends: Person[]
  incoming: Person[]
  blocked: Person[]
  points: number
  earned: Record<string, string>
  checkIns: CheckIn[]
  feed: CheckIn[]
  person: (id: string) => Person | undefined
  peopleAt: (placeId: string) => Person[]
  refresh: () => Promise<void>
  /** Runs a change on the server, reloads, and reports any problem. Resolves false if it failed. */
  act: (work: () => Promise<unknown>, done?: string) => Promise<boolean>
  toggleSaved: (placeId: string) => void
  checkIn: (placeId: string, audience: Audience, caption: string) => Promise<{ points: number; badges: BadgeDefinition[] }>
  signOut: () => Promise<void>
  toast: string | null
  say: (message: string) => void
}

const Ctx = createContext<AppState | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [remote, setRemote] = useState<Remote | null>(null)
  const [status, setStatus] = useState<AppState['status']>(() => (arrival === 'recovery' ? 'recovery' : hasSession() ? 'starting' : 'guest'))
  const [problem, setProblem] = useState('')
  const [toast, setToast] = useState<string | null>(null)
  const timer = useRef(0)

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
      setRemote(await rpc<Remote>('my_state'))
      setStatus('in')
    } catch (e) {
      if (e instanceof AppError && e.message === 'signed-out') return leave()
      setProblem(e instanceof AppError ? e.message : 'Something went wrong. Try again.')
      setStatus((s) => (s === 'in' ? s : 'failed'))
    }
  }, [leave])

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
    blocked: remote?.blocked ?? [],
    points: remote?.points ?? 0,
    earned: remote?.badges ?? {},
    checkIns: lists.checkIns,
    feed: lists.feed,
    person: (id) => lists.people.get(id),
    /* "There" means a check-in within three hours. It is never a live position. */
    peopleAt: (placeId) => [...new Set(lists.feed.filter((c) => c.placeId === placeId && minutesSince(c.at) < RECENT_MINUTES).map((c) => c.personId))].flatMap((id) => lists.people.get(id) ?? []),
    toggleSaved: (place) => {
      const keep = !saved.includes(place)
      setRemote((r) => r && { ...r, saved: keep ? [place, ...r.saved] : r.saved.filter((s) => s !== place) })
      void act(() => rpc('set_saved', { place, keep }), keep ? 'Saved' : 'Removed from saved places')
    },
    checkIn: async (place, audience, caption) => {
      const won = await rpc<{ points: number; badges: string[] }>('check_in', { place, audience, caption })
      await refresh()
      return { points: won.points, badges: badges.filter((b) => won.badges.includes(b.id)) }
    },
    signOut: async () => {
      await endSession()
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
