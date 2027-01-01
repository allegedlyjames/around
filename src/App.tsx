import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { accountsReady } from './api'
import { AppShell } from './components/AppShell'
import { CheckInSheet } from './components/CheckInSheet'
import { TownArt } from './components/TownMap'
import { Button, EmptyState, ErrorState, Sheet } from './components/ui'
import { Mark } from './components/Brand'
import { everyCollection, placeById, toMap } from './data/places'
import { town, townAt, visitTown } from './data/towns'
import type { Town } from './data/towns'
import type { CategoryId } from './data/types'
import { go, useRoute } from './router'
import type { Route } from './router'
import { Forgot, NewPassword, ProfileSetup, SignIn, SignUp } from './screens/Account'
import { BadgesScreen } from './screens/BadgesScreen'
import { CheckInScreen } from './screens/CheckInScreen'
import { CollectionScreen, ExploreScreen } from './screens/ExploreScreen'
import { FriendsScreen } from './screens/FriendsScreen'
import { Help, Mail, Privacy, Terms } from './screens/Legal'
import { ConsoleScreen } from './screens/ConsoleScreen'
import { ModerationScreen } from './screens/ModerationScreen'
import { NotificationsScreen } from './screens/NotificationsScreen'
import { MapScreen } from './screens/MapScreen'
import { Onboarding } from './screens/Onboarding'
import { PlaceScreen } from './screens/PlaceScreen'
import { PeopleScreen } from './screens/PeopleScreen'
import { PersonScreen } from './screens/PersonScreen'
import { WhatsNew } from './screens/WhatsNew'
import { PassportScreen, ProfileScreen, SettingsScreen } from './screens/ProfileScreen'
import { Welcome } from './screens/Welcome'
import { useApp } from './state'

const Missing = () => <div className="grid h-full place-items-center"><EmptyState icon="search" title="That page isn't here" body="It may have been removed, or the link may be wrong." action={<Button onClick={() => go('map')}>Go to the map</Button>} /></div>

/** Explains first, then asks. The position never leaves the phone. */
function LocateSheet({ onClose, onFound }: { onClose: () => void; onFound: (at: { x: number; y: number }) => void }) {
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const [other, setOther] = useState<Town | null>(null)
  const ask = () => {
    if (!('geolocation' in navigator)) return setProblem("This browser can't find your location. You can still search the map.")
    setBusy(true)
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const at = toMap(coords.latitude, coords.longitude)
        setBusy(false)
        const there = townAt(coords.latitude, coords.longitude)
        if (there && there.id !== town.id) return setOther(there)
        if (Math.hypot(at.x, at.y) > 6000) return setProblem(`You're outside ${town.name}, so the map will stay on the town.`)
        onFound(at)
      },
      (e) => {
        setBusy(false)
        setProblem(e.code === e.PERMISSION_DENIED ? "Location is off for around. You can turn it on in your browser's settings. You can still use the map." : "Your phone couldn't find you. Try again outside, or search for a place instead.")
      },
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 60_000 },
    )
  }
  return (
    <Sheet title="Find me on the map" onClose={onClose}>
      <p>around will ask your phone where you are, once, to show you on the map and list the closest places.</p>
      <p className="text-muted">Your position stays on this phone. This doesn't send it to around or show it to friends.</p>
      {other && <><p role="status" className="rounded-control bg-canvas p-3 font-semibold">You're in {other.name}. Open its map to see what's close and check in. Your home town stays the same.</p><Button onClick={() => visitTown(other.id, 'check-in')}>Visit {other.name}</Button></>}
      {problem && <p role="alert" className="rounded-control bg-canvas p-3 font-semibold">{problem}</p>}
      <div className="grid grid-cols-2 gap-3"><Button variant="secondary" onClick={onClose}>{problem ? 'Close' : 'Not now'}</Button><Button disabled={busy} onClick={ask}>{busy ? 'Looking…' : 'Use my location'}</Button></div>
    </Sheet>
  )
}

