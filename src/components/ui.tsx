import { useEffect, useId, useRef, useState } from 'react'
import type { ButtonHTMLAttributes, ReactNode, SyntheticEvent } from 'react'
import { avatarUrl } from '../api'
import type { Author, Person } from '../data/types'
import { Icon } from './Icons'
import type { IconName } from './Icons'
import { Portrait } from './Portrait'
import { looks } from '../data/looks'

type Variant = 'primary' | 'secondary' | 'quiet' | 'danger'

const variants: Record<Variant, string> = {
  primary: 'bg-action text-on-brand active:bg-action-pressed',
  secondary: 'border border-line bg-surface text-action active:bg-canvas',
  quiet: 'text-action active:bg-canvas',
  danger: 'bg-danger text-on-brand',
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  icon?: IconName
  block?: boolean
}

export function Button({ variant = 'primary', icon, block, className = '', children, ...rest }: ButtonProps) {
  return (
    <button type="button" className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-control px-5 font-semibold disabled:opacity-50 ${variants[variant]} ${block ? 'w-full' : ''} ${className}`} {...rest}>
      {icon && <Icon name={icon} size={20} />}
      {children}
    </button>
  )
}

export function IconButton({ icon, label, className = '', ...rest }: { icon: IconName; label: string } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" aria-label={label} className={`grid size-11 shrink-0 place-items-center ${className.includes('rounded-') ? '' : 'rounded-control'} ${className}`} {...rest}>
      <Icon name={icon} size={22} />
    </button>
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-card border border-line bg-surface ${className}`}>{children}</div>
}

export function Chip({ selected, onClick, icon, children }: { selected: boolean; onClick: () => void; icon?: IconName; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={selected} onClick={onClick} className={`flex min-h-11 shrink-0 items-center gap-1.5 rounded-control px-3 text-small font-semibold shadow-float ${selected ? 'bg-action text-on-brand' : 'bg-surface text-text'}`}>
      {icon && <Icon name={icon} size={18} />}
      {children}
    </button>
  )
}

export function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div role="group" aria-label={label} className="grid auto-cols-fr grid-flow-col gap-1 rounded-control border border-line bg-canvas p-1">
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)} className={`min-h-11 rounded-md font-semibold ${value === o.value ? 'bg-surface text-action shadow-float' : 'text-muted'}`}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** A person's own picture, or the drawn portrait they chose. */
export function Face({ of }: { of: Author }) {
  const [failed, setFailed] = useState<string | null>(null)
  if (of.avatar && failed !== of.avatar) return <img src={avatarUrl(of.avatar)} alt="" loading="lazy" decoding="async" draggable={false} onError={() => setFailed(of.avatar ?? null)} className="size-full object-cover" />
  return <Portrait look={looks[of.look] ?? looks[0]} />
}

/** Marks the one founder account, wherever their name appears. */
export function FounderMark({ of, size = 18 }: { of: { founder?: boolean }; size?: number }) {
  if (!of.founder) return null
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} role="img" aria-label="Founder" className="ml-1 inline-block shrink-0 align-[-0.18em]">
      <title>Founder of around</title>
      <path d="M12 .8l2.6 2 3.2-.4 1.2 3 3 1.2-.4 3.2 2 2.2-2 2.2.4 3.2-3 1.2-1.2 3-3.2-.4-2.6 2-2.6-2-3.2.4-1.2-3-3-1.2.4-3.2-2-2.2 2-2.200L2 6.600l3-1.2 1.2-3 3.2.4z" fill="#e2a21b" />
      <circle cx="12" cy="12" r="7.2" fill="#142b4d" /><circle cx="12" cy="12" r="3.7" fill="none" stroke="#fff" strokeWidth="2" pathLength="100" strokeDasharray="80 20" transform="rotate(-20 12 12)" strokeLinecap="round" /><circle cx="15" cy="9" r="1.7" fill="#ffcf4d" />
    </svg>
  )
}

/** People are always circles. Places never are. */
export function Avatar({ person, size = 44, ring = true }: { person: Author; size?: number; ring?: boolean }) {
  return (
    <span aria-hidden="true" style={{ width: size, height: size }} className={`grid shrink-0 place-items-center overflow-hidden rounded-full bg-action ${ring ? 'border-2 border-surface' : ''}`}><Face of={person} /></span>
  )
}

