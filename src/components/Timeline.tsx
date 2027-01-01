import { badges } from '../data/badges'
import { placeById } from '../data/places'
import type { Audience } from '../data/types'
import { go } from '../router'
import { dayAgo, timeAgo } from '../state'
import { audienceIcon, audienceName, Blank } from './cards'
import { BadgeArt } from './BadgeArt'
import { Icon } from './Icons'
import type { IconName } from './Icons'
import { Cover } from './Photo'
import { Spot } from './PlaceArt'

export interface Happening { kind: 'check_in' | 'badge' | 'mayor' | 'pick' | 'save' | 'list' | 'photo' | 'review' | 'tip'; at: string; place?: string; badge?: string; text?: string; stars?: number; audience?: Audience }
const icons: Record<Happening['kind'], IconName> = { check_in: 'check', badge: 'badges', mayor: 'star', pick: 'heart', save: 'save', list: 'explore', photo: 'camera', review: 'pencil', tip: 'bulb' }

function words(h: Happening, at: string): string {
  switch (h.kind) {
    case 'check_in': return `Checked in at ${at}`
    case 'mayor': return `Became mayor of ${at}`
    case 'pick': return `Recommended ${at}`
    case 'save': return `Saved ${at}`
    case 'photo': return `Added a photo of ${at}`
    case 'review': return `Gave ${at} ${h.stars ?? 0} of 5 stars`
    case 'tip': return `Left a tip at ${at}`
    case 'list': return `Made a collection, ${h.text ?? ''}`
    case 'badge': return `Earned ${badges.find((b) => b.id === h.badge)?.name ?? 'a badge'}`
  }
}

/** What really happened, newest first, along one line. Strangers only ever get days. */
export function Timeline({ items, times, empty }: { items: Happening[]; times: 'all' | 'check-ins' | 'never'; empty: { title: string; body: string; action?: string; onAction?: () => void } }) {
  const shown = items.filter((h) => (h.kind === 'badge' ? badges.some((b) => b.id === h.badge) : h.kind === 'list' || placeById(h.place ?? '')))
  if (!shown.length) return <Blank art={<Spot art="signpost" />} {...empty} />
  return (
    <ol className="relative flex flex-col gap-5 before:absolute before:inset-y-4 before:left-[1.1875rem] before:w-0.5 before:bg-line">
      {shown.map((h, i) => {
        const place = placeById(h.place ?? '')
        const badge = badges.find((b) => b.id === h.badge)
        const quote = h.kind !== 'list' ? h.text : undefined
        const time = times === 'all' || (times === 'check-ins' && h.kind === 'check_in') ? timeAgo(h.at) : dayAgo(h.at)
        const inside = (
          <>
            <span className="min-w-0 flex-1">
              <span className="block leading-snug font-semibold">{words(h, place?.name ?? '')}</span>
              {quote && <span className="mt-0.5 line-clamp-3 block break-words">{quote}</span>}
              <span className="mt-0.5 flex items-center gap-1 text-small text-muted">{time}{h.audience && <><Icon name={audienceIcon[h.audience]} size={13} /><span className="sr-only">{audienceName[h.audience]}</span></>}</span>
            </span>
            {badge ? <BadgeArt badge={badge} size={56} /> : place && <span className="size-14 shrink-0 overflow-hidden rounded-control"><Cover place={place} size="thumb" /></span>}
          </>
        )
        return (
          <li key={i} className="relative flex gap-3">
            <span className={`z-1 grid size-10 shrink-0 place-items-center rounded-full border-4 border-canvas ${h.kind === 'check_in' ? 'bg-accent text-on-brand' : 'bg-brand text-on-brand'}`}><Icon name={icons[h.kind]} size={17} filled={h.kind === 'pick' || h.kind === 'save' || h.kind === 'mayor'} /></span>
            {place ? <button type="button" onClick={() => go(`place-${place.id}`)} className="flex min-h-14 min-w-0 flex-1 items-start gap-3 rounded-control pt-1.5 text-left">{inside}</button> : <div className="flex min-h-14 min-w-0 flex-1 items-start gap-3 pt-1.5">{inside}</div>}
          </li>
        )
      })}
    </ol>
  )
}