export function App() {
  const route = useRoute()
  const { status, problem, me, toast, refresh, signOut } = useApp()
  const [category, setCategory] = useState<CategoryId | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [checkingIn, setCheckingIn] = useState<string | null>(null)
  const [locating, setLocating] = useState(false)
  const [here, setHere] = useState<{ x: number; y: number } | null>(null)
  const [replay, setReplay] = useState(false)
  const checkInPlace = checkingIn ? placeById(checkingIn) : undefined
  const form = route.screen === 'sign-in' || route.screen === 'sign-up' || route.screen === 'forgot'

  /* Someone who signs in has no use for the sign-in page. */
  useEffect(() => { if (status === 'in' && form) go('map') }, [status, form])

  const say = <div role="status" className="pointer-events-none fixed inset-x-4 bottom-24 z-30 flex justify-center">{toast && <p className="toast rounded-control bg-brand px-4 py-3 text-center text-small font-semibold text-on-brand shadow-float">{toast}</p>}</div>
  const page = (content: ReactNode) => <><TownArt />{content}{say}</>

  if (status === 'starting') return page(<main className="on-brand grid h-dvh place-items-center bg-brand text-on-brand"><span role="status" aria-label="Loading around"><Mark size={96} /></span></main>)
  if (status === 'failed') return page(<main className="grid h-dvh place-items-center bg-surface"><div><ErrorState title="around can't load your account" body={problem} onRetry={() => void refresh()} /><p className="px-6 text-center text-small text-muted">Need help? <Mail about="Help with my account" /></p><Button variant="quiet" block onClick={() => void signOut()}>Sign out</Button></div></main>)
  if (status === 'recovery') return page(<NewPassword />)
  if (me && !me.username) return page(<ProfileSetup />)
  if (me && !me.onboarded) return page(<Onboarding replay={false} onDone={() => go('map')} />)
  if (replay) return page(<Onboarding replay onDone={() => setReplay(false)} />)
  if (!me && form) return page(route.screen === 'sign-in' ? <SignIn /> : route.screen === 'sign-up' ? <SignUp /> : <Forgot />)
  /* around needs an account. Visitors can still open a shared place, and read the privacy notice, terms and help. */
  const open = ['place', 'privacy', 'terms', 'help'].includes(route.screen)
  if (!me && accountsReady && !open) return page(<Welcome onSignUp={() => go('sign-up')} onSignIn={() => go('sign-in')} />)

  const screen = (r: Route) => {
    switch (r.screen) {
      case 'explore': return <ExploreScreen onCategory={(c) => { setCategory(c); setSelected(null); go('map') }} />
      case 'check-in': return <CheckInScreen onPick={setCheckingIn} here={here} onLocate={() => setLocating(true)} />
      case 'friends':
      case 'activity': return <FriendsScreen key={r.screen} view={r.screen} />
      case 'badges': return <BadgesScreen />
      case 'profile': return <ProfileScreen />
      case 'people': return me ? <PeopleScreen /> : <Missing />
      case 'settings': return me ? <SettingsScreen /> : <Missing />
      case 'passport': return <PassportScreen />
      case 'notifications': return <NotificationsScreen />
      case 'moderation': return me?.moderator ? <ModerationScreen /> : <Missing />
      case 'console': return me?.founder ? <ConsoleScreen /> : <Missing />
      case 'privacy': return <Privacy />
      case 'terms': return <Terms />
      case 'help': return <Help onReplay={() => setReplay(true)} />
      case 'place': {
        const place = placeById(r.id)
        return place ? <PlaceScreen key={place.id} place={place} onCheckIn={() => setCheckingIn(place.id)} onShowMap={() => { setCategory(null); setSelected(place.id); go('map') }} /> : <Missing />
      }
      case 'person': return me ? <PersonScreen key={r.id} id={r.id} /> : <Missing />
      case 'collection': {
        const collection = everyCollection.find((c) => c.id === r.id)
        return collection ? <CollectionScreen key={collection.id} collection={collection} /> : <Missing />
      }
      default: return <MapScreen category={category} setCategory={setCategory} selected={selected} setSelected={setSelected} onCheckIn={setCheckingIn} here={here} onLocate={() => setLocating(true)} />
    }
  }

  return page(
    <AppShell route={route}>
      {screen(route)}
      {checkInPlace && <CheckInSheet key={checkInPlace.id} place={checkInPlace} onClose={() => setCheckingIn(null)} />}
      {me && <WhatsNew />}
      {locating && <LocateSheet onClose={() => setLocating(false)} onFound={(at) => { setHere(at); setLocating(false) }} />}
    </AppShell>,
  )
}
