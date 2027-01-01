import { useEffect, useState } from 'react'
import { openPhoto } from '../api'
import { placeById } from '../data/places'
import { town } from '../data/towns'
import { MiniMap } from './TownMap'

/** A profile cover. Without a photo it's a piece of the town's map: around a favourite place, or a spot picked from the account id. */
export function ProfileCover({ path, seed, favourite }: { path: string | null | undefined; seed: string; favourite?: string | undefined }) {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    setUrl(null)
    if (!path) return
    let here = true
    openPhoto(path, 'covers').then((u) => { if (here) setUrl(u) }, () => undefined)
    return () => { here = false }
  }, [path])
  if (url) return <img src={url} alt="" className="size-full object-cover" />
  if (path) return <span className="skeleton block size-full" />
  const spot = favourite ? placeById(favourite) : undefined
  const n = parseInt(seed.replace(/[^0-9a-f]/g, '').slice(-6) || '0', 16)
  const centre = spot && !spot.rural && spot.town === town.id ? spot : { x: town.home.x - 600 + (n % 1200), y: town.home.y - 500 + (Math.floor(n / 1200) % 1000) }
  return <MiniMap places={[]} centre={centre} zoom={0.5} label="" />
}
