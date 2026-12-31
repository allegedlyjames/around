import { useState } from 'react'
import type { ChangeEvent } from 'react'
import type { Audience, BadgeDefinition, Place } from '../data/types'
import { go } from '../router'
import { minutesSince, REPEAT_MINUTES, useApp } from '../state'
import { BadgeArt } from './BadgeArt'
import { listNames } from './cards'
import { Icon } from './Icons'
import { Photo } from './Photo'
import { AvatarStack, Button, IconButton, Segmented, Sheet } from './ui'

const MAX = 140
const MAX_FILE = 15 * 1024 * 1024

/* Redraws the picture small. This also drops hidden details such as where it was taken. */
async function shrink(file: File): Promise<string> {
  const image = await createImageBitmap(file)
  const ratio = Math.min(1, 900 / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(image.width * ratio)
  canvas.height = Math.round(image.height * ratio)
  const pen = canvas.getContext('2d')
  if (!pen) throw new Error('No canvas')
  pen.drawImage(image, 0, 0, canvas.width, canvas.height)
  image.close()
  return canvas.toDataURL('image/jpeg', 0.72)
}

export function CheckInSheet({ place, onClose }: { place: Place; onClose: () => void }) {
  const app = useApp()
  const [caption, setCaption] = useState('')
  const [audience, setAudience] = useState<Audience>('friends')
  const [photo, setPhoto] = useState<string | null>(null)
  const [problem, setProblem] = useState('')
  const [won, setWon] = useState<BadgeDefinition[] | null>(null)
  const people = app.peopleAt(place.id)
  const recent = app.checkIns.some((c) => c.placeId === place.id && minutesSince(c.at) < REPEAT_MINUTES)

  const pick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!/^image\/(jpeg|png|webp|heic|heif)$/.test(file.type)) return setProblem('Choose a photo (JPEG, PNG, WebP or HEIC).')
    if (file.size > MAX_FILE) return setProblem('That photo is over 15 MB. Choose a smaller one.')
    try {
      setPhoto(await shrink(file))
      setProblem('')
    } catch {
      setProblem("This phone couldn't open that photo. Try a JPEG or PNG.")
    }
  }

  if (won) {
    const [badge] = won
    return (
      <Sheet title={badge ? 'New badge' : `You're at ${place.name}`} onClose={onClose}>
        {badge ? (
          <div className="flex flex-col items-center text-center">
            <span className="badge-pop"><BadgeArt badge={badge} size={190} /></span>
            <p className="mt-3 text-display font-extrabold">{badge.name}</p>
            <p className="mt-1 text-muted">{badge.description}</p>
            {won.length > 1 && <p className="mt-3 font-semibold">And {won.length - 1} more in your collection</p>}
          </div>
        ) : (
          <div className="grid place-items-center py-2 text-brand">
            <svg width="132" height="132" viewBox="0 0 48 48" fill="none" aria-hidden="true">
              <circle cx="24" cy="24" r="17" stroke="var(--role-line)" strokeWidth="5" />
              <circle className="ring-close" cx="24" cy="24" r="17" stroke="var(--role-accent)" strokeWidth="5" pathLength="100" strokeDasharray="100" transform="rotate(-45 24 24)" />
              <circle className="dot-land" cx="36" cy="12" r="5.5" fill="var(--role-highlight)" stroke="var(--role-surface)" strokeWidth="1.5" />
              <path d="m17.5 24.5 4.5 4.5 8.5-9.5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        )}
        <p role="status" className="text-center text-small text-muted">You're checked in at {place.name}. It's kept on this phone only. {badge ? 'Preview badges become real once accounts are live.' : 'Points start once accounts are live.'}</p>
        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" onClick={onClose}>Done</Button>
          {badge ? <Button onClick={() => { onClose(); go('badges') }}>See badges</Button> : <Button onClick={() => { onClose(); go('passport') }}>See passport</Button>}
        </div>
      </Sheet>
    )
  }

  return (
    <Sheet title="Check in" onClose={onClose}>
      <div className="flex items-center gap-3">
        <span className="size-18 shrink-0 overflow-hidden rounded-control"><Photo id={place.photos[0]} size="thumb" category={place.category} decorative /></span>
        <div className="min-w-0">
          <p className="text-title font-bold">{place.name}</p>
          {people.length ? <p className="mt-1 flex items-center gap-2 text-small text-muted"><AvatarStack people={people} size={26} />{listNames(people)}, recently</p> : <p className="text-small text-muted">{place.kind}, {place.neighbourhood}</p>}
        </div>
      </div>
      {recent ? (
        <>
          <p className="rounded-control bg-canvas p-3" role="status">You already checked in here within the last hour. You can check in again later.</p>
          <Button block variant="secondary" onClick={onClose}>Close</Button>
        </>
      ) : (
        <>
          <div>
            <label htmlFor="caption" className="font-semibold">Say something (optional)</label>
            <textarea id="caption" rows={2} maxLength={MAX} value={caption} onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setCaption(e.target.value)} className="mt-1.5 block w-full resize-none rounded-control border border-muted bg-surface p-3" />
            <p className="mt-1 text-right text-small text-muted">{MAX - caption.length} left</p>
          </div>
          {photo ? (
            <div className="relative aspect-[5/2] overflow-hidden rounded-control"><img src={photo} alt="The photo you chose" className="size-full object-cover" /><IconButton icon="close" label="Remove photo" onClick={() => setPhoto(null)} className="absolute top-2 right-2 bg-surface text-text" /></div>
          ) : (
            <label className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-control border border-dashed border-muted font-semibold text-action focus-within:outline-3 focus-within:outline-accent">
              <Icon name="camera" size={22} />Add a photo
              <input type="file" accept="image/*" onChange={(e: ChangeEvent<HTMLInputElement>) => void pick(e)} className="sr-only" />
            </label>
          )}
          {problem && <p role="alert" className="text-small font-semibold text-danger">{problem}</p>}
          <div>
            <p className="mb-1.5 font-semibold">Who can see this?</p>
            <Segmented label="Who can see this?" value={audience} onChange={setAudience} options={[{ value: 'friends', label: 'Friends' }, { value: 'private', label: 'Only me' }]} />
          </div>
          <Button block onClick={() => setWon(app.checkIn({ placeId: place.id, audience, caption, ...(photo ? { photo } : {}) }))}>Check in</Button>
        </>
      )}
    </Sheet>
  )
}
