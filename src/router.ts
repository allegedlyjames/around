import { useEffect, useState } from 'react'

/* Screens live in the address (#map, #friends) so the phone's Back button works. */
export const routes = ['map', 'explore', 'check-in', 'friends', 'activity', 'badges', 'profile', 'design-system'] as const
export type Route = (typeof routes)[number]

const read = (): Route => routes.find((r) => r === window.location.hash.slice(1)) ?? 'map'

export function go(route: Route) {
  window.location.hash = route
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
