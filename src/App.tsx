import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { AppShell } from './components/AppShell'
import { CheckInSheet } from './components/CheckInSheet'
import { TownArt } from './components/TownMap'
import { Button, EmptyState, ErrorState, Sheet } from './components/ui'
import { Mark } from './components/Brand'
import { collections, placeById, toMap } from './data/places'
import type { CategoryId } from './data/types'
import { go, useRoute } from './router'
import type { Route } from './router'
import { Forgot, NewPassword, ProfileSetup, SignIn, SignUp } from './screens/Account'
import { BadgesScreen } from './screens/BadgesScreen'
import { CheckInScreen } from './screens/CheckInScreen'
import { CollectionScreen, ExploreScreen } from './screens/ExploreScreen'
import { FriendScreen, FriendsScreen } from './screens/FriendsScreen'
import { Help, Privacy, Terms } from './screens/Legal'
import { ModerationScreen } from './screens/ModerationScreen'
import { NotificationsScreen } from './screens/NotificationsScreen'
import { MapScreen } from './screens/MapScreen'
import { Onboarding } from './screens/Onboarding'
import { PlaceScreen } from './screens/PlaceScreen'
import { PassportScreen, ProfileScreen } from './screens/ProfileScreen'
import { Welcome } from './screens/Welcome'
import { useApp } from './state'

const Missing = () => <div className="grid h-full place-items-center"><EmptyState icon="search" title="That page isn't here" body="It may have been removed, or the link may be wrong." action={<Button onClick={() => go('map')}>Go to the map</Button>} /></div>
const SEEN = 'around.looked'
const looked = () => { try { return localStorage.getItem(SEEN) === '1' } catch { return false } }

/** Explains first, then asks. The position never leaves the phone. */
function LocateSheet({ onClose, onFound }: { onClose: () => void; onFound: (at: { x: number; y: number }) => void }) {
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const ask = () => {
    if (!('geolocation' in navigator)) return setProblem("This browser can't find your location. You can still browse and search.")
    setBusy(true)
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const at = toMap(coords.latitude, coords.longitude)
        setBusy(false)
        if (Math.hypot(at.x, at.y) > 6000) return setProblem("You're outside Westlock, so the map will stay on the town.")
        onFound(at)
      },
      (e) => {
        setBusy(false)
        setProblem(e.code === e.PERMISSION_DENIED ? "Location is off for around. You can turn it on in your browser's settings, or just keep browsing." : "Your phone couldn't find you. Try again outside, or keep browsing.")
      },
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 60_000 },
    )
  }
  return (
    <Sheet title="Find me on the map" onClose={onClose}>
      <p>around will ask your phone where you are, once, to show you on the map and list the closest places.</p>
      <p className="text-muted">Your position stays on this phone. This doesn't send it to around or show it to friends.</p>
      {problem && <p role="alert" className="rounded-control bg-canvas p-3 font-semibold">{problem}</p>}
      <div className="grid grid-cols-2 gap-3"><Button variant="secondary" onClick={onClose}>{problem ? 'Close' : 'Not now'}</Button><Button disabled={busy} onClick={ask}>{busy ? 'Looking…' : 'Use my location'}</Button></div>
    </Sheet>
  )
}

