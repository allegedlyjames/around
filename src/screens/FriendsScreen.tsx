import { useState } from 'react'
import type { ChangeEvent, SyntheticEvent } from 'react'
import { rpc } from '../api'
import { Screen } from '../components/AppShell'
import { ActivityCard, Blank, Heading, nameOf, SignInCard } from '../components/cards'
import { Icon } from '../components/Icons'
import { Spot } from '../components/PlaceArt'
import { Avatar, Button, Card, FounderMark, Modal, Segmented } from '../components/ui'
import { placeById } from '../data/places'
import type { CheckIn } from '../data/types'
import { go } from '../router'
import { timeAgo, useApp } from '../state'
import { ShareLocation } from './ShareLocation'
import { CircleArt } from './Welcome'

function AddFriend() {
  const { me, act } = useApp()
  const [username, setUsername] = useState('')
  const [busy, setBusy] = useState(false)
  const send = async () => {
    if (!username.trim()) return
    setBusy(true)
    if (await act(() => rpc('send_friend_request', { to_username: username }), `If ${username.replace('@', '')} is on around, they'll see your request`)) setUsername('')
    setBusy(false)
  }
  return (
    <section>
      <Heading>Add by username</Heading>
      <form className="flex gap-2" onSubmit={(e: SyntheticEvent) => { e.preventDefault(); void send() }}>
        <input aria-label="Friend's username" placeholder="Their username" autoCapitalize="none" autoComplete="off" spellCheck={false} maxLength={21} value={username} onChange={(e: ChangeEvent<HTMLInputElement>) => setUsername(e.target.value)} className="h-12 min-w-0 flex-1 rounded-control border border-muted bg-surface px-3 placeholder:text-muted" />
        <Button type="submit" disabled={busy}>Send</Button>
      </form>
      <p className="mt-2 text-small text-muted">Yours is <strong className="text-text">{me?.username}</strong>. {me?.discoverable ? 'Members can also find you by name.' : 'You\'re hidden from people search.'}</p>
    </section>
  )
}

export function FriendsScreen({ view }: { view: 'friends' | 'activity' }) {
  const { me, feed, friends, incoming, outgoing, act, removeCheckIn, unread } = useApp()
  const [removing, setRemoving] = useState<CheckIn | null>(null)
  if (!me) return <Screen title="Friends"><SignInCard art={<CircleArt size="11rem" />} title="Find your people" body="Sign up to add friends and see the check-ins they share with you." /></Screen>
  return (
    <Screen title="Friends">
      <button type="button" onClick={() => go('notifications')} className="-mb-4 flex min-h-12 items-center gap-3 rounded-control border border-line bg-surface px-4 font-semibold"><span className="text-action"><Icon name="bell" size={22} /></span>Notifications<span className="ml-auto text-small text-muted">{unread ? `${unread} new` : 'All caught up'}</span><Icon name="chevron" size={18} /></button>
      <Segmented label="View" value={view} onChange={go} options={[{ value: 'friends', label: 'Friends' }, { value: 'activity', label: 'Activity' }]} />
      {view === 'friends' ? (
        <>
          <button type="button" onClick={() => go('people')} className="flex min-h-13 items-center gap-3 rounded-control border border-muted bg-surface px-3.5 text-left text-muted"><Icon name="search" size={20} />Find people by name</button>
          {incoming.map((p) => (
            <section key={p.id} aria-label="Friend request" className="rounded-card bg-brand p-4 text-on-brand">
              <button type="button" aria-label={`Look at ${nameOf(p)}'s profile`} onClick={() => go(`person-${p.id}`)} className="flex w-full items-center gap-3 text-left"><Avatar person={p} size={60} /><div className="min-w-0"><p><strong>{nameOf(p)}</strong><FounderMark of={p} /> wants to be friends</p><p className="text-small text-on-brand-muted">{p.username}</p></div></button>
              <div className="on-brand mt-4 grid grid-cols-2 gap-3">
                <button type="button" onClick={() => void act(() => rpc('answer_friend_request', { sender: p.id, accept: false }), 'Request declined')} className="min-h-11 rounded-control border border-on-brand-muted font-semibold">Decline</button>
                <button type="button" onClick={() => void act(() => rpc('answer_friend_request', { sender: p.id, accept: true }), `You and ${nameOf(p)} are friends`)} className="min-h-11 rounded-control bg-surface font-semibold text-action">Accept</button>
              </div>
            </section>
          ))}
          {friends.length ? (
            <section>
              <Heading>Your people</Heading>
              <Card className="divide-y divide-line overflow-hidden">
                {friends.map((f) => {
                  const last = feed.find((c) => c.personId === f.id)
                  return (
                    <button key={f.id} type="button" onClick={() => go(`person-${f.id}`)} className="flex min-h-18 w-full items-center gap-3 px-3.5 py-2.5 text-left active:bg-canvas">
                      <Avatar person={f} size={52} ring={false} />
                      <span className="min-w-0 flex-1"><span className="block truncate text-[1.0625rem] font-bold">{nameOf(f)}<FounderMark of={f} /></span><span className="block text-small text-muted">{last ? `${placeById(last.placeId)?.name ?? ''}, ${timeAgo(last.at)}` : 'Nothing shared in the last 30 days'}</span></span>
                      <Icon name="chevron" size={18} />
                    </button>
                  )
                })}
              </Card>
            </section>
          ) : <Blank art={<Spot art="highfive" />} title="No friends yet" body="Ask someone you know for their username, or find people who chose to be found. You both have to agree." action="Find people" onAction={() => go('people')} />}
          {outgoing.length > 0 && (
            <section>
              <Heading>Waiting for an answer</Heading>
              <Card className="divide-y divide-line overflow-hidden">
                {outgoing.map((o) => <div key={o.username} className="flex min-h-16 items-center gap-3 px-3.5">{o.person ? <Avatar person={o.person} size={44} ring={false} /> : <span className="grid size-11 shrink-0 place-items-center rounded-full bg-canvas text-muted"><Icon name="profile" size={22} /></span>}<span className="min-w-0 flex-1"><span className="block truncate font-bold">{o.person ? nameOf(o.person) : o.username}</span><span className="block text-small text-muted">Asked {timeAgo(o.at)}</span></span><Button variant="secondary" className="min-h-11 px-3.5" aria-label={`Cancel request to ${o.username}`} onClick={() => void act(() => rpc('cancel_friend_request', { to_username: o.username }), 'Request cancelled')}>Cancel</Button></div>)}
              </Card>
            </section>
          )}
          <AddFriend />
          <ShareLocation />
        </>
      ) : feed.length ? (
        <div className="flex flex-col gap-4">{feed.map((c) => <ActivityCard key={c.id} item={c} {...(c.personId === me.id ? { onRemove: () => setRemoving(c) } : {})} />)}</div>
      ) : <Blank art={<Spot art="signpost" />} title="Your story starts here" body={friends.length ? "Nothing shared yet. Your own check-ins show here, and your friends' once they share one." : 'Your check-ins show here, only to you unless you share them. Add a friend to see theirs too.'} action="Check in" onAction={() => go('check-in')} />}
      {removing && <Modal title="Remove this check-in?" body="It disappears from your activity, your friends' feeds and your passport. Badges and points you earned stay." confirmLabel="Remove" onClose={() => setRemoving(null)} onConfirm={() => { void removeCheckIn(removing); setRemoving(null) }} />}
    </Screen>
  )
}
