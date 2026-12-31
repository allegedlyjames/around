import { useEffect, useState } from 'react'
import { rpc } from '../api'
import { Screen } from '../components/AppShell'
import { Blank, nameOf, SignInCard } from '../components/cards'
import { Icon } from '../components/Icons'
import type { IconName } from '../components/Icons'
import { Spot } from '../components/PlaceArt'
import { Avatar, Card, IconButton } from '../components/ui'
import { placeById } from '../data/places'
import { back, go } from '../router'
import { timeAgo, useApp } from '../state'
import type { Notice, NoticeKind } from '../state'

const look: Record<NoticeKind, { icon: IconName; text: (who: string, place: string) => string; to: (n: Notice) => void }> = {
  request: { icon: 'friends', text: (w) => `${w} wants to be friends`, to: () => go('friends') },
  accepted: { icon: 'friends', text: (w) => `${w} accepted your request`, to: (n) => go(n.actor ? `friend-${n.actor.id}` : 'friends') },
  like: { icon: 'heart', text: (w, p) => `${w} liked your check-in at ${p}`, to: () => go('activity') },
  comment: { icon: 'activity', text: (w, p) => `${w} commented on your check-in at ${p}`, to: () => go('activity') },
  helpful: { icon: 'bulb', text: (_, p) => `Your tip about ${p} helped someone`, to: (n) => go(n.place ? `place-${n.place}` : 'map') },
  mayor: { icon: 'star', text: (_, p) => `You're the new mayor of ${p}`, to: (n) => go(n.place ? `place-${n.place}` : 'map') },
  correction: { icon: 'check', text: (_, p) => `Your correction for ${p} was approved`, to: (n) => go(n.place ? `place-${n.place}` : 'map') },
}

export function NotificationsScreen() {
  const { me, notices, unread, act } = useApp()
  /* Remember what was new when the screen opened, since opening it marks everything read. */
  const [fresh] = useState(() => new Set(notices.filter((n) => !n.read).map((n) => n.id)))
  useEffect(() => { if (me && unread) void act(() => rpc('mark_read')) }, []) // eslint-disable-line
  return (
    <Screen title="Notifications" action={<IconButton icon="back" label="Back" onClick={back} className="-ml-2" />}>
      {!me ? <SignInCard title="Nothing here yet" body="Sign up to hear from your friends." /> : notices.length ? (
        <Card className="divide-y divide-line overflow-hidden">
          {notices.map((n) => {
            const it = look[n.kind]
            return (
              <button key={n.id} type="button" onClick={() => it.to(n)} className={`flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left ${fresh.has(n.id) ? 'bg-canvas' : ''}`}>
                {n.actor && n.kind !== 'helpful' ? <Avatar person={n.actor} size={44} ring={false} /> : <span className="grid size-11 shrink-0 place-items-center rounded-full bg-brand text-on-brand"><Icon name={it.icon} size={22} /></span>}
                <span className="min-w-0 flex-1"><span className="block">{it.text(n.actor ? nameOf(n.actor) : 'Someone', placeById(n.place ?? '')?.name ?? 'a place')}</span><span className="text-small text-muted">{timeAgo(n.at)}{fresh.has(n.id) && ', new'}</span></span>
              </button>
            )
          })}
        </Card>
      ) : <Blank art={<Spot art="moons" />} title="All quiet" body="Friend requests, likes and comments will show up here." />}
    </Screen>
  )
}
