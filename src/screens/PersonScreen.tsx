import { useCallback, useEffect, useState } from 'react'
import type { ChangeEvent, ReactNode } from 'react'
import { rpc } from '../api'
import { BadgeArt } from '../components/BadgeArt'
import { Blank, BlankRow, Heading, nameOf, PlaceCard } from '../components/cards'
import { Icon } from '../components/Icons'
import { ListCard } from '../components/Lists'
import { Spot } from '../components/PlaceArt'
import { ProfileCover } from '../components/ProfileCover'
import { Timeline } from '../components/Timeline'
import type { Happening } from '../components/Timeline'
import { Avatar, AvatarStack, Button, EmptyState, ErrorState, FounderMark, IconButton, LoadingRows, Modal, Segmented, Sheet } from '../components/ui'
import { badges } from '../data/badges'
import { interestName } from '../data/interests'
import { categories, placeById } from '../data/places'
import { townNamed } from '../data/towns'
import type { CategoryId, Person, Place } from '../data/types'
import { back, go, useScrollMemory } from '../router'
import { useApp } from '../state'
import type { Links, PlaceList } from '../state'
import { FriendButton, mutualText } from './PeopleScreen'
import type { Found } from './PeopleScreen'
import { LevelCard } from './Settings'

export interface Page extends Found {
  cover: string | null
  about: { interests: string[]; kinds: CategoryId[]; places: string[]; links: Links } | null
  friends: { count: number; people: Person[] } | null
  mutual_people: Person[]
  points: number | null
  badges: string[] | null
  mayor: string[] | null
  picks: string[] | null
  saved: string[] | null
  lists: PlaceList[]
  timeline: Happening[]
}
type Tab = 'activity' | 'about' | 'places' | 'badges'
const placesOf = (ids: string[] | null): Place[] => (ids ?? []).flatMap((id) => placeById(id) ?? [])
const Row = ({ title, places, action }: { title: string; places: Place[]; action?: ReactNode }) => places.length ? <section><Heading action={action}>{title}</Heading><div className="carousel -mx-4 px-4">{places.map((p) => <PlaceCard key={p.id} place={p} />)}</div></section> : null

/** Cover, picture, name. The same for everyone; the buttons differ. */
export function Header({ person, cover, favourite, town, facts, onCover, onPicture, children }: { person: Person; cover: string | null; favourite?: string | undefined; town?: string | null; facts: ReactNode; onCover?: () => void; onPicture?: () => void; children: ReactNode }) {
  return (
    <header>
      <div className="relative aspect-[20/9] overflow-hidden bg-brand sm:rounded-b-card">
        <ProfileCover path={cover} seed={person.id} favourite={favourite} />
        {onCover && <button type="button" aria-label="Change your cover" onClick={onCover} className="absolute top-3 right-3 flex min-h-11 items-center gap-2 rounded-control bg-surface/92 px-3 text-small font-semibold text-brand"><Icon name="camera" size={18} />Cover</button>}
      </div>
      <div className="relative px-4">
        <div className="-mt-14 flex items-end justify-between gap-3">
          {onPicture ? <button type="button" aria-label="Change your picture" onClick={onPicture} className="relative shrink-0 rounded-full"><Avatar person={person} size={112} /><span className="absolute right-0 bottom-0 grid size-9 place-items-center rounded-full border-2 border-surface bg-action text-on-brand"><Icon name="camera" size={18} /></span></button> : <Avatar person={person} size={112} />}
        </div>
        <h2 className="mt-1 text-[2rem] leading-tight font-extrabold tracking-tight break-words">{nameOf(person)}<FounderMark of={person} size={26} /></h2>
        <p className="text-muted">{[person.username, townNamed(town)?.name].filter(Boolean).join(', ')}</p>
        {person.founder && <p className="mt-1 inline-block rounded-control bg-brand px-2.5 py-1 text-small font-bold text-on-brand">Founder and CEO of around</p>}
        {person.bio && <p className="mt-1.5 text-title leading-snug break-words">{person.bio}</p>}
        <div className="mt-2 text-small text-muted">{facts}</div>
        <div className="mt-4">{children}</div>
      </div>
    </header>
  )
}

