import { useState } from 'react'
import { AppShell } from './components/AppShell'
import { CheckInSheet } from './components/CheckInSheet'
import { EmptyState, Button } from './components/ui'
import { collections } from './data/sample'
import type { CategoryId } from './data/types'
import { go, useRoute } from './router'
import type { Route } from './router'
import { BadgesScreen } from './screens/BadgesScreen'
import { CheckInScreen } from './screens/CheckInScreen'
import { DesignSystem } from './screens/DesignSystem'
import { CollectionScreen, ExploreScreen } from './screens/ExploreScreen'
import { FriendScreen, FriendsScreen } from './screens/FriendsScreen'
import { MapScreen } from './screens/MapScreen'
import { PlaceScreen } from './screens/PlaceScreen'
import { PassportScreen, ProfileScreen } from './screens/ProfileScreen'
import { Welcome } from './screens/Welcome'
import { placeById, useApp } from './state'

const Missing = () => <div className="grid h-full place-items-center"><EmptyState icon="search" title="That page isn't here" body="It may have been removed, or the link may be wrong." action={<Button onClick={() => go('map')}>Go to the map</Button>} /></div>

export function App() {
  const route = useRoute()
  const { friends, welcomed, setWelcomed, toast } = useApp()
  const [category, setCategory] = useState<CategoryId | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [checkingIn, setCheckingIn] = useState<string | null>(null)
  const checkInPlace = checkingIn ? placeById(checkingIn) : undefined

  if (!welcomed) return <Welcome onStart={() => { go('map'); setWelcomed(true) }} />

  const screen = (r: Route) => {
    switch (r.screen) {
      case 'map': return <MapScreen category={category} setCategory={setCategory} selected={selected} setSelected={setSelected} onCheckIn={setCheckingIn} />
      case 'explore': return <ExploreScreen onCategory={(c) => { setCategory(c); setSelected(null); go('map') }} />
      case 'check-in': return <CheckInScreen onPick={setCheckingIn} />
      case 'friends':
      case 'activity': return <FriendsScreen key={r.screen} view={r.screen} />
      case 'badges': return <BadgesScreen />
      case 'profile': return <ProfileScreen />
      case 'passport': return <PassportScreen />
      case 'design-system': return <DesignSystem />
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
    }
  }

  return (
    <AppShell route={route}>
      {screen(route)}
      {checkInPlace && <CheckInSheet key={checkInPlace.id} place={checkInPlace} onClose={() => setCheckingIn(null)} />}
      <div role="status" className="pointer-events-none absolute inset-x-4 bottom-20 z-30 flex justify-center">{toast && <p className="toast rounded-control bg-brand px-4 py-3 text-center text-small font-semibold text-on-brand shadow-float">{toast}</p>}</div>
    </AppShell>
  )
}
