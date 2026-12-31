import { useState } from 'react'
import { photos } from '../data/photos'
import type { PhotoId, Place } from '../data/types'
import { Icon } from './Icons'
import { MiniMap } from './TownMap'

/*
  One photo, three file sizes. The browser picks the smallest that looks sharp and loads it only
  when it is about to appear.
*/
export function Photo({ id, size, className = '', eager = false, decorative = false }: { id: PhotoId; size: 'thumb' | 'card' | 'wide'; className?: string; eager?: boolean; decorative?: boolean }) {
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading')
  const base = `photos/${id}`
  if (state === 'failed') return <span className={`grid size-full place-items-center bg-brand text-on-brand ${className}`}><Icon name="camera" size={size === 'thumb' ? 26 : 44} /></span>
  return (
    <img
      src={size === 'thumb' ? `${base}-thumb.webp` : `${base}-480.webp`}
      srcSet={size === 'thumb' ? undefined : `${base}-480.webp 480w, ${base}-960.webp 960w`}
      sizes={size === 'wide' ? '(min-width: 700px) 672px, 100vw' : '240px'}
      alt={decorative ? '' : photos[id].alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      draggable={false}
      onLoad={() => setState('ready')}
      onError={() => setState('failed')}
      className={`size-full object-cover ${state === 'loading' ? 'skeleton' : ''} ${className}`}
    />
  )
}

/** A place's picture. We have no real venue photos yet, so it is either a labelled illustrative photo or the real map. */
export function Cover({ place, size, eager = false }: { place: Place; size: 'thumb' | 'card' | 'wide'; eager?: boolean }) {
  if (!place.photo) return <MiniMap places={[place]} centre={{ x: place.x, y: place.y - (size === 'thumb' ? 40 : 0) }} zoom={size === 'thumb' ? 0.3 : 0.42} label={`Map around ${place.name}`} />
  return (
    <span className="relative block size-full">
      <Photo id={place.photo} size={size} eager={eager} decorative />
      {size === 'card' && <span className="absolute top-2 left-2 rounded bg-surface/92 px-1.5 text-[0.6875rem] font-semibold text-muted">Illustration</span>}
    </span>
  )
}
