import { Fragment } from 'react'
import { Screen } from '../components/AppShell'
import { CollectionCard, FeatureCard, Heading, PlaceCard, PlaceRow } from '../components/cards'
import { CategoryTile } from '../components/MapMarker'
import { Cover, Photo } from '../components/Photo'
import { Button, Card, IconButton } from '../components/ui'
import { categories, collections, listed, placeById, places } from '../data/places'
import { town, visiting } from '../data/towns'
import { TownSwitch } from '../components/TownSwitch'
import { MiniMap } from '../components/TownMap'
import type { CategoryId, Collection } from '../data/types'
import { back, go, useScrollMemory } from '../router'
import { useApp } from '../state'
import { SuggestPlace } from './SuggestPlace'

const pick = (...ids: string[]) => ids.flatMap(listed)

export function ExploreScreen({ onCategory }: { onCategory: (c: CategoryId) => void }) {
  const { peopleAt, saved } = useApp()
  const visited = places.filter((p) => peopleAt(p.id).length)
  const kept = saved.flatMap((id) => placeById(id) ?? [])
  const open = (id: string) => go(`place-${id}`)
  return (
    <Screen title="Explore" flush>
      <header>
        <div className="relative h-76 overflow-hidden bg-brand text-on-photo sm:rounded-b-card">
        {town.id === 'westlock' ? <Photo id="elevator" size="wide" eager /> : <MiniMap places={[]} centre={town.home} zoom={0.45} label="" />}
        <span className="scrim absolute inset-0" />
        <div className="absolute inset-x-4 bottom-4">
          {visiting && <p className="font-semibold">You're visiting</p>}<h2 className="text-[2.125rem] leading-[1.02] font-extrabold tracking-tight text-balance">This is {town.name}</h2>
          <p className="mt-1.5">{places.length} places to see, eat, skate and wander.</p>
        </div>
        </div>
        {town.id === 'westlock' ? <p className="px-4 pt-2 text-small text-muted">The town's last wooden grain elevator, 2013. <a href="https://www.flickr.com/photos/wilsonhui/10119990274" target="_blank" rel="noreferrer" className="underline">Photo by Wilson Hui</a>, <a href="https://creativecommons.org/licenses/by/2.0/" target="_blank" rel="noreferrer" className="underline">CC BY 2.0</a>, cropped</p> : <p className="px-4 pt-2 text-small text-muted">Drawn from the real street map, until we have a photo of {town.name} we may use.</p>}
      </header>

      <div><TownSwitch /></div>
      {visited.length > 0 && <section><Heading>Where your friends went</Heading><div className="carousel -mx-4 px-4">{visited.map((p) => <PlaceCard key={p.id} place={p} />)}</div></section>}

      <section>
        <Heading>What are you in the mood for?</Heading>
        <div className="grid auto-rows-[6.5rem] grid-cols-6 gap-2">
          {categories.map((c, i) => (
            <button key={c.id} type="button" onClick={() => onCategory(c.id)} className={`relative overflow-hidden rounded-card bg-brand text-left text-on-photo ${i < 2 || i > 3 ? 'col-span-3' : i === 2 ? 'col-span-4' : 'col-span-2'}`}>
              <Photo id={c.cover} size="card" decorative />
              <span className="scrim absolute inset-0" />
              <span className="absolute top-2 left-2"><CategoryTile category={c.id} size={32} /></span>
              <span className="absolute inset-x-2.5 bottom-2 leading-tight font-bold">{i === 3 ? c.short : c.label}</span>
            </button>
          ))}
        </div>
      </section>

      {town.explore.map(({ title, as, ids }, i) => {
        const list = pick(...ids)
        if (!list.length) return null
        return (
          <Fragment key={title}>
            <section><Heading>{title}</Heading>{as === 'cards' ? <div className="carousel -mx-4 px-4">{list.map((p) => <PlaceCard key={p.id} place={p} />)}</div> : as === 'feature' ? list.map((p) => <FeatureCard key={p.id} place={p} />) : <Card className="divide-y divide-line overflow-hidden">{list.map((p) => <PlaceRow key={p.id} place={p} onOpen={open} {...(p.rural ? { note: `${p.address}. ${p.locality}` } : {})} />)}</Card>}</section>
            {i === 0 && <section><Heading>Collections</Heading><div className="carousel -mx-4 px-4">{collections.map((c) => <CollectionCard key={c.id} collection={c} />)}</div></section>}
          </Fragment>
        )
      })}

      <section>
        <Heading>Saved for later</Heading>
        {kept.length ? <Card className="divide-y divide-line overflow-hidden">{kept.map((p) => <PlaceRow key={p.id} place={p} onOpen={open} />)}</Card> : (
          <div className="flex items-center gap-4 rounded-card border border-dashed border-muted p-4">
            <span className="flex shrink-0 -space-x-8" aria-hidden="true">{(['ramen', 'berries', 'road'] as const).map((id, i) => <span key={id} className="size-14 overflow-hidden rounded-control border-2 border-surface" style={{ transform: `rotate(${(i - 1) * 9}deg)` }}><Photo id={id} size="thumb" decorative /></span>)}</span>
            <p className="text-muted"><strong className="block text-text">No saved places</strong>Tap the bookmark on any place to keep it here.</p>
          </div>
        )}
      </section>
      <SuggestPlace />
      <p className="text-small text-muted">{places.length} places in and near {town.name} so far. Places out in the county say so. Places without a licensed photo are drawn.</p>
    </Screen>
  )
}

export function CollectionScreen({ collection }: { collection: Collection }) {
  const { checkIns } = useApp()
  const scroller = useScrollMemory(`collection-${collection.id}`)
  const list = pick(...collection.placeIds)
  const been = (id: string) => checkIns.some((c) => c.placeId === id)
  const done = list.filter((p) => been(p.id)).length
  const [cover] = list
  return (
    <div ref={scroller} className="h-full overflow-y-auto">
      <div className="mx-auto max-w-2xl pb-12">
        <header className="relative h-72 overflow-hidden bg-brand text-on-photo md:rounded-b-card">
          {cover && <Cover place={cover} size="wide" eager />}
          <span className="scrim absolute inset-0" />
          <IconButton icon="back" label="Back" onClick={back} className="absolute top-[max(0.75rem,env(safe-area-inset-top))] left-3 bg-surface/92 text-brand" />
          <div className="absolute inset-x-4 bottom-4"><h1 className="text-[2rem] leading-[1.05] font-extrabold tracking-tight">{collection.title}</h1><p className="mt-1.5">{collection.description}</p></div>
        </header>
        <div className="flex flex-col gap-4 px-4 pt-5">
          <div>
            <p className="mb-2 font-bold">{done === list.length ? "You've been to all of them" : `${done} of ${list.length} visited`}</p>
            {done === 0 && <p className="-mt-1 mb-2 text-small text-muted">Check in at any of these to start. All of them earns 25 points.</p>}
            <div className="flex gap-1.5" aria-hidden="true">{list.map((p) => <span key={p.id} className={`h-2.5 flex-1 rounded-full ${been(p.id) ? 'bg-accent' : 'bg-line'}`} />)}</div>
          </div>
          {list.map((p) => <FeatureCard key={p.id} place={p} />)}
          <Button variant="secondary" onClick={() => go('explore')}>More to explore</Button>
        </div>
      </div>
    </div>
  )
}
