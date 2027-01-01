import type { ReactNode } from 'react'
import { go, useScrollMemory } from '../router'
import type { Route, Screen as ScreenName } from '../router'
import { accountsReady } from '../api'
import { useApp } from '../state'
import { Mark } from './Brand'
import { Icon } from './Icons'
import type { IconName } from './Icons'

const items: { route: ScreenName; label: string; icon: IconName | null }[] = [
  { route: 'map', label: 'Map', icon: 'map' },
  { route: 'explore', label: 'Explore', icon: 'explore' },
  { route: 'check-in', label: 'Check In', icon: null },
  { route: 'friends', label: 'Friends', icon: 'friends' },
  { route: 'badges', label: 'Badges', icon: 'badges' },
  { route: 'profile', label: 'Profile', icon: 'profile' },
]

const parent: Partial<Record<Route['screen'], ScreenName>> = { activity: 'friends', person: 'friends', people: 'friends', notifications: 'friends', moderation: 'profile', console: 'profile', passport: 'profile', settings: 'profile', 'sign-in': 'profile', 'sign-up': 'profile', forgot: 'profile', privacy: 'profile', terms: 'profile', help: 'profile', collection: 'explore' }

export function AppShell({ route, children }: { route: Route; children: ReactNode }) {
  const { me, unread, incoming } = useApp()
  const waiting = unread > 0 || incoming.length > 0
  const current = parent[route.screen] ?? route.screen
  return (
    <div className="flex h-dvh flex-col bg-canvas md:flex-row-reverse">
      <main className="relative min-h-0 min-w-0 flex-1">{children}</main>
      {route.screen !== 'place' && (me || !accountsReady) && <nav aria-label="Main" className="main-nav relative z-20 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:w-24 md:border-t-0 md:border-r md:pt-4">
        <ul className="mx-auto grid max-w-xl grid-cols-6 md:grid-cols-1 md:gap-2">
          {items.map((it) => {
            const on = it.route === current
            return (
              <li key={it.route}>
                <button type="button" aria-current={on ? 'page' : undefined} onClick={() => go(it.route)} className={`flex h-16 w-full md:h-auto md:min-h-16 flex-col items-center justify-end gap-1 pb-2 text-[0.75rem] font-semibold ${on ? 'text-action' : it.icon ? 'text-muted' : 'text-text'}`}>
                  {it.icon ? (
                    <span className="relative"><Icon name={it.icon} size={24} />{it.route === 'friends' && waiting && <span className="absolute -top-1 -right-1.5 size-3 rounded-full border-2 border-surface bg-like"><span className="sr-only">Something new</span></span>}</span>
                  ) : (
                    <span className={`-mt-6 grid size-13 shrink-0 place-items-center rounded-full border-4 border-surface text-on-brand md:mt-0 ${on ? 'bg-brand' : 'bg-action'}`}>
                      <Mark size={34} />
                    </span>
                  )}
                  <span className="whitespace-nowrap">{it.label}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </nav>}
    </div>
  )
}

/** flush: the first child runs edge to edge under the header. */
export function Screen({ title, action, flush = false, children }: { title: string; action?: ReactNode; flush?: boolean; children: ReactNode }) {
  const scroller = useScrollMemory(title)
  return (
    <div className="flex h-full flex-col">
      <header className="on-brand bg-brand pt-[env(safe-area-inset-top)] text-on-brand">
        <div className="mx-auto flex h-14 max-w-2xl items-center gap-2.5 px-4">
          {action ?? <Mark size={28} />}
          <h1 className="text-title font-bold">{title}</h1>
        </div>
      </header>
      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto">
        <div className={`mx-auto flex max-w-2xl flex-col gap-8 px-4 pb-12 ${flush ? 'flush' : 'pt-5'}`}>{children}</div>
      </div>
    </div>
  )
}
