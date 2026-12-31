import { useState } from 'react'
import type { ChangeEvent } from 'react'
import type { Audience, Place } from '../data/types'
import { go } from '../router'
import { minutesSince, REPEAT_MINUTES, useApp } from '../state'
import { categoryLabel, FeedRow } from './Rows'
import { PlaceRing } from './PlaceRing'
import { Button, SampleNote, Segmented, Sheet } from './ui'

const MAX = 140

export function PlaceSheet({ place, startAtCheckIn, onClose }: { place: Place; startAtCheckIn: boolean; onClose: () => void }) {
  const app = useApp()
  const [step, setStep] = useState<'view' | 'compose' | 'done'>(startAtCheckIn ? 'compose' : 'view')
  const [caption, setCaption] = useState('')
  const [audience, setAudience] = useState<Audience>('friends')
  const people = app.peopleAt(place.id)
  const recent = app.feed.filter((c) => c.placeId === place.id).slice(0, 3)
  const mine = app.checkIns.find((c) => c.placeId === place.id && minutesSince(c.at) < REPEAT_MINUTES)
  const saved = app.saved.includes(place.id)

  if (step === 'done') {
    return (
      <Sheet title={`You're at ${place.name}`} onClose={onClose}>
        <div className="flex flex-col items-center py-2 text-brand">
          <svg width="132" height="132" viewBox="0 0 48 48" fill="none" aria-hidden="true">
            <circle cx="24" cy="24" r="17" stroke="var(--role-line)" strokeWidth="5" />
            <circle className="ring-close" cx="24" cy="24" r="17" stroke="var(--role-accent)" strokeWidth="5" pathLength="100" strokeDasharray="100" transform="rotate(-45 24 24)" />
            <circle className="dot-land" cx="36" cy="12" r="5.5" fill="var(--role-highlight)" stroke="var(--role-surface)" strokeWidth="1.5" />
            <path d="m17.5 24.5 4.5 4.5 8.5-9.5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <p className="text-center text-muted" role="status">Kept on this phone only. Nobody else can see it, and points start once accounts are live.</p>
        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" onClick={onClose}>Done</Button>
          <Button onClick={() => { go('map'); onClose() }}>See the map</Button>
        </div>
      </Sheet>
    )
  }

  if (step === 'compose') {
    return (
      <Sheet title="Check in" onClose={onClose}>
        <div className="flex items-center gap-4">
          <PlaceRing place={place} people={people} size={56} />
          <div>
            <p className="font-bold">{place.name}</p>
            <p className="text-small text-muted">{categoryLabel(place.category)}</p>
          </div>
        </div>
        {mine ? (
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
            <div>
              <p className="mb-1.5 font-semibold">Who can see this?</p>
              <Segmented label="Who can see this?" value={audience} onChange={setAudience} options={[{ value: 'friends', label: 'Friends' }, { value: 'private', label: 'Only me' }]} />
            </div>
            <Button block onClick={() => { app.checkIn(place.id, audience, caption); setStep('done') }}>Check in</Button>
          </>
        )}
      </Sheet>
    )
  }

  return (
    <Sheet title={place.name} onClose={onClose}>
      <div className="flex items-center gap-5">
        <PlaceRing place={place} people={people} size={84} />
        <div>
          <p className="text-small font-semibold text-muted">{categoryLabel(place.category)}</p>
          <p className="mt-1">{place.blurb}</p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Button variant="secondary" icon="save" aria-pressed={saved} onClick={() => app.toggleSaved(place.id)}>{saved ? 'Saved' : 'Save'}</Button>
        <Button onClick={() => setStep('compose')}>Check in</Button>
      </div>
      <div className="-mx-5 divide-y divide-line border-t border-line">
        {recent.length ? recent.map((c) => <FeedRow key={c.id} item={c} atPlace />) : <p className="px-5 pt-4 text-muted">No check-ins from your friends yet. Be the first on this ring.</p>}
      </div>
      <SampleNote>Sample place, invented for this preview.</SampleNote>
    </Sheet>
  )
}
