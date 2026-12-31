import { useState } from 'react'
import { photos } from '../data/photos'
import type { CategoryId, PhotoId } from '../data/types'
import { categoryColour } from './MapMarker'
import { Icon } from './Icons'

/*
  One photo, three file sizes. The browser picks the smallest that looks sharp, loads it only
  when it is about to appear, and falls back to a drawn panel if it can't be loaded.
*/
export function Photo({ id, size, category, className = '', eager = false, decorative = false }: { id: PhotoId; size: 'thumb' | 'card' | 'wide'; category?: CategoryId; className?: string; eager?: boolean; decorative?: boolean }) {
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading')
  const base = `photos/${id}`
  const { alt } = photos[id]
  if (state === 'failed') {
    return (
      <span role={decorative ? undefined : 'img'} aria-label={decorative ? undefined : 'Photo unavailable'} className={`grid size-full place-items-center text-on-photo ${className}`} style={{ background: category ? categoryColour(category) : 'var(--role-brand)' }}>
        <Icon name={category ?? 'camera'} size={size === 'thumb' ? 26 : 44} />
      </span>
    )
  }
  return (
    <img
      src={size === 'thumb' ? `${base}-thumb.webp` : `${base}-480.webp`}
      srcSet={size === 'thumb' ? undefined : `${base}-480.webp 480w, ${base}-960.webp 960w`}
      sizes={size === 'wide' ? '(min-width: 700px) 672px, 100vw' : '240px'}
      alt={decorative ? '' : alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      draggable={false}
      onLoad={() => setState('ready')}
      onError={() => setState('failed')}
      className={`size-full object-cover ${state === 'loading' ? 'skeleton' : ''} ${className}`}
    />
  )
}
