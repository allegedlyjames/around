import { Screen } from '../components/AppShell'
import { CollectionCard, FeatureCard, Heading, PlaceCard, PlaceRow } from '../components/cards'
import { CategoryTile } from '../components/MapMarker'
import { Photo } from '../components/Photo'
import { Avatar, Button, Card, IconButton, SampleNote } from '../components/ui'
import { categories, collections, places } from '../data/sample'
import type { CategoryId, Collection } from '../data/types'
import { back, go, useScrollMemory } from '../router'
import { placeById, useApp } from '../state'

export function ExploreScreen({ onCategory }: { onCategory: (c: CategoryId) => void }) {
  const { peopleAt, person, saved } = useApp()
  const visited = places.filter((p) => peopleAt(p.id).length)
  const food = places.filter((p) => p.category === 'food')
  const outside = placeById('green')
  const kept = places.filter((p) => saved.includes(p.id))
  const guide = person('priya')
  return (
    <Screen title="Explore" flush>
      <button type="button" onClick={() => go('place-pond')} className="relative block h-96 overflow-hidden bg-brand text-left text-on-photo sm:rounded-b-card">
        <Photo id="heron" size="wide" category="outdoors" eager decorative />
        <span className="scrim absolute inset-0" />
        <span className="absolute inset-x-4 bottom-5">
          <span className="block text-[2.125rem] leading-[1.02] font-extrabold tracking-tight text-balance">Walk the pond before breakfast</span>
          <span className="mt-2 block max-w-sm">Twenty flat minutes, one patient heron, and nobody else about.</span>
          <span className="mt-3 flex items-center gap-2 text-small font-semibold"><Avatar person={guide} size={32} />Heron Pond Loop, as told by Priya</span>
        </span>
      </button>

      <section><Heading>Where your friends went</Heading><div className="carousel -mx-4 px-4">{visited.map((p) => <PlaceCard key={p.id} place={p} />)}</div></section>

      <section>
        <Heading>What are you in the mood for?</Heading>
        <div className="grid auto-rows-[6.5rem] grid-cols-6 gap-2">
          {categories.map((c, i) => (
            <button key={c.id} type="button" onClick={() => onCategory(c.id)} className={`relative overflow-hidden rounded-card bg-brand text-left text-on-photo ${i < 2 ? 'col-span-3 row-span-1' : 'col-span-2'}`}>
              <Photo id={c.cover} size="card" category={c.id} decorative />
              <span className="scrim absolute inset-0" />
              <span className="absolute top-2 left-2"><CategoryTile category={c.id} size={32} /></span>
              <span className={`absolute inset-x-2.5 bottom-2 leading-tight font-bold ${i < 2 ? '' : 'text-small'}`}>{i < 2 ? c.label : c.short}</span>
            </button>
          ))}
        </div>
      </section>

      <section><Heading>Hand-picked collections</Heading><div className="carousel -mx-4 px-4">{collections.map((c) => <CollectionCard key={c.id} collection={c} />)}</div></section>

      <section><Heading>Eat and drink</Heading><Card className="divide-y divide-line overflow-hidden">{food.map((p) => <PlaceRow key={p.id} place={p} onOpen={(id) => go(`place-${id}`)} />)}</Card></section>

      {outside && <section><Heading>Easy to walk past</Heading><FeatureCard place={outside} /></section>}

      <section>
        <Heading>Saved for later</Heading>
        {kept.length ? <Card className="divide-y divide-line overflow-hidden">{kept.map((p) => <PlaceRow key={p.id} place={p} onOpen={(id) => go(`place-${id}`)} />)}</Card> : (
          <div className="flex items-center gap-4 rounded-card border border-dashed border-muted p-4">
            <span className="flex shrink-0 -space-x-8">{(['ramen', 'records', 'road'] as const).map((id, i) => <span key={id} className="size-14 overflow-hidden rounded-control border-2 border-surface" style={{ transform: `rotate(${(i - 1) * 9}deg)` }}><Photo id={id} size="thumb" decorative /></span>)}</span>
            <p className="text-muted"><strong className="block text-text">Nothing saved yet</strong>Tap the bookmark on any place to keep it here.</p>
          </div>
        )}
      </section>
      <SampleNote>All of these places are invented, and the photos are illustrative. Verified Westlock places arrive in Phase 5.</SampleNote>
    </Screen>
  )
}

export function CollectionScreen({ collection }: { collection: Collection }) {
  const { checkIns } = useApp()
  const scroller = useScrollMemory(`collection-${collection.id}`)
  const list = collection.placeIds.flatMap((id) => placeById(id) ?? [])
  const been = (id: string) => checkIns.some((c) => c.placeId === id)
  const done = list.filter((p) => been(p.id)).length
  const cover = list[1]?.photos[0] ?? 'road'
  return (
    <div ref={scroller} className="h-full overflow-y-auto">
      <div className="mx-auto max-w-2xl pb-12">
        <header className="relative h-72 overflow-hidden bg-brand text-on-photo md:rounded-b-card">
          <Photo id={cover} size="wide" eager decorative />
          <span className="scrim absolute inset-0" />
          <IconButton icon="back" label="Back" onClick={back} className="absolute top-[max(0.75rem,env(safe-area-inset-top))] left-3 bg-surface/92 text-brand" />
          <div className="absolute inset-x-4 bottom-4"><h1 className="text-[2rem] leading-[1.05] font-extrabold tracking-tight">{collection.title}</h1><p className="mt-1.5">{collection.description}</p></div>
        </header>
        <div className="flex flex-col gap-4 px-4 pt-5">
          <div>
            <p className="mb-2 font-bold">{done === list.length ? "You've been to all of them" : `${done} of ${list.length} visited`}</p>
            <div className="flex gap-1.5" aria-hidden="true">{list.map((p) => <span key={p.id} className={`h-2.5 flex-1 rounded-full ${been(p.id) ? 'bg-accent' : 'bg-line'}`} />)}</div>
          </div>
          {list.map((p) => <FeatureCard key={p.id} place={p} />)}
          <Button variant="secondary" onClick={() => go('explore')}>More to explore</Button>
        </div>
      </div>
    </div>
  )
}
