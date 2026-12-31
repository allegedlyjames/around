import { Screen } from '../components/AppShell'
import { CollectionCard, FeatureCard, Heading, PlaceCard, PlaceRow } from '../components/cards'
import { CategoryTile } from '../components/MapMarker'
import { Photo } from '../components/Photo'
import { Button, Card, IconButton } from '../components/ui'
import { categories, collections, placeById, places } from '../data/places'
import type { CategoryId, Collection } from '../data/types'
import { back, go, useScrollMemory } from '../router'
import { useApp } from '../state'

const pick = (...ids: string[]) => ids.flatMap((id) => placeById(id) ?? [])

export function ExploreScreen({ onCategory }: { onCategory: (c: CategoryId) => void }) {
  const { peopleAt, saved } = useApp()
  const visited = places.filter((p) => peopleAt(p.id).length)
  const kept = saved.flatMap((id) => placeById(id) ?? [])
  const open = (id: string) => go(`place-${id}`)
  return (
    <Screen title="Explore" flush>
      <button type="button" onClick={() => open('tractor-museum')} className="relative block h-96 overflow-hidden bg-brand text-left text-on-photo sm:rounded-b-card">
        <Photo id="road" size="wide" eager decorative />
        <span className="scrim absolute inset-0" />
        <span className="absolute inset-x-4 bottom-5">
          <span className="block text-[2.125rem] leading-[1.02] font-extrabold tracking-tight text-balance">Look for the giant weather vane</span>
          <span className="mt-2 block max-w-sm">The Town calls it the world's largest. Under it is the Canadian Tractor Museum.</span>
          <span className="mt-3 block text-small opacity-85">Illustrative photo by Tim Gouw</span>
        </span>
      </button>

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

      <section><Heading>Eat and drink downtown</Heading><div className="carousel -mx-4 px-4">{pick('kerris', 'bloom', 'alberta-cafe', 'ramzis', 'basiles').map((p) => <PlaceCard key={p.id} place={p} />)}</div></section>
      <section><Heading>Collections</Heading><div className="carousel -mx-4 px-4">{collections.map((c) => <CollectionCard key={c.id} collection={c} />)}</div></section>
      <section><Heading>Independent shops</Heading><Card className="divide-y divide-line overflow-hidden">{pick('am-clothing', 'lous', 'butcher').map((p) => <PlaceRow key={p.id} place={p} onOpen={open} />)}</Card></section>
      <section><Heading>At the north end of 100 Avenue</Heading>{pick('whissellville').map((p) => <FeatureCard key={p.id} place={p} />)}</section>
      <section><Heading>Culture and history</Heading><Card className="divide-y divide-line overflow-hidden">{pick('pioneer-museum', 'theatre', 'art-club', 'library').map((p) => <PlaceRow key={p.id} place={p} onOpen={open} />)}</Card></section>

      <section>
        <Heading>Saved for later</Heading>
        {kept.length ? <Card className="divide-y divide-line overflow-hidden">{kept.map((p) => <PlaceRow key={p.id} place={p} onOpen={open} />)}</Card> : (
          <div className="flex items-center gap-4 rounded-card border border-dashed border-muted p-4">
            <span className="flex shrink-0 -space-x-8" aria-hidden="true">{(['ramen', 'berries', 'road'] as const).map((id, i) => <span key={id} className="size-14 overflow-hidden rounded-control border-2 border-surface" style={{ transform: `rotate(${(i - 1) * 9}deg)` }}><Photo id={id} size="thumb" decorative /></span>)}</span>
            <p className="text-muted"><strong className="block text-text">No saved places</strong>Tap the bookmark on any place to keep it here.</p>
          </div>
        )}
      </section>
      <p className="text-small text-muted">{places.length} places in the Town of Westlock so far. Photos are illustrative.</p>
    </Screen>
  )
}

export function CollectionScreen({ collection }: { collection: Collection }) {
  const { checkIns } = useApp()
  const scroller = useScrollMemory(`collection-${collection.id}`)
  const list = pick(...collection.placeIds)
  const been = (id: string) => checkIns.some((c) => c.placeId === id)
  const done = list.filter((p) => been(p.id)).length
  const cover = list.find((p) => p.photo)?.photo ?? 'road'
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
