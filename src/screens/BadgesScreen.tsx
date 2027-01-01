import { useEffect, useState } from 'react'
import { rpc } from '../api'
import { Screen } from '../components/AppShell'
import { BadgeArt } from '../components/BadgeArt'
import { BlankRow, Heading, SignInCard } from '../components/cards'
import { Icon } from '../components/Icons'
import { Button, Sheet } from '../components/ui'
import { badgeCategories, badges, rarityLabel } from '../data/badges'
import type { BadgeDefinition } from '../data/types'
import { go } from '../router'
import { useApp } from '../state'

interface Progress { value: number; target: number; unlockedAt?: string }

function Bar({ progress }: { progress: Progress }) {
  return (
    <span role="progressbar" aria-label="Progress" aria-valuemin={0} aria-valuemax={progress.target} aria-valuenow={progress.value} className="block h-2 overflow-hidden rounded-full bg-line">
      <span className="block h-full rounded-full bg-accent" style={{ width: `${Math.min(100, (progress.value / progress.target) * 100)}%` }} />
    </span>
  )
}

export function BadgesScreen() {
  const { me, earned: won, checkIns } = useApp()
  const [counts, setCounts] = useState<Record<string, number>>({})
  /* Progress is counted by the server. If it can't be reached, badges still show, without counts. */
  useEffect(() => { if (me) rpc<Record<string, number>>('badge_progress').then(setCounts, () => undefined) }, [me?.id, checkIns.length]) // eslint-disable-line
  const progress = (b: BadgeDefinition): Progress => ({ value: won[b.id] ? b.rule.target : counts[b.id] ?? 0, target: b.rule.target, ...(won[b.id] ? { unlockedAt: won[b.id] } : {}) })
  const [open, setOpen] = useState<BadgeDefinition | null>(null)
  const all = badges.filter((b) => won[b.id] || (b.id !== 'founder' && !b.paused && !b.elsewhere)).map((badge) => ({ badge, p: progress(badge) }))
  const earned = all.filter((b) => b.p.unlockedAt).sort((a, b) => (b.p.unlockedAt ?? '').localeCompare(a.p.unlockedAt ?? ''))
  const locked = all.filter((b) => !b.p.unlockedAt)
  const next = [...locked].filter((b) => !b.badge.hidden).sort((a, b) => b.p.value / b.p.target - a.p.value / a.p.target || a.p.target - b.p.target)[0]
  const sheet = open && progress(open)
  const secret = open?.hidden && !sheet?.unlockedAt

  return (
    <Screen title="Badges">
      {!me && <SignInCard art={badges[0] && <BadgeArt badge={badges[0]} size={130} />} title="Collect the town" body="Sign up to earn badges for the places you visit." />}
      {me && next && (
        <button type="button" onClick={() => setOpen(next.badge)} className="flex items-center gap-4 rounded-card bg-brand p-4 text-left text-on-brand">
          <BadgeArt badge={next.badge} size={116} />
          <span className="min-w-0 flex-1">
            <span className="block text-small text-on-brand-muted">{next.p.value ? 'Nearly yours' : 'Start with this one'}</span>
            <span className="block text-display font-extrabold">{next.badge.name}</span>
            <span className="mt-1 mb-3 block text-small">{next.badge.unlock}</span>
            <Bar progress={next.p} />
          </span>
        </button>
      )}
      {me && earned.length === 0 && <BlankRow art="pins" title="Nothing collected yet" body="Your first check-in earns your first badge. Tap any badge below to see how to get it." action="Check in" onAction={() => go('check-in')} />}
      {earned.length > 0 && (
        <section>
          <Heading>In your collection</Heading>
          <ul className="grid grid-cols-2 gap-x-2 gap-y-5">
            {earned.map(({ badge }) => <li key={badge.id}><button type="button" onClick={() => setOpen(badge)} className="flex w-full flex-col items-center gap-1 rounded-control text-center"><BadgeArt badge={badge} size={148} /><span className="font-bold">{badge.name}</span><span className="text-small text-muted">{badge.id === 'founder' ? 'One of one' : rarityLabel[badge.rarity]}</span></button></li>)}
          </ul>
        </section>
      )}
      <section>
        <Heading>{earned.length ? 'Still out there' : 'All badges'}</Heading>
        <p className="text-muted">{earned.length} of {all.length} collected</p>
      </section>
      {badgeCategories.map((group) => ({ group, list: locked.filter((b) => b.badge.category === group) })).filter((g) => g.list.length).map(({ group, list }) => (
      <section key={group}>
        <Heading>{group}</Heading>
        <ul className="grid grid-cols-3 gap-x-2 gap-y-5 sm:grid-cols-4">
          {list.map(({ badge, p }) => (
            <li key={badge.id}>
              <button type="button" onClick={() => setOpen(badge)} className="flex w-full flex-col items-center gap-1 rounded-control text-center">
                <BadgeArt badge={badge} size={98} state="locked" />
                <span className="text-small font-bold">{badge.hidden ? 'A secret' : badge.name}</span>
                <span className="text-small text-muted">{badge.hidden ? 'Hidden' : p.value ? `${p.value} of ${p.target}` : rarityLabel[badge.rarity]}</span>
                <span className="sr-only">Locked</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
      ))}

      {open && sheet && (
        <Sheet title={secret ? 'A secret badge' : open.name} onClose={() => setOpen(null)}>
          <div className="-mx-5 grid place-items-center bg-canvas py-6"><span className={sheet.unlockedAt ? 'badge-pop' : ''}><BadgeArt badge={open} size={200} state={sheet.unlockedAt || !open.hidden ? 'earned' : 'locked'} /></span></div>
          <p className="text-title leading-snug">{secret ? "We can't tell you how to get this one. You'll know." : open.description}</p>
          <dl className="grid grid-cols-2 gap-3">
            <div className="rounded-control bg-canvas p-3"><dt className="text-small text-muted">Rarity</dt><dd className="font-bold">{open.id === 'founder' ? 'One of one' : open.hidden ? 'Hidden' : rarityLabel[open.rarity]}</dd></div>
            <div className="rounded-control bg-canvas p-3"><dt className="text-small text-muted">{sheet.unlockedAt ? 'Unlocked' : 'Status'}</dt><dd className="flex items-center gap-1.5 font-bold">{sheet.unlockedAt ? new Date(sheet.unlockedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }) : <><Icon name="lock" size={16} />Locked</>}</dd></div>
          </dl>
          {!secret && !sheet.unlockedAt && <div><p className="mb-2 font-semibold">{open.unlock}</p><Bar progress={sheet} /><p className="mt-1.5 text-small text-muted">{sheet.value} of {sheet.target}</p></div>}
          <Button block variant="secondary" onClick={() => setOpen(null)}>Close</Button>
        </Sheet>
      )}
    </Screen>
  )
}
