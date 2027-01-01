import { useState } from 'react'
import type { ReactNode } from 'react'
import { ActivityCard, BlankRow, Heading, listNames, PlaceCard, Stars } from '../components/cards'
import { Icon } from '../components/Icons'
import type { IconName } from '../components/Icons'
import { Cover } from '../components/Photo'
import { PictureSheet } from '../components/PictureSheet'
import { MiniMap } from '../components/TownMap'
import { AvatarStack, Button, Card, IconButton } from '../components/ui'
import { places } from '../data/places'
import { town, townNamed, visitTown } from '../data/towns'
import type { Place } from '../data/types'
import { back, go, useScrollMemory } from '../router'
import { useApp } from '../state'
import { Voices } from './Voices'

const Fact = ({ icon, label, children }: { icon: IconName; label: string; children: ReactNode }) => (
  <div className="flex gap-3 px-4 py-3">
    <span className="text-action"><Icon name={icon} size={22} /></span>
    <div className="min-w-0"><dt className="text-small text-muted">{label}</dt><dd className="break-words">{children}</dd></div>
  </div>
)
const site = (url: string) => new URL(url).hostname.replace(/^www\./, '')
const day = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })
const Out = ({ href, children }: { href: string; children: ReactNode }) => <a href={href} target="_blank" rel="noreferrer" className="font-semibold text-action underline underline-offset-2">{children}</a>

const Quick = ({ icon, href, children }: { icon: IconName; href: string; children: ReactNode }) => <a href={href} {...(href.startsWith('tel:') ? {} : { target: '_blank', rel: 'noreferrer' })} className="flex min-h-11 shrink-0 items-center gap-2 rounded-control border border-line bg-surface px-3 text-small font-semibold text-action"><Icon name={icon} size={18} />{children}</a>

const trust = { official: { title: 'From an official source', body: 'These details come from the owner, or the town, county or province that runs it.' }, mapped: { title: 'From OpenStreetMap', body: "Volunteers mapped this place. We haven't confirmed it with the owner." }, listed: { title: 'Not confirmed', body: "This place appears in a public listing. We haven't confirmed that it's open or that the details are right, so call or look before you go." }, local: { title: 'Confirmed open by around', body: "Someone from around says it's open. The address comes from a public listing, so call ahead about hours." } }

