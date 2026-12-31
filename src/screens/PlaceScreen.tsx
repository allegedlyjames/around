import type { ReactNode } from 'react'
import { ActivityCard, Heading, listNames, PlaceCard, RatingLine, ReviewCard, Stars, TipCard } from '../components/cards'
import { Icon } from '../components/Icons'
import type { IconName } from '../components/Icons'
import { CategoryTile } from '../components/MapMarker'
import { Photo } from '../components/Photo'
import { MiniMap } from '../components/TownMap'
import { AvatarStack, Button, Card, IconButton } from '../components/ui'
import { photos } from '../data/photos'
import { places, sampleReviews, sampleTips } from '../data/sample'
import type { Place } from '../data/types'
import { back, useScrollMemory } from '../router'
import { ratingOf, useApp } from '../state'

const Fact = ({ icon, label, children }: { icon: IconName; label: string; children: ReactNode }) => (
  <div className="flex gap-3 px-4 py-3">
    <span className="text-action"><Icon name={icon} size={22} /></span>
    <div><dt className="text-small text-muted">{label}</dt><dd>{children}</dd></div>
  </div>
)

export function PlaceScreen({ place, onCheckIn, onShowMap }: { place: Place; onCheckIn: () => void; onShowMap: () => void }) {
  const { feed, peopleAt, saved, toggleSaved, say } = useApp()
  const scroller = useScrollMemory(`place-${place.id}`)
  const people = peopleAt(place.id)
  const visits = feed.filter((c) => c.placeId === place.id)
  const reviews = sampleReviews.filter((r) => r.placeId === place.id)
  const tips = sampleTips.filter((t) => t.placeId === place.id)
  const rating = ratingOf(place.id)
  const on = saved.includes(place.id)
  const nearby = places.filter((p) => p.id !== place.id).sort((a, b) => Math.hypot(a.x - place.x, a.y - place.y) - Math.hypot(b.x - place.x, b.y - place.y)).slice(0, 4)

  const share = async () => {
    const words = `${place.name}, ${place.neighbourhood}. Found on around.`
    try {
      await navigator.clipboard.writeText(window.top === window ? `${words} ${window.location.href}` : words)
      say('Copied. Paste it anywhere to share.')
    } catch {
      say("Copying is blocked here, so this place can't be shared from the preview.")
    }
  }

  return (
    <div className="flex h-full flex-col bg-canvas">
      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-2xl pb-10">
          <header className="relative h-84 overflow-hidden bg-brand text-on-photo md:rounded-b-card">
            <Photo id={place.photos[0]} size="wide" category={place.category} eager />
            <span className="scrim absolute inset-0" />
            <div className="absolute inset-x-0 top-0 flex justify-between p-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
              <IconButton icon="back" label="Back" onClick={back} className="bg-surface/92 text-brand" />
              <IconButton icon="share" label={`Share ${place.name}`} onClick={() => void share()} className="bg-surface/92 text-brand" />
            </div>
            <div className="absolute inset-x-4 bottom-4">
              <h1 className="text-[2rem] leading-[1.05] font-extrabold tracking-tight text-balance">{place.name}</h1>
              <p className="mt-1.5">{place.kind}, {place.neighbourhood}</p>
              <p className="mt-1"><RatingLine placeId={place.id} onPhoto /></p>
            </div>
          </header>

          <div className="flex flex-col gap-8 px-4 pt-4">
            <section>
              {people.length > 0 && <p className="mb-4 flex items-center gap-3 rounded-card bg-surface p-3"><AvatarStack people={people} size={40} /><span><strong>{listNames(people)}</strong> checked in recently</span></p>}
              <p className="text-title leading-snug font-bold text-balance">{place.blurb}</p>
              <p className="mt-2">{place.about}</p>
            </section>

            <section aria-label="Photos">
              <div className="carousel -mx-4 px-4">
                {[...place.photos.slice(1), place.photos[0]].map((id) => <figure key={id} className="w-72"><div className="aspect-[3/2] overflow-hidden rounded-card"><Photo id={id} size="card" category={place.category} /></div><figcaption className="mt-1.5 text-small text-muted">Illustrative photo by {photos[id].by}</figcaption></figure>)}
              </div>
            </section>

            {tips.length > 0 && <section><Heading>Good to know</Heading><div className="flex flex-col gap-3">{tips.map((t) => <TipCard key={t.id} tip={t} />)}</div></section>}

            <section>
              <Heading>Reviews</Heading>
              {rating ? (
                <div className="flex flex-col gap-3">
                  <p className="flex items-center gap-3"><span className="text-[2.5rem] leading-none font-extrabold tracking-tight">{rating.stars.toFixed(1)}</span><span><Stars value={rating.stars} size={20} /><span className="block text-small text-muted">From {rating.count} sample {rating.count === 1 ? 'review' : 'reviews'}</span></span></p>
                  {reviews.map((r) => <ReviewCard key={r.id} review={r} />)}
                </div>
              ) : <p className="text-muted">No reviews yet, so there's no rating. Writing reviews opens in Phase 5.</p>}
            </section>

            <section>
              <Heading>Recent check-ins</Heading>
              {visits.length ? <div className="flex flex-col gap-3">{visits.slice(0, 4).map((c) => <ActivityCard key={c.id} item={c} atPlace />)}</div> : <p className="text-muted">Nobody you know has checked in here yet. You could be first.</p>}
            </section>

            <section>
              <Heading>About</Heading>
              <Card className="overflow-hidden">
                <button type="button" onClick={onShowMap} aria-label={`Show ${place.name} on the map`} className="block h-40 w-full"><MiniMap places={[place]} centre={place} zoom={0.75} label={`Sample map around ${place.name}`} /></button>
                <dl className="divide-y divide-line">
                  <Fact icon="recentre" label="Address">{place.address}</Fact>
                  <Fact icon="calendar" label="Hours">Not verified yet</Fact>
                  <Fact icon="activity" label="Website and phone">Not added yet</Fact>
                </dl>
              </Card>
              <div className="mt-3 flex items-center gap-3 text-small text-muted"><CategoryTile category={place.category} size={36} /><p>This is an invented sample place. Its photos, people and reviews are examples.</p></div>
            </section>

            <section><Heading>Nearby</Heading><div className="carousel -mx-4 px-4">{nearby.map((p) => <PlaceCard key={p.id} place={p} />)}</div></section>
          </div>
        </div>
      </div>
      <div className="z-10 border-t border-line bg-surface px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto grid max-w-2xl grid-cols-[1fr_2fr] gap-3">
          <Button variant="secondary" aria-pressed={on} onClick={() => toggleSaved(place.id)}><Icon name="save" size={20} filled={on} />{on ? 'Saved' : 'Save'}</Button>
          <Button onClick={onCheckIn}>Check in</Button>
        </div>
      </div>
    </div>
  )
}