export function AvatarStack({ people, size = 28, max = 4 }: { people: Person[]; size?: number; max?: number }) {
  return (
    <span className="flex" aria-hidden="true">
      {people.slice(0, max).map((p, i) => <span key={p.id} style={{ marginLeft: i ? -size * 0.32 : 0 }}><Avatar person={p} size={size} /></span>)}
    </span>
  )
}

/* Sheet and Modal use the native dialog element, which traps focus, closes on
   Escape and hides the page behind it from screen readers. */
function Dialog({ className, title, onClose, children }: { className: string; title: string; onClose: () => void; children: (titleId: string) => ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const el = ref.current
    if (el && !el.open) el.showModal()
    /* iPhones draw the keyboard over the page, so lift the sheet above it. */
    const view = window.visualViewport
    const lift = () => el?.style.setProperty('--keyboard', `${view ? Math.max(0, Math.round(window.innerHeight - view.height - view.offsetTop)) : 0}px`)
    const reveal = (e: FocusEvent) => { if (e.target instanceof HTMLElement && e.target.matches('input, textarea')) window.setTimeout(() => (e.target as HTMLElement).scrollIntoView({ block: 'center' }), 300) }
    view?.addEventListener('resize', lift)
    el?.addEventListener('focusin', reveal)
    return () => {
      view?.removeEventListener('resize', lift)
      el?.removeEventListener('focusin', reveal)
      el?.close()
    }
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      data-title={title}
      className={`dialog ${className}`}
      onCancel={(e: SyntheticEvent) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e: SyntheticEvent) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      {children(id)}
    </dialog>
  )
}

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <Dialog className="dialog-sheet" title={title} onClose={onClose}>
      {(id) => (
        <div className="flex flex-col gap-4 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <div className="sticky top-0 z-10 -mx-5 flex items-start justify-between gap-3 bg-surface px-5 pt-3 pb-1">
            <h2 id={id} className="pt-2 text-display font-bold">{title}</h2>
            <IconButton icon="close" label="Close" onClick={onClose} className="-mr-2 text-muted" />
          </div>
          {children}
        </div>
      )}
    </Dialog>
  )
}

export function Modal({ title, body, confirmLabel, onConfirm, onClose }: { title: string; body: string; confirmLabel: string; onConfirm: () => void; onClose: () => void }) {
  return (
    <Dialog className="dialog-modal" title={title} onClose={onClose}>
      {(id) => (
        <div className="p-5">
          <h2 id={id} className="text-title font-bold">{title}</h2>
          <p className="mt-2 text-muted">{body}</p>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <Button variant="secondary" onClick={onClose}>Cancel</Button>
            <Button variant="danger" onClick={onConfirm}>{confirmLabel}</Button>
          </div>
        </div>
      )}
    </Dialog>
  )
}

export function EmptyState({ icon, title, body, action }: { icon: IconName; title: string; body: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-8 text-center">
      <span className="mb-3 text-accent"><Icon name={icon} size={36} /></span>
      <h3 className="text-title font-bold">{title}</h3>
      <p className="mt-1 mb-4 max-w-xs text-muted">{body}</p>
      {action}
    </div>
  )
}

export function ErrorState({ title, body, onRetry }: { title: string; body: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center px-6 py-8 text-center">
      <span className="mb-3 text-danger"><Icon name="alert" size={36} /></span>
      <h3 className="text-title font-bold">{title}</h3>
      <p className="mt-1 mb-4 max-w-xs text-muted">{body}</p>
      <Button variant="secondary" onClick={onRetry}>Try again</Button>
    </div>
  )
}

export function LoadingRows({ rows = 3 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3 px-4 py-3">
          <div className="skeleton size-11 rounded-full" />
          <div className="flex-1">
            <div className="skeleton h-4 w-2/5 rounded" />
            <div className="skeleton mt-2 h-3 w-3/4 rounded" />
          </div>
        </div>
      ))}
    </div>
  )
}

