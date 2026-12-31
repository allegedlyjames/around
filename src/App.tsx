import { useState } from 'react'
import { AppShell } from './components/AppShell'
import { PlaceSheet } from './components/PlaceSheet'
import type { CategoryId } from './data/types'
import { go, useRoute } from './router'
import { DesignSystem } from './screens/DesignSystem'
import { MapScreen } from './screens/MapScreen'
import { BadgesScreen, CheckInScreen, ExploreScreen, FriendsScreen, ProfileScreen } from './screens/screens'
import { Welcome } from './screens/Welcome'
import { placeById, useApp } from './state'

export function App() {
  const route = useRoute()
  const { openPlaceId, openPlace, welcomed, setWelcomed } = useApp()
  const [category, setCategory] = useState<CategoryId | null>(null)
  const place = openPlaceId ? placeById(openPlaceId) : undefined

  if (!welcomed) return <Welcome onStart={() => { go('map'); setWelcomed(true) }} />

  return (
    <AppShell route={route}>
      {route === 'map' && <MapScreen category={category} setCategory={setCategory} />}
      {route === 'explore' && <ExploreScreen onCategory={(c) => { setCategory(c); go('map') }} />}
      {route === 'check-in' && <CheckInScreen onPick={openPlace} />}
      {(route === 'friends' || route === 'activity') && <FriendsScreen view={route} />}
      {route === 'badges' && <BadgesScreen />}
      {route === 'profile' && <ProfileScreen />}
      {route === 'design-system' && <DesignSystem />}
      {place && <PlaceSheet key={place.id} place={place} startAtCheckIn={route === 'check-in'} onClose={() => openPlace(null)} />}
    </AppShell>
  )
}
