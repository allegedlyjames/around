import { useState } from 'react'
import { rpc } from '../api'
import { Icon } from '../components/Icons'
import { Button, Segmented, Sheet } from '../components/ui'
import { useApp } from '../state'

type Length = '15' | '60' | '240'

/** Off by default. Friends only, one rounded position, for a set time. */
export function ShareLocation() {
  const { sharing, act, friends } = useApp()
  const [open, setOpen] = useState(false)
  const [length, setLength] = useState<Length>('60')
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const on = sharing !== null && Date.parse(sharing) > Date.now()
  const start = () => {
    if (!('geolocation' in navigator)) return setProblem("This browser can't find your location.")
    setBusy(true)
    setProblem('')
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        /* Rounded here too, so the exact spot never leaves the phone. */
        const near = (n: number) => Math.round(n * 1000) / 1000
        void act(() => rpc('share_location', { lat: near(coords.latitude), lon: near(coords.longitude), minutes: Number(length) }), 'Your friends can see roughly where you are').then((ok) => { setBusy(false); if (ok) setOpen(false) })
      },
      (e) => { setBusy(false); setProblem(e.code === e.PERMISSION_DENIED ? "Location is off for around. You can turn it on in your browser's settings." : "Your phone couldn't find you. Try again outside.") },
      { enableHighAccuracy: false, timeout: 15_000, maximumAge: 60_000 },
    )
  }
  return (
    <section className="rounded-card border border-line bg-surface p-4">
      <div className="flex gap-3">
        <span className="text-action"><Icon name={on ? 'recentre' : 'lock'} size={24} /></span>
        <p className="text-small text-muted"><strong className="block text-body text-text">{on ? `Sharing until ${new Date(sharing).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}` : "Your location isn't shared"}</strong>{on ? 'All your friends can see roughly where you were when you shared. It stops by itself.' : 'Friends only see check-ins you share with Approved friends. You can share where you are for a while if you want to.'}</p>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        {on && <Button variant="danger" onClick={() => void act(() => rpc('stop_sharing'), 'You stopped sharing')}>Stop sharing</Button>}
        <Button variant="secondary" className={on ? '' : 'col-span-2'} disabled={!friends.length} onClick={() => setOpen(true)}>{on ? 'Update' : friends.length ? 'Share my location' : 'Add a friend to share with first'}</Button>
      </div>
      {open && (
        <Sheet title="Share my location" onClose={() => setOpen(false)}>
          <p>All {friends.length === 1 ? 'your friends (1 person)' : `${friends.length} of your friends`} will see where you are now, to within about 100 metres.</p>
          <Segmented label="For how long?" value={length} onChange={setLength} options={[{ value: '15', label: '15 min' }, { value: '60', label: '1 hour' }, { value: '240', label: '4 hours' }]} />
          <p className="text-small text-muted">around doesn't follow you. The spot only changes if you tap Update. When time runs out it stops showing, and no history is kept. Think twice before sharing from home.</p>
          {problem && <p role="alert" className="rounded-control bg-canvas p-3 font-semibold text-danger">{problem}</p>}
          <Button block disabled={busy} onClick={start}>{busy ? 'Finding you…' : 'Start sharing'}</Button>
        </Sheet>
      )}
    </section>
  )
}
