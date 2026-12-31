import { useState } from 'react'
import type { ChangeEvent, SyntheticEvent } from 'react'
import { rpc } from '../api'
import { Screen } from '../components/AppShell'
import { ActivityCard, Blank, Heading, nameOf, SignInCard } from '../components/cards'
import { Icon } from '../components/Icons'
import { Spot } from '../components/PlaceArt'
import { Avatar, Button, Card, FounderMark, IconButton, Modal, Segmented, Sheet } from '../components/ui'
import { placeById } from '../data/places'
import type { CheckIn, Person } from '../data/types'
import { back, go, useScrollMemory } from '../router'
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
      <Heading>Add a friend</Heading>
      <form className="flex gap-2" onSubmit={(e: SyntheticEvent) => { e.preventDefault(); void send() }}>
        <input aria-label="Friend's username" placeholder="Their username" autoCapitalize="none" autoComplete="off" spellCheck={false} maxLength={21} value={username} onChange={(e: ChangeEvent<HTMLInputElement>) => setUsername(e.target.value)} className="h-12 min-w-0 flex-1 rounded-control border border-muted bg-surface px-3 placeholder:text-muted" />
        <Button type="submit" disabled={busy}>Send</Button>
      </form>
      <p className="mt-2 text-small text-muted">Yours is <strong className="text-text">{me?.username}</strong>. Nobody can search for you or browse a list of people.</p>
    </section>
  )
}

export function FriendsScreen({ view }: { view: 'friends' | 'activity' }) {
  const { me, feed, friends, incoming, act, removeCheckIn, unread } = useApp()
  const [removing, setRemoving] = useState<CheckIn | null>(null)
  if (!me) return <Screen title="Friends"><SignInCard art={<CircleArt size="11rem" />} title="Find your people" body="Sign up to add friends and see the check-ins they share with you." /></Screen>
  return (
    <Screen title="Friends">
      <button type="button" onClick={() => go('notifications')} className="-mb-4 flex min-h-12 items-center gap-3 rounded-control border border-line bg-surface px-4 font-semibold"><span className="text-action"><Icon name="bell" size={22} /></span>Notifications<span className="ml-auto text-small text-muted">{unread ? `${unread} new` : 'All caught up'}</span><Icon name="chevron" size={18} /></button>
      <Segmented label="View" value={view} onChange={go} options={[{ value: 'friends', label: 'Friends' }, { value: 'activity', label: 'Activity' }]} />
      {view === 'friends' ? (
        <>
          {incoming.map((p) => (
            <section key={p.id} aria-label="Friend request" className="rounded-card bg-brand p-4 text-on-brand">
              <div className="flex items-center gap-3"><Avatar person={p} size={60} /><div className="min-w-0"><p><strong>{nameOf(p)}</strong><FounderMark of={p} /> wants to be friends</p><p className="text-small text-on-brand-muted">{p.username}</p></div></div>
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
                    <button key={f.id} type="button" onClick={() => go(`friend-${f.id}`)} className="flex min-h-18 w-full items-center gap-3 px-3.5 py-2.5 text-left active:bg-canvas">
                      <Avatar person={f} size={52} ring={false} />
                      <span className="min-w-0 flex-1"><span className="block truncate text-[1.0625rem] font-bold">{nameOf(f)}<FounderMark of={f} /></span><span className="block text-small text-muted">{last ? `${placeById(last.placeId)?.name ?? ''}, ${timeAgo(last.at)}` : 'Nothing shared in the last 30 days'}</span></span>
                      <Icon name="chevron" size={18} />
                    </button>
                  )
                })}
              </Card>
            </section>
          ) : <Blank art={<Spot art="highfive" />} title="No friends yet" body="Ask someone you know for their username, then add them below. Only friends you approve can see what you share." />}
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

export function FriendScreen({ friend }: { friend: Person }) {
  const { feed, act } = useApp()
  const scroller = useScrollMemory(`friend-${friend.id}`)
  const [asking, setAsking] = useState<'remove' | 'block' | 'report' | null>(null)
  const [reason, setReason] = useState('')
  const visits = feed.filter((c) => c.personId === friend.id)
  const name = nameOf(friend)
  const row = 'flex min-h-14 w-full items-center px-4 text-left font-semibold active:bg-canvas'
  return (
    <div ref={scroller} className="h-full overflow-y-auto">
      <div className="mx-auto max-w-2xl pb-12">
        <header className="on-brand relative flex flex-col items-center bg-brand px-4 pt-14 pb-7 text-center text-on-brand md:rounded-b-card">
          <IconButton icon="back" label="Back" onClick={back} className="absolute top-[max(0.75rem,env(safe-area-inset-top))] left-3" />
          <Avatar person={friend} size={128} />
          <h1 className="mt-2 text-[2rem] leading-tight font-extrabold tracking-tight">{name}<FounderMark of={friend} size={26} /></h1>
          <p className="text-on-brand-muted">{friend.username}</p>
          {friend.founder && <p className="mt-1 font-semibold text-highlight">Founder of around</p>}
          {friend.bio && <p className="mt-2 text-title leading-snug">{friend.bio}</p>}
        </header>
        <div className="flex flex-col gap-8 px-4 pt-6">
          <section><Heading>Lately</Heading>{visits.length ? <div className="flex flex-col gap-4">{visits.map((c) => <ActivityCard key={c.id} item={c} />)}</div> : <p className="text-muted">{name} hasn't shared a check-in in the last 30 days.</p>}</section>
          <section className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
            <button type="button" className={row} onClick={() => setAsking('remove')}>Remove friend</button>
            <button type="button" className={row} onClick={() => setAsking('block')}>Block {name}</button>
            <button type="button" className={`${row} text-danger`} onClick={() => setAsking('report')}>Report {name}</button>
          </section>
        </div>
      </div>
      {asking === 'remove' && <Modal title={`Remove ${name}?`} body="You'll stop seeing each other's check-ins. We won't tell them." confirmLabel="Remove" onClose={() => setAsking(null)} onConfirm={() => void act(() => rpc('remove_friend', { friend: friend.id }), `${name} removed`).then((ok) => ok && go('friends'))} />}
      {asking === 'block' && <Modal title={`Block ${name}?`} body="They won't see you or be able to add you. We won't tell them. You can undo this in Profile." confirmLabel="Block" onClose={() => setAsking(null)} onConfirm={() => void act(() => rpc('set_blocked', { person: friend.id, block: true }), `${name} blocked`).then((ok) => ok && go('friends'))} />}
      {asking === 'report' && (
        <Sheet title={`Report ${name}`} onClose={() => setAsking(null)}>
          <label className="font-semibold">What happened?<textarea rows={4} maxLength={500} value={reason} onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setReason(e.target.value)} className="mt-1.5 block w-full resize-none rounded-control border border-muted bg-surface p-3 font-normal" /></label>
          <p className="text-small text-muted">Only moderators can read this. If someone is in danger, call 911.</p>
          <Button block onClick={() => void act(() => rpc('report_person', { person: friend.id, reason }), 'Report sent. Thank you.').then((ok) => ok && setAsking(null))}>Send report</Button>
        </Sheet>
      )}
    </div>
  )
}