const Out = ({ href, children }: { href: string; children: ReactNode }) => <a href={href} target="_blank" rel="noreferrer nofollow ugc" className="flex min-h-12 items-center gap-3 px-4 font-semibold break-all text-action"><Icon name="link" size={20} />{children}</a>

/** Everything under the header. The server has already removed what this viewer may not see. */
export function Body({ page, mine, top, onEdit, onNewList }: { page: Page; mine: boolean; top?: Partial<Record<Tab, ReactNode>>; onEdit?: () => void; onNewList?: () => void }) {
  const [tab, setTab] = useState<Tab>('activity')
  const name = nameOf(page)
  const a = page.about
  const hasAbout = !!a && (a.interests.length > 0 || a.kinds.length > 0 || a.places.length > 0 || Object.keys(a.links).length > 0)
  const earned = (page.badges ?? []).flatMap((id) => badges.find((b) => b.id === id) ?? [])
  const mayor = placesOf(page.mayor), picks = placesOf(page.picks), kept = placesOf(page.saved)
  const noPlaces = !mayor.length && !picks.length && !kept.length && !page.lists.length
  const quiet = (title: string, art: string) => <Blank art={<Spot art={art} />} title={title} body={page.status === 'friend' ? `${name} keeps this private, or hasn't added anything.` : `${name} may share more with friends.`} />
  return (
    <>
      <Segmented label="Profile sections" value={tab} onChange={setTab} options={[{ value: 'activity', label: 'Activity' }, { value: 'about', label: 'About' }, { value: 'places', label: 'Places' }, { value: 'badges', label: 'Badges' }]} />
      {top?.[tab]}
      {tab === 'activity' && <Timeline items={page.timeline} times={mine ? 'all' : page.status === 'friend' ? 'check-ins' : 'never'} empty={mine ? { title: 'Your story starts here', body: 'Check in, recommend a place or make a collection, and it shows here. You choose who sees what.', action: 'Check in', onAction: () => go('check-in') } : { title: 'Nothing to show yet', body: page.status === 'friend' ? `${name} hasn't shared anything lately.` : `${name} hasn't shared anything with everyone. Friends may see more.` }} />}
      {tab === 'about' && (
        <>
          {a && hasAbout ? (
            <>
              {(a.interests.length > 0 || a.kinds.length > 0) && <section><Heading>{mine ? "What you're into" : `What ${name} is into`}</Heading><ul className="flex flex-wrap gap-2">{a.kinds.map((k) => <li key={k} className="flex min-h-10 items-center gap-1.5 rounded-control bg-brand px-3 font-semibold text-on-brand"><Icon name={categories.some((c) => c.id === k) ? k : 'pin'} size={17} />{categories.find((c) => c.id === k)?.short}</li>)}{a.interests.map((i) => <li key={i} className="flex min-h-10 items-center rounded-control border border-line bg-surface px-3 font-semibold">{interestName(i)}</li>)}</ul></section>}
              <Row title="Favourite places" places={placesOf(a.places)} />
              {Object.keys(a.links).length > 0 && <section><Heading>Links</Heading><div className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">{a.links.website && <Out href={a.links.website}>{a.links.website.replace('https://', '')}</Out>}{a.links.instagram && <Out href={`https://www.instagram.com/${a.links.instagram}/`}>{a.links.instagram} on Instagram</Out>}{a.links.facebook && <Out href={`https://www.facebook.com/${a.links.facebook}`}>{a.links.facebook} on Facebook</Out>}</div>{!mine && <p className="mt-2 text-small text-muted">These open outside around. We don't check them.</p>}</section>}
            </>
          ) : mine ? <Blank art={<Spot art="sweets" />} title="Say what you're into" body="Interests, favourite places and a link or two. It's what makes your page look like you." {...(onEdit ? { action: 'Add to your profile', onAction: onEdit } : {})} /> : quiet('Not much here yet', 'sweets')}
          {mine && hasAbout && onEdit && <Button variant="secondary" icon="pencil" onClick={onEdit}>Edit this section</Button>}
          {page.mutual_people.length > 0 && <People title="Friends in common" people={page.mutual_people} />}
          {page.friends && page.friends.people.length > 0 && <People title={`Friends (${page.friends.count})`} people={page.friends.people} {...(page.friends.count > page.friends.people.length ? { note: "Some friends aren't listed, because they chose to stay hidden." } : {})} />}
        </>
      )}
      {tab === 'places' && (
        <>
          <Row title="Mayor of" places={mayor} />
          <Row title={mine ? 'Places you recommend' : `${name} recommends`} places={picks} />
          {mine && !picks.length && <BlankRow art="megaphone" title="Nothing recommended yet" body="Been somewhere good? Tap Recommend on its page." />}
          {(page.lists.length > 0 || mine) && <section><Heading action={onNewList && page.lists.length > 0 ? <button type="button" onClick={onNewList} className="-my-3 min-h-11 text-small font-semibold text-action">New</button> : undefined}>Collections</Heading>{page.lists.length ? <div className="carousel -mx-4 px-4">{page.lists.map((l) => <ListCard key={l.id} list={l} mine={mine} />)}</div> : <BlankRow art="jar" title="Make your own list" body="Best winter stops. Places to take visitors. Keep it to yourself or share it." action="New collection" {...(onNewList ? { onAction: onNewList } : {})} />}</section>}
          <Row title={mine ? 'Saved places' : 'Saved for later'} places={kept} />
          {!mine && noPlaces && quiet('No places here yet', 'jar')}
        </>
      )}
      {tab === 'badges' && (
        <>
          {page.points !== null && <LevelCard points={page.points} />}
          {earned.length ? <ul className="grid grid-cols-3 gap-x-2 gap-y-5">{earned.map((b) => <li key={b.id} className="flex flex-col items-center gap-1 text-center"><BadgeArt badge={b} size={98} /><span className="text-small leading-tight font-semibold">{b.name}</span></li>)}</ul>
            : mine ? <div className="flex items-center gap-4 rounded-card border border-dashed border-muted p-4">{badges[0] && <BadgeArt badge={badges[0]} size={84} state="locked" />}<div><p className="mb-2">Your first badge is one check-in away.</p><Button className="min-h-11" onClick={() => go('check-in')}>Check in</Button></div></div> : quiet('No badges to show', 'pins')}
          {mine && <Button variant="secondary" onClick={() => go('badges')}>All badges</Button>}
        </>
      )}
    </>
  )
}

function People({ title, people, note }: { title: string; people: Person[]; note?: string }) {
  return (
    <section>
      <Heading>{title}</Heading>
      <ul className="grid grid-cols-4 gap-x-2 gap-y-4">{people.map((p) => <li key={p.id}><button type="button" onClick={() => go(`person-${p.id}`)} className="flex w-full flex-col items-center gap-1 rounded-control text-center"><Avatar person={p} size={64} ring={false} /><span className="w-full truncate text-small font-semibold">{nameOf(p)}</span></button></li>)}</ul>
      {note && <p className="mt-3 text-small text-muted">{note}</p>}
    </section>
  )
}

export function PersonScreen({ id }: { id: string }) {
  const { me, act, friends, incoming } = useApp()
  const scroller = useScrollMemory(`person-${id}`)
  const [page, setPage] = useState<Page | null | undefined>(undefined)
  const [failed, setFailed] = useState(false)
  const [asking, setAsking] = useState<'remove' | 'block' | 'report' | null>(null)
  const [reason, setReason] = useState('')
  const load = useCallback(() => rpc<Page | null>('person_page', { who: id }).then((p) => { setPage(p?.id ? p : null); setFailed(false) }, () => setFailed(true)), [id])
  /* Becoming or stopping being friends changes what the server shows. */
  useEffect(() => { void load() }, [load, friends.length, incoming.length])
  useEffect(() => { if (me?.id === id) go('profile') }, [me?.id, id])
  const shell = (content: ReactNode) => <div ref={scroller} className="relative h-full overflow-y-auto"><div className="mx-auto max-w-2xl pb-12"><IconButton icon="back" label="Back" onClick={back} className="absolute top-[max(0.75rem,env(safe-area-inset-top))] left-3 z-10 bg-surface/92 text-brand" />{content}</div></div>
  if (failed) return shell(<div className="pt-24"><ErrorState title="This profile didn't load" body="Check your connection, or wait a minute and try again." onRetry={() => void load()} /></div>)
  if (page === undefined) return shell(<div className="pt-24"><LoadingRows /></div>)
  if (page === null) return shell(<div className="pt-24"><EmptyState icon="profile" title="You can't see this profile" body="It may be private, or it may be gone." action={<Button onClick={() => go('people')}>Find people</Button>} /></div>)

  const name = nameOf(page)
  const pals = page.status === 'friend'
  const row = 'flex min-h-14 w-full items-center px-4 text-left font-semibold active:bg-canvas'
  return shell(
    <>
      <Header person={page} cover={page.cover} favourite={page.about?.places[0]} town={page.town} facts={<>
        {page.friends ? `${page.friends.count} ${page.friends.count === 1 ? 'friend' : 'friends'}` : pals ? 'Friends with you' : ''}
        {page.mutual > 0 && <span className="mt-1 flex items-center gap-2"><AvatarStack people={page.mutual_people} size={26} max={3} />{mutualText(page.mutual)}</span>}
      </>}>
        {page.status === 'incoming' && <p className="mb-2 font-semibold">{name} wants to be friends.</p>}
        {!pals && <FriendButton block person={page} status={page.status} onChange={() => void load()} />}
      </Header>
      <div className="flex flex-col gap-7 px-4 pt-6">
        <Body page={page} mine={false} />
        <section className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
          {pals && <button type="button" className={row} onClick={() => setAsking('remove')}>Remove friend</button>}
          <button type="button" className={row} onClick={() => setAsking('block')}>Block {name}</button>
          <button type="button" className={`${row} text-danger`} onClick={() => setAsking('report')}>Report {name}</button>
        </section>
      </div>
      {asking === 'remove' && <Modal title={`Remove ${name}?`} body="You'll stop seeing each other's check-ins. We won't tell them." confirmLabel="Remove" onClose={() => setAsking(null)} onConfirm={() => void act(() => rpc('remove_friend', { friend: page.id }), `${name} removed`).then((ok) => ok && go('friends'))} />}
      {asking === 'block' && <Modal title={`Block ${name}?`} body="You won't see each other anywhere on around, and they can't add you. We won't tell them. You can undo this in Settings." confirmLabel="Block" onClose={() => setAsking(null)} onConfirm={() => void act(() => rpc('set_blocked', { person: page.id, block: true }), `${name} blocked`).then((ok) => ok && go('friends'))} />}
      {asking === 'report' && (
        <Sheet title={`Report ${name}`} onClose={() => setAsking(null)}>
          <label className="font-semibold">What happened?<textarea rows={4} maxLength={500} value={reason} onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setReason(e.target.value)} className="mt-1.5 block w-full resize-none rounded-control border border-muted bg-surface p-3 font-normal" /></label>
          <p className="text-small text-muted">Use this for their name, picture, cover, links or anything they did. Only moderators can read it. If someone is in danger, call 911.</p>
          <Button block onClick={() => void act(() => rpc('report_person', { person: page.id, reason }), 'Report sent. Thank you.').then((ok) => ok && setAsking(null))}>Send report</Button>
        </Sheet>
      )}
    </>,
  )
}
