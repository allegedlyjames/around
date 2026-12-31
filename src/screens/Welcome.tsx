import { Tagline, Wordmark } from '../components/Brand'
import { Photo } from '../components/Photo'
import { Portrait } from '../components/Portrait'
import { MiniMap } from '../components/TownMap'
import { looks } from '../data/looks'

const seats = [-58, 6, 78, 146, 214]

export const Town = () => <span className="absolute inset-0 opacity-70" aria-hidden="true"><MiniMap places={[]} centre={{ x: -330, y: -250 }} zoom={0.5} label="" /></span>

/** The circle: drawn portraits around a cup. Decoration, not real people. */
export function CircleArt({ size }: { size: string }) {
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} aria-hidden="true">
      <span className="absolute inset-0 rounded-full bg-accent" />
      <span className="absolute inset-[6%] overflow-hidden rounded-full"><Photo id="latte" size="card" eager decorative /></span>
      {looks.slice(0, 5).map((look, i) => {
        const a = ((seats[i] ?? 0) * Math.PI) / 180
        return <span key={i} className="absolute size-[25%] -translate-1/2 overflow-hidden rounded-full border-2 border-surface" style={{ left: `${50 + 47 * Math.cos(a)}%`, top: `${50 + 47 * Math.sin(a)}%` }}><Portrait look={look} /></span>
      })}
    </div>
  )
}

export function Welcome({ onStart, onSignUp, onSignIn }: { onStart: () => void; onSignUp: () => void; onSignIn: () => void }) {
  return (
    <main className="on-brand map-night relative flex h-dvh flex-col items-center justify-between overflow-hidden bg-brand px-6 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] text-on-brand">
      <Town />
      <div className="welcome-fade absolute inset-0" aria-hidden="true" />
      <div className="relative my-auto">
        <span className="absolute -top-[16%] -left-[31%] z-0 size-[36%] -rotate-8 overflow-hidden rounded-card border-4 border-surface shadow-float" aria-hidden="true"><Photo id="skates" size="thumb" eager decorative /></span>
        <span className="absolute -bottom-[22%] -left-[27%] size-[33%] rotate-4 overflow-hidden rounded-card border-4 border-surface shadow-float" aria-hidden="true"><Photo id="forest" size="thumb" eager decorative /></span>
        <span className="absolute -right-[33%] -bottom-[8%] size-[38%] rotate-6 overflow-hidden rounded-card border-4 border-surface shadow-float" aria-hidden="true"><Photo id="ramen" size="thumb" eager decorative /></span>
        <CircleArt size="min(16rem, 34dvh)" />
      </div>
      <div className="relative flex w-full max-w-sm flex-col items-center text-center">
        <h1><Wordmark height={60} /></h1>
        <Tagline className="mt-3 text-[min(1.1875rem,4.6vw)] font-medium whitespace-nowrap" />
        <p className="mt-2 text-small text-on-brand-muted">Now in Westlock, Alberta</p>
        <button type="button" onClick={onSignUp} className="mt-5 min-h-13 w-full rounded-control bg-surface text-title font-bold text-action active:bg-canvas">Create an account</button>
        <div className="mt-2 grid w-full grid-cols-2 gap-2"><button type="button" onClick={onStart} className="min-h-12 rounded-control font-semibold">Look around first</button><button type="button" onClick={onSignIn} className="min-h-12 rounded-control font-semibold">Sign in</button></div>
      </div>
    </main>
  )
}
