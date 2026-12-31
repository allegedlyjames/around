import { useEffect, useState } from 'react'
import { openPhoto } from '../api'
import { photos } from '../data/photos'
import type { PhotoId, Place } from '../data/types'
import { Icon } from './Icons'
import { PlaceArt } from './PlaceArt'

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

/** A place's picture: a real, credited photo when we have one, otherwise a drawing for its category. */
export function Cover({ place, size, eager = false }: { place: Place; size: 'thumb' | 'card' | 'wide'; eager?: boolean }) {
  const [failed, setFailed] = useState(false)
  const shot = place.shots?.[0]
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    if (!shot) return setUrl(null)
    let here = true
    openPhoto(shot.path, 'place-photos').then((u) => { if (here) setUrl(u) }, () => { if (here) setUrl(null) })
    return () => { here = false }
  }, [shot?.path]) // eslint-disable-line
  if (shot && url) return <img src={url} alt={place.name} className="size-full object-cover" />
  if (!place.photo || failed) return <PlaceArt place={place} />
  return <img src={`places/${place.id}-${size === 'wide' ? 960 : 480}.webp`} alt={place.name} loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => setFailed(true)} className="size-full object-cover" />
}
