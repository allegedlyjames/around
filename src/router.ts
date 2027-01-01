import { useEffect, useRef, useState } from 'react'

/* Screens live in the address (#map, #place-kerris) so links and the phone's Back button work. */
const screens = ['map', 'explore', 'check-in', 'friends', 'people', 'activity', 'badges', 'profile', 'settings', 'passport', 'sign-in', 'sign-up', 'forgot', 'notifications', 'moderation', 'console', 'privacy', 'terms', 'help'] as const
const details = ['place', 'person', 'collection'] as const
export type Screen = (typeof screens)[number]
export type Detail = (typeof details)[number]
export type Route = { screen: Screen } | { screen: Detail; id: string }

function read(): Route {
  const hash = window.location.hash.slice(1).replace(/^friend-/, 'person-')
  const screen = screens.find((s) => s === hash)
  if (screen) return { screen }
  /* Older links said friend. */
  const detail = details.find((d) => hash.startsWith(`${d}-`))
  const id = detail ? hash.slice(detail.length + 1) : ''
  return detail && /^[a-z0-9-]{1,40}$/.test(id) ? { screen: detail, id } : { screen: 'map' }
}

let depth = 0

export function go(screen: Screen | `${Detail}-${string}`) {
  if (window.location.hash.slice(1) === screen) return
  depth += 1
  window.location.hash = screen
}

/** Goes back inside the app, or home if this page was opened directly. */
export function back() {
  if (depth > 0) {
    depth -= 1
    window.history.back()
  } else go('map')
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(read)
  useEffect(() => {
    const on = () => setRoute(read())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return route
}

const positions = new Map<string, number>()

/** Remembers how far down a screen you were, so Back returns you to the same spot. */
export function useScrollMemory(key: string) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.scrollTop = positions.get(key) ?? 0
    const save = () => { positions.set(key, el.scrollTop) }
    el.addEventListener('scroll', save, { passive: true })
    return () => el.removeEventListener('scroll', save)
  }, [key])
  return ref
}
