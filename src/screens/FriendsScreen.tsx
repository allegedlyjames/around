import { useState } from 'react'
import { Screen } from '../components/AppShell'
import { BadgeArt } from '../components/BadgeArt'
import { ActivityCard, Heading, PlaceCard } from '../components/cards'
import { Icon } from '../components/Icons'
import { Photo } from '../components/Photo'
import { Avatar, IconButton, Modal, SampleNote, Segmented } from '../components/ui'
import { badges } from '../data/badges'
import { requester } from '../data/sample'
import type { Person } from '../data/types'
import { back, go, useScrollMemory } from '../router'
import { placeById, timeAgo, useApp } from '../state'

export function FriendsScreen({ view }: { view: 'friends' | 'activity' }) {
  const { feed, friends, checkIns, removeCheckIn, request, answerRequest, say } = useApp()
  const [removing, setRemoving] = useState<string | null>(null)
  return (
    <Screen title="Friends">
      <Segmented label="View" value={view} onChange={go} options={[{ value: 'friends', label: 'Friends' }, { value: 'activity', label: 'Activity' }]} />
      {view === 'friends' ? (
        <>
          {request === 'pending' && (
            <section aria-label="Friend request" className="rounded-card bg-brand p-4 text-on-brand">
              <div className="flex items-center gap-3"><Avatar person={requester} size={60} /><div><p><strong>{requester.name}</strong> wants to be friends</p><p className="text-small text-on-brand-muted">"{requester.bio}"</p></div></div>
              <div className="on-brand mt-4 grid grid-cols-2 gap-3">
                <button type="button" onClick={() => { answerRequest('declined'); say('Request declined') }} className="min-h-11 rounded-control border border-on-brand-muted font-semibold">Decline</button>
                <button type="button" onClick={() => { answerRequest('accepted'); say(`You and ${requester.name} are friends`) }} className="min-h-11 rounded-control bg-surface font-semibold text-action">Accept</button>
              </div>
            </section>
          )}
          <section>
            <Heading>Your people</Heading>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {friends.map((f, i) => {
                const last = feed.find((c) => c.personId === f.id)
                const place = last && placeById(last.placeId)
                return last && place && (
                  <button key={f.id} type="button" onClick={() => go(`friend-${f.id}`)} className={`overflow-hidden rounded-card border border-line bg-surface text-left ${i === 0 && friends.length % 2 ? 'col-span-2 sm:col-span-1' : ''}`}>
                    <span className={`relative block ${i === 0 && friends.length % 2 ? 'h-36 sm:h-24' : 'h-24'}`}><Photo id={last.photoId ?? place.photos[0]} size="card" category={place.category} decorative /><span className="absolute -bottom-7 left-3"><Avatar person={f} size={64} /></span></span>
                    <span className="block px-3 pt-8 pb-3"><span className="block text-title font-bold">{f.name}</span><span className="block text-small">{place.name}</span><span className="block text-small text-muted">{timeAgo(last.at)}</span></span>
                  </button>
                )
              })}
            </div>
          </section>
          <div className="flex gap-3 rounded-card border border-line bg-surface p-4">
            <span className="text-action"><Icon name="lock" size={24} /></span>
            <p className="text-small text-muted"><strong className="block text-body text-text">Your location isn't shared</strong>Friends only see places you check in at. around never asks for your location in this preview.</p>
          </div>
          <SampleNote>These friends are drawn samples. Finding real friends needs accounts, and nobody will be searchable unless they choose to be.</SampleNote>
        </>
      ) : (
        <>
          <div className="flex flex-col gap-4">{feed.map((c) => <ActivityCard key={c.id} item={c} onRemove={checkIns.some((m) => m.id === c.id) ? () => setRemoving(c.id) : undefined} />)}</div>
          <SampleNote>Newest first. Everyone except you is a sample.</SampleNote>
        </>
      )}
      {removing && <Modal title="Remove this check-in?" body="It disappears from your activity, the map and your passport." confirmLabel="Remove" onClose={() => setRemoving(null)} onConfirm={() => { removeCheckIn(removing); setRemoving(null) }} />}
    </Screen>
  )
}

export function FriendScreen({ friend }: { friend: Person }) {
  const { feed, friends } = useApp()
  const scroller = useScrollMemory(`friend-${friend.id}`)
  const visits = feed.filter((c) => c.personId === friend.id)
  const favourites = friend.favourites.flatMap((id) => placeById(id) ?? [])
  const cover = favourites[0]
  const seen = new Set(visits.map((c) => c.placeId)).size
  return (
    <div ref={scroller} className="h-full overflow-y-auto">
      <div className="mx-auto max-w-2xl pb-12">
        <header>
          <div className="relative h-48 overflow-hidden bg-brand md:rounded-b-card">
            {cover && <Photo id={cover.photos[1] ?? cover.photos[0]} size="wide" category={cover.category} eager decorative />}
            <span className="scrim-top absolute inset-x-0 top-0 h-24" />
            <IconButton icon="back" label="Back" onClick={back} className="absolute top-[max(0.75rem,env(safe-area-inset-top))] left-3 bg-surface/92 text-brand" />
          </div>
          <div className="relative px-4">
            <span className="-mt-14 inline-block"><Avatar person={friend} size={112} /></span>
            <h1 className="mt-1 text-[2rem] leading-tight font-extrabold tracking-tight">{friend.name}</h1>
            <p className="text-title leading-snug">{friend.bio}</p>
            <p className="mt-2 text-small text-muted">Friends with you and {friends.length - 1} others. {visits.length} recent {visits.length === 1 ? 'check-in' : 'check-ins'} at {seen} {seen === 1 ? 'place' : 'places'}.</p>
          </div>
        </header>
        <div className="flex flex-col gap-8 px-4 pt-7">
          <section>
            <Heading>Badges on show</Heading>
            <div className="carousel -mx-4 px-4 py-1">
              {friend.badges.flatMap((id) => badges.find((b) => b.id === id) ?? []).map((b) => <figure key={b.id} className="flex w-26 flex-col items-center gap-1 text-center"><BadgeArt badge={b} size={96} /><figcaption className="text-small font-semibold">{b.name}</figcaption></figure>)}
            </div>
          </section>
          <section><Heading>{friend.name}'s favourites</Heading><div className="carousel -mx-4 px-4">{favourites.map((p) => <PlaceCard key={p.id} place={p} />)}</div></section>
          <section><Heading>Lately</Heading><div className="flex flex-col gap-4">{visits.map((c) => <ActivityCard key={c.id} item={c} />)}</div></section>
          <SampleNote>{friend.name} is an invented sample, not a real person.</SampleNote>
        </div>
      </div>
    </div>
  )
}
