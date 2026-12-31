import { useEffect, useState } from 'react'
import type { ChangeEvent } from 'react'
import { AppError } from '../api'
import type { Audience, BadgeDefinition, Place } from '../data/types'
import { go } from '../router'
import { useApp } from '../state'
import { BadgeArt } from './BadgeArt'
import { Icon } from './Icons'
import { listNames, SignInCard } from './cards'
import { Cover } from './Photo'
import { AvatarStack, Button, Segmented, Sheet } from './ui'

const MAX = 140

export function CheckInSheet({ place, onClose }: { place: Place; onClose: () => void }) {
  const app = useApp()
  const [caption, setCaption] = useState('')
  const [audience, setAudience] = useState<Audience>(app.friends.length ? 'friends' : 'private')
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const [photo, setPhoto] = useState<File | null>(null)
  const [preview, setPreview] = useState('')
  useEffect(() => {
    if (!photo) return setPreview('')
    const url = URL.createObjectURL(photo)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [photo])
  const [won, setWon] = useState<{ points: number; badges: BadgeDefinition[] } | null>(null)
  const people = app.peopleAt(place.id)

  if (!app.me) {
    return <Sheet title="Check in" onClose={onClose}><div onClick={onClose}><SignInCard title="Check-ins need an account" body={`Sign up to check in at ${place.name} and start your passport.`} /></div></Sheet>
  }

  if (won) {
    const [badge] = won.badges
    return (
      <Sheet title={badge ? 'New badge' : `You're at ${place.name}`} onClose={onClose}>
        {badge ? (
          <div className="flex flex-col items-center text-center">
            <span className="badge-pop"><BadgeArt badge={badge} size={190} /></span>
            <p className="mt-3 text-display font-extrabold">{badge.name}</p>
            <p className="mt-1 text-muted">{badge.description}</p>
            {won.badges.length > 1 && <p className="mt-3 font-semibold">And {won.badges.length - 1} more in your collection</p>}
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
        <p role="status" className="text-center text-muted">Checked in at {place.name}{won.points ? <>. <strong className="text-text">+{won.points} points</strong></> : ''}. {audience === 'friends' ? 'Your friends can see it.' : 'Only you can see it.'}</p>
        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" onClick={onClose}>Done</Button>
          <Button onClick={() => { onClose(); go(badge ? 'badges' : 'passport') }}>{badge ? 'See badges' : 'See passport'}</Button>
        </div>
      </Sheet>
    )
  }

  const send = async () => {
    setBusy(true)
    setProblem('')
    try { setWon(await app.checkIn(place.id, audience, caption, photo)) } catch (e) { setProblem(e instanceof AppError && e.message !== 'signed-out' ? e.message : 'Sign in again, then check in.') }
    setBusy(false)
  }

  return (
    <Sheet title="Check in" onClose={onClose}>
      <div className="flex items-center gap-3">
        <span className="size-18 shrink-0 overflow-hidden rounded-control"><Cover place={place} size="thumb" /></span>
        <div className="min-w-0">
          <p className="text-title font-bold">{place.name}</p>
          {people.length ? <p className="mt-1 flex items-center gap-2 text-small text-muted"><AvatarStack people={people} size={26} />{listNames(people)}, recently</p> : <p className="text-small text-muted">{place.address}</p>}
        </div>
      </div>
      <div>
        <label htmlFor="caption" className="font-semibold">Say something (optional)</label>
        <textarea id="caption" rows={2} maxLength={MAX} value={caption} onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setCaption(e.target.value)} className="mt-1.5 block w-full resize-none rounded-control border border-muted bg-surface p-3" />
        <p className="mt-1 text-right text-small text-muted">{MAX - caption.length} left</p>
      </div>
      {preview ? (
        <div className="relative overflow-hidden rounded-card">
          <img src={preview} alt="The photo you picked" className="max-h-56 w-full object-cover" />
          <button type="button" onClick={() => setPhoto(null)} className="absolute top-2 right-2 min-h-11 rounded-control bg-surface px-3 text-small font-semibold shadow-float">Remove photo</button>
        </div>
      ) : (
        <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-control border border-dashed border-muted px-3 font-semibold text-action focus-within:outline-2 focus-within:outline-accent">
          <Icon name="camera" size={22} />Add a photo
          <input type="file" accept="image/*" aria-label="Add a photo" className="sr-only" onChange={(e: ChangeEvent<HTMLInputElement>) => setPhoto(e.target.files?.[0] ?? null)} />
        </label>
      )}
      <div>
        <p className="mb-1.5 font-semibold">Who can see this?</p>
        <Segmented label="Who can see this?" value={audience} onChange={setAudience} options={[{ value: 'friends', label: 'Friends' }, { value: 'private', label: 'Only me' }]} />
        <p className="mt-2 text-small text-muted">Check in while you're there. Your phone's location isn't sent, and hidden location details are removed from photos.</p>
      </div>
      {problem && <p role="alert" className="rounded-control bg-canvas p-3 font-semibold text-danger">{problem}</p>}
      <Button block disabled={busy} onClick={() => void send()}>{busy ? 'Checking in…' : 'Check in'}</Button>
    </Sheet>
  )
}
