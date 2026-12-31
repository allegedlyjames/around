import { Tagline, Wordmark } from '../components/Brand'
import { Photo } from '../components/Photo'
import { Town } from '../components/TownMap'
import { Avatar } from '../components/ui'
import { friends } from '../data/sample'

const seats = [-58, 6, 78, 146, 214]

export function Welcome({ onStart }: { onStart: () => void }) {
  return (
    <main className="on-brand map-night relative flex h-dvh flex-col items-center justify-between overflow-hidden bg-brand px-6 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] text-on-brand">
      <div className="absolute top-[34%] left-1/2 size-0" aria-hidden="true"><div className="size-0" style={{ transform: 'translate(-1000px, -970px) scale(1)', transformOrigin: '0 0' }}><Town /></div></div>
      <div className="welcome-fade absolute inset-0" aria-hidden="true" />

      <div className="relative my-auto size-[min(17rem,38dvh)] shrink-0" aria-hidden="true">
        <span className="absolute -top-[16%] -left-[31%] size-[36%] -rotate-8 overflow-hidden rounded-card border-4 border-surface shadow-float"><Photo id="skates" size="thumb" eager decorative /></span>
        <span className="absolute -right-[33%] -bottom-[8%] size-[38%] rotate-6 overflow-hidden rounded-card border-4 border-surface shadow-float"><Photo id="ramen" size="thumb" eager decorative /></span>
        <span className="absolute -bottom-[22%] -left-[27%] size-[33%] rotate-4 overflow-hidden rounded-card border-4 border-surface shadow-float"><Photo id="records" size="thumb" eager decorative /></span>
        <span className="absolute inset-0 rounded-full bg-accent" />
        <span className="absolute inset-[6%] overflow-hidden rounded-full"><Photo id="latte" size="card" eager decorative /></span>
        {friends.map((f, i) => {
          const a = ((seats[i] ?? 0) * Math.PI) / 180
          return <span key={f.id} className="absolute size-[25%] -translate-1/2" style={{ left: `${50 + 47 * Math.cos(a)}%`, top: `${50 + 47 * Math.sin(a)}%` }}><span className="fill block size-full"><Avatar person={f} size={68} /></span></span>
        })}
      </div>

      <div className="relative flex w-full max-w-sm flex-col items-center text-center">
        <h1><Wordmark height={64} /></h1>
        <Tagline className="mt-4 text-[min(1.1875rem,4.6vw)] font-medium whitespace-nowrap" />
        <button type="button" onClick={onStart} className="mt-7 min-h-14 w-full rounded-control bg-surface text-title font-bold text-action active:bg-canvas">Look around</button>
        <p className="mt-3.5 text-small text-on-brand-muted">An early preview with sample people and places. No account or location needed.</p>
      </div>
    </main>
  )
}
