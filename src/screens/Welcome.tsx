import { Tagline, Wordmark } from '../components/Brand'
import { Icon } from '../components/Icons'
import { Avatar, Button } from '../components/ui'
import { friends } from '../data/sample'

export function Welcome({ onStart }: { onStart: () => void }) {
  const seats = [-62, 8, 74, 142, 212]
  return (
    <main className="on-brand flex min-h-dvh flex-col items-center justify-between gap-6 overflow-hidden bg-brand px-6 pt-[max(2.5rem,env(safe-area-inset-top))] pb-[max(1.75rem,env(safe-area-inset-bottom))] text-on-brand">
      <div className="relative my-auto grid size-64 shrink-0 place-items-center" aria-hidden="true">
        <div className="absolute -inset-16 rounded-full border-2 border-brand-raised" />
        <div className="absolute -inset-36 rounded-full border-2 border-brand-raised" />
        <div className="absolute inset-0 rounded-full border-[14px] border-accent" />
        <span className="text-highlight"><Icon name="food" size={84} /></span>
        {friends.map((f, i) => {
          const a = ((seats[i] ?? 0) * Math.PI) / 180
          return (
            <span key={f.id} className="absolute" style={{ left: 128 + 121 * Math.cos(a) - 29, top: 128 + 121 * Math.sin(a) - 29 }}>
              <Avatar name={f.name} tone={f.tone} size={58} />
            </span>
          )
        })}
      </div>
      <div className="relative flex w-full max-w-sm flex-col items-center text-center">
        <h1><Wordmark height={58} /></h1>
        <Tagline className="mt-4 text-title" />
        <Button block onClick={onStart} className="mt-8">Look around</Button>
        <p className="mt-4 text-small text-on-brand-muted">Early preview with sample people and places. No account or location needed.</p>
      </div>
    </main>
  )
}