export function PlaceScreen({ place, onCheckIn, onShowMap }: { place: Place; onCheckIn: () => void; onShowMap: () => void }) {
  const { me, feed, peopleAt, saved, toggleSaved, say } = useApp()
  const [adding, setAdding] = useState(false)
  const scroller = useScrollMemory(`place-${place.id}`)
  const people = peopleAt(place.id)
  const visits = feed.filter((c) => c.placeId === place.id)
  const on = saved.includes(place.id)
  const nearby = (place.town === town.id && !place.rural ? places : []).filter((p) => p.id !== place.id && !p.rural).sort((a, b) => Math.hypot(a.x - place.x, a.y - place.y) - Math.hypot(b.x - place.x, b.y - place.y)).slice(0, 5)

  const near = townNamed(place.town)?.name ?? ''
  const find = place.locality === near ? `${place.name}, ${place.address}, ${near}, Alberta` : `${place.name}, ${near}, Alberta`
  const share = async () => {
    const url = `${window.location.origin}${window.location.pathname}#place-${place.id}`
    try {
      if (navigator.share) return await navigator.share({ title: `${place.name} on around`, url })
      await navigator.clipboard.writeText(`${place.name}, ${place.address}, ${place.locality} ${url}`)
      say('Link copied')
    } catch (e) {
      if (!(e instanceof Error && e.name === 'AbortError')) say("This browser won't let around share or copy.")
    }
  }

  return (
    <div className="flex h-full flex-col bg-canvas">
      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-2xl pb-10">
          <header className="relative h-72 overflow-hidden bg-brand text-on-photo md:rounded-b-card">
            <Cover place={place} size="wide" eager />
            <span className="scrim absolute inset-0" />
            <div className="absolute inset-x-0 top-0 flex justify-between p-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
              <IconButton icon="back" label="Back" onClick={back} className="bg-surface/92 text-brand" />
              <IconButton icon="share" label={`Share ${place.name}`} onClick={() => void share()} className="bg-surface/92 text-brand" />
            </div>
            <div className="absolute inset-x-4 bottom-4">
              <h1 className="text-[2rem] leading-[1.05] font-extrabold tracking-tight text-balance">{place.name}</h1>
              <p className="mt-1.5">{place.kind}{(place.rural || place.town !== town.id) && `, ${place.locality}`}</p>
              <p className="mt-1 text-small"><Stars id={place.id} /></p>
            </div>
          </header>
          <p className="px-4 pt-2 text-small text-muted">{place.shots?.[0] ? <>Photo by {place.shots[0].credit}, shared with permission.</> : place.photo ? <>Photo by {place.photo.by}, {place.photo.licence}. <Out href={place.photo.source}>Source</Out></> : 'A drawing, not this place. We only show photos we have permission to use.'} {me && <button type="button" onClick={() => setAdding(true)} className="py-1 font-semibold text-action underline underline-offset-2">Add a photo</button>}</p>
          {adding && <PictureSheet kind="place" place={place} onClose={() => setAdding(false)} />}

          <div className="flex flex-col gap-8 px-4 pt-4">
            <section>
              {people.length > 0 && <p className="mb-4 flex items-center gap-3 rounded-card bg-surface p-3"><AvatarStack people={people} size={40} /><span><strong>{listNames(people)}</strong> checked in recently</span></p>}
              <p className="text-title leading-snug font-semibold">{place.about}</p>
            </section>

            <nav aria-label={`Open ${place.name} elsewhere`} className="-mx-4 flex gap-2 overflow-x-auto px-4 no-scrollbar">
              <Quick icon="recentre" href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(find)}`}>Directions</Quick>
              {place.phone && <Quick icon="phone" href={`tel:+1${place.phone.replace(/\D/g, '')}`}>Call</Quick>}
              {place.website && <Quick icon="link" href={place.website}>Website</Quick>}
              <Quick icon="camera" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(find)}`}>Photos on Google Maps</Quick>
              <Quick icon="map" href={`https://maps.apple.com/?q=${encodeURIComponent(find)}`}>Apple Maps</Quick>
            </nav>

            <section>
              <Heading>Details</Heading>
              <Card className="overflow-hidden">
                <dl className="divide-y divide-line">
                  <Fact icon="recentre" label="Address">{place.address}{place.address !== place.locality && `, ${place.locality}`}, Alberta{place.pin === 'approximate' && <span className="block text-small text-muted">The pin is approximate, placed from the address.</span>}</Fact>
                  <Fact icon="calendar" label="Hours">{place.hours ? <>{place.hours.map((h) => <span key={h} className="block">{h}</span>)}{place.hoursNote && <span className="mt-1 block text-small text-muted">{place.hoursNote}</span>}</> : 'Hours not available'}</Fact>
                  <Fact icon="phone" label="Phone">{place.phone ? <a href={`tel:+1${place.phone.replace(/\D/g, '')}`} className="font-semibold text-action underline underline-offset-2">{place.phone}</a> : 'Not available'}</Fact>
                  <Fact icon="link" label="Website">{place.website ? <Out href={place.website}>{site(place.website)}</Out> : 'Not available'}</Fact>
                </dl>
              </Card>
              <div className="mt-3 flex gap-3 rounded-card border border-line bg-surface p-4">
                <span className={place.status === 'listed' ? 'text-danger' : 'text-action'}><Icon name={place.status === 'listed' ? 'alert' : 'check'} size={24} /></span>
                <p className="text-small text-muted"><strong className="block text-body text-text">{trust[place.status].title}</strong>{trust[place.status].body} Checked {day(place.checked)}{place.source.startsWith('http') && <> at <Out href={place.source}>{site(place.source)}</Out></>}.</p>
              </div>
            </section>

            <Voices place={place} onCheckIn={onCheckIn} />
            <section>
              <Heading>You and your friends here</Heading>
              {visits.length ? <div className="flex flex-col gap-3">{visits.slice(0, 5).map((c) => <ActivityCard key={c.id} item={c} atPlace />)}</div> : <BlankRow art="boots" title="No check-ins to show" body={me ? "You haven't been here yet, and no friend has shared a visit in the last 30 days." : "Sign in to see your own, and your friends'."} />}
            </section>
            <section>
              <Heading>On the map</Heading>
              {place.rural || place.town !== town.id ? <p className="text-muted">{place.town !== town.id ? `This is in ${townNamed(place.town)?.name ?? 'another town'}, so it isn't on your ${town.name} map.` : `This is out in the ${place.locality}, past the edge of the town map.`} Use Directions to find it.{place.town !== town.id && <> You can still check in when you're there. <button type="button" onClick={() => visitTown(place.town)} className="py-1 font-semibold text-action underline underline-offset-2">Open the {townNamed(place.town)?.name} map</button></>}</p> : <Card className="overflow-hidden">
                <button type="button" onClick={onShowMap} aria-label={`Show ${place.name} on the map`} className="block h-40 w-full"><MiniMap places={[place]} centre={place} zoom={0.36} label={`Map around ${place.name}`} /></button>
              </Card>}
            </section>
            {nearby.length > 0 && <section><Heading>Nearby</Heading><div className="carousel -mx-4 px-4">{nearby.map((p) => <PlaceCard key={p.id} place={p} />)}</div></section>}
          </div>
        </div>
      </div>
      <div className="z-10 border-t border-line bg-surface px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto grid max-w-2xl grid-cols-[1fr_2fr] gap-3">
          <Button variant="secondary" aria-pressed={on} onClick={() => (me ? toggleSaved(place.id) : go('sign-up'))}><Icon name="save" size={20} filled={on} />{on ? 'Saved' : 'Save'}</Button>
          <Button onClick={onCheckIn}>Check in</Button>
        </div>
      </div>
    </div>
  )
}