export function App() {
  const route = useRoute()
  const { status, problem, me, friends, toast, refresh, signOut } = useApp()
  const [welcomed, setWelcomed] = useState(looked)
  const [category, setCategory] = useState<CategoryId | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [checkingIn, setCheckingIn] = useState<string | null>(null)
  const [locating, setLocating] = useState(false)
  const [here, setHere] = useState<{ x: number; y: number } | null>(null)
  const [replay, setReplay] = useState(false)
  const checkInPlace = checkingIn ? placeById(checkingIn) : undefined
  const form = route.screen === 'sign-in' || route.screen === 'sign-up' || route.screen === 'forgot'

  const enter = () => {
    try { localStorage.setItem(SEEN, '1') } catch { /* The welcome screen shows again next time. */ }
    setWelcomed(true)
  }
  /* Someone who signs in has no use for the sign-in page or the welcome screen. */
  useEffect(() => { if (status === 'in') { enter(); if (form) go('map') } }, [status, form])

  const say = <div role="status" className="pointer-events-none fixed inset-x-4 bottom-24 z-30 flex justify-center">{toast && <p className="toast rounded-control bg-brand px-4 py-3 text-center text-small font-semibold text-on-brand shadow-float">{toast}</p>}</div>
  const page = (content: ReactNode) => <><TownArt />{content}{say}</>

  if (status === 'starting') return page(<main className="on-brand grid h-dvh place-items-center bg-brand text-on-brand"><span role="status" aria-label="Loading around"><Mark size={96} /></span></main>)
  if (status === 'failed') return page(<main className="grid h-dvh place-items-center bg-surface"><div><ErrorState title="around can't load your account" body={problem} onRetry={() => void refresh()} /><Button variant="quiet" block onClick={() => void signOut()}>Sign out and browse</Button></div></main>)
  if (status === 'recovery') return page(<NewPassword />)
  if (me && !me.username) return page(<ProfileSetup />)
  if (me && !me.onboarded) return page(<Onboarding replay={false} onDone={() => go('map')} />)
  if (replay) return page(<Onboarding replay onDone={() => setReplay(false)} />)
  if (!me && form) return page(route.screen === 'sign-in' ? <SignIn /> : route.screen === 'sign-up' ? <SignUp /> : <Forgot />)
  if (!welcomed && route.screen !== 'place' && route.screen !== 'privacy' && route.screen !== 'terms') return page(<Welcome onStart={enter} onSignUp={() => go('sign-up')} onSignIn={() => go('sign-in')} />)

  const screen = (r: Route) => {
    switch (r.screen) {
      case 'explore': return <ExploreScreen onCategory={(c) => { setCategory(c); setSelected(null); go('map') }} />
      case 'check-in': return <CheckInScreen onPick={setCheckingIn} here={here} onLocate={() => setLocating(true)} />
      case 'friends':
      case 'activity': return <FriendsScreen key={r.screen} view={r.screen} />
      case 'badges': return <BadgesScreen />
      case 'profile': return <ProfileScreen />
      case 'passport': return <PassportScreen />
      case 'notifications': return <NotificationsScreen />
      case 'moderation': return me?.moderator ? <ModerationScreen /> : <Missing />
      case 'privacy': return <Privacy />
      case 'terms': return <Terms />
      case 'help': return <Help onReplay={() => setReplay(true)} />
      case 'place': {
        const place = placeById(r.id)
        return place ? <PlaceScreen key={place.id} place={place} onCheckIn={() => setCheckingIn(place.id)} onShowMap={() => { setCategory(null); setSelected(place.id); go('map') }} /> : <Missing />
      }
      case 'friend': {
        const friend = friends.find((f) => f.id === r.id)
        return friend ? <FriendScreen key={friend.id} friend={friend} /> : <Missing />
      }
      case 'collection': {
        const collection = collections.find((c) => c.id === r.id)
        return collection ? <CollectionScreen key={collection.id} collection={collection} /> : <Missing />
      }
      default: return <MapScreen category={category} setCategory={setCategory} selected={selected} setSelected={setSelected} onCheckIn={setCheckingIn} here={here} onLocate={() => setLocating(true)} />
    }
  }

  return page(
    <AppShell route={route}>
      {screen(route)}
      {checkInPlace && <CheckInSheet key={checkInPlace.id} place={checkInPlace} onClose={() => setCheckingIn(null)} />}
      {locating && <LocateSheet onClose={() => setLocating(false)} onFound={(at) => { setHere(at); setLocating(false) }} />}
    </AppShell>,
  )
}
