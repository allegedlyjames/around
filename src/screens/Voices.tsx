import { useCallback, useEffect, useState } from 'react'
import type { ChangeEvent, ReactNode } from 'react'
import { accountsReady, rpc, visit } from '../api'
import { BlankRow, Heading, listNames, ReportSheet } from '../components/cards'
import type { Reportable } from '../components/cards'
import { Icon } from '../components/Icons'
import { Avatar, AvatarStack, Button, Card, FounderMark, IconButton, Sheet } from '../components/ui'
import type { Author, Person, Place } from '../data/types'
import { go } from '../router'
import { dayAgo, useApp } from '../state'

interface Said { id: string; mine: boolean; by: Author; text: string; at: string }
interface Page {
  reviews: (Said & { stars: number })[]
  tips: (Said & { helpful: number; voted: boolean })[]
  mayor: { mine: boolean; by: Author; days: number | null } | null
  been: boolean
  my_days: number
  picks: number
  pickers: Person[]
}

const face = (by: Author, size: number) => <Avatar person={by} size={size} ring={false} />
const Row5 = ({ n }: { n: number }) => <span role="img" aria-label={`${n} out of 5 stars`} className="flex text-star">{[1, 2, 3, 4, 5].map((i) => <Icon key={i} name="star" size={16} filled={i <= n} />)}</span>

/** Everything people have said about a place: mayor, tips, reviews and corrections. */
export function Voices({ place, onCheckIn }: { place: Place; onCheckIn: () => void }) {
  const { me, act, picks, checkIns, loadRatings, say } = useApp()
  const [page, setPage] = useState<Page | null>(null)
  const [failed, setFailed] = useState(false)
  const [form, setForm] = useState<'review' | 'tip' | 'correction' | null>(null)
  const [text, setText] = useState('')
  const [stars, setStars] = useState(0)
  const [report, setReport] = useState<{ kind: Reportable; target: string } | null>(null)

  const load = useCallback(async () => {
    if (!accountsReady) return
    try { /* A server that hasn't been updated yet leaves the newer parts out. */
      setPage({ ...{ picks: 0, pickers: [] }, ...(await visit<Page>('place_page', { place: place.id })) }); setFailed(false) } catch { setFailed(true) }
  }, [place.id])
  useEffect(() => { void load() }, [load, me?.id, checkIns.length])

  const mine = page?.reviews.find((r) => r.mine)
  const picked = picks.includes(place.id)
  const recommend = () => {
    if (!me) return go('sign-up')
    if (!picked && !page?.been) return say('Check in here first, then recommend it.')
    void run(() => rpc('set_pick', { place: place.id, keep: !picked }), picked ? 'No longer recommended' : 'Recommended')
  }
  const run = (work: () => Promise<unknown>, done?: string) => act(work, done).then(async (ok) => { await Promise.all([load(), loadRatings()]); return ok })
  const start = (what: 'review' | 'tip' | 'correction') => {
    if (!me) return go('sign-up')
    if (what !== 'correction' && !page?.been) {
      say('Check in here first, then you can write about it')
      return onCheckIn()
    }
    setText(what === 'review' ? mine?.text ?? '' : '')
    setStars(what === 'review' ? mine?.stars ?? 0 : 0)
    setForm(what)
  }
  const send = async () => {
    let extra = ''
    const ok = await run(async () => {
      if (form === 'correction') return rpc('suggest_correction', { place: place.id, body: text })
      const won = form === 'review' ? await rpc<{ points: number; badges: string[] }>('save_review', { place: place.id, stars, body: text }) : await rpc<{ points: number; badges: string[] }>('add_tip', { place: place.id, body: text })
      extra = `${won.points ? `. +${won.points} points` : ''}${won.badges.length ? ' and a new badge' : ''}`
    })
    if (!ok) return
    say(form === 'correction' ? "Thanks. We'll check it." : `${form === 'review' ? 'Review' : 'Tip'} published${extra}`)
    setForm(null)
  }
  const limit = form === 'review' ? 600 : form === 'tip' ? 200 : 500
  const line = (s: Said, extra: ReactNode, kind: 'review' | 'tip', remove: () => Promise<unknown>) => (
    <li key={s.id} className="p-4">
      <div className="flex items-center gap-3">
        {face(s.by, 40)}
        <div className="min-w-0 flex-1"><p className="font-bold">{s.mine ? 'You' : s.by.name ?? 'Someone'}<FounderMark of={s.by} /></p><p className="text-small text-muted">{dayAgo(s.at)}</p></div>
        {s.mine ? <IconButton icon="close" label={`Delete your ${kind}`} className="text-muted" onClick={() => void run(remove, kind === 'review' ? 'Review deleted' : 'Tip deleted')} /> : me && <IconButton icon="flag" label={`Report this ${kind}`} className="text-muted" onClick={() => setReport({ kind, target: s.id })} />}
      </div>
      <p className="mt-2 break-words">{s.text}</p>
      {extra}
    </li>
  )

  if (accountsReady && failed) return <section><Heading>Reviews and tips</Heading><p className="text-muted">These couldn't be loaded.</p><Button variant="secondary" className="mt-3" onClick={() => void load()}>Try again</Button></section>
  return (
    <>
      <section className="flex items-center gap-3 rounded-card border border-line bg-surface p-3.5">
        {page && page.pickers.length > 0 && <AvatarStack people={page.pickers} size={34} max={3} />}
        <p className="min-w-0 flex-1 text-small"><strong className="block text-body">{page?.pickers.length ? `${listNames(page.pickers)} ${page.pickers.length === 1 ? 'recommends' : 'recommend'} this` : page?.picks ? `${page.picks} ${page.picks === 1 ? 'person recommends' : 'people recommend'} this` : 'Worth a visit?'}</strong><span className="text-muted">{page?.picks ? (page.pickers.length && page.picks > page.pickers.length ? `${page.picks} recommendations in all` : 'Everyone counted has checked in here.') : 'Nobody has recommended it yet.'}</span></p>
        <Button variant={picked ? 'primary' : 'secondary'} aria-pressed={picked} className="min-h-11 shrink-0 px-3.5" onClick={recommend}><Icon name="heart" size={18} filled={picked} />{picked ? 'Recommended' : 'Recommend'}</Button>
      </section>
      <section>
        <Heading action={<Button variant="secondary" className="min-h-11" onClick={() => start('review')}>{mine ? 'Edit yours' : 'Write a review'}</Button>}>Reviews</Heading>
        {page?.reviews.length ? <Card className="overflow-hidden"><ul className="divide-y divide-line">{page.reviews.map((r) => line(r, <span className="mt-2 block"><Row5 n={r.stars} /></span>, 'review', () => rpc('delete_review', { place: place.id })))}</ul></Card> : <BlankRow art="typewriter" title="No reviews yet" body={page?.been ? "You've been here. What was it like?" : 'Only people who have checked in here can review it.'} />}
      </section>
      <section>
        <Heading action={<Button variant="secondary" className="min-h-11" onClick={() => start('tip')}>Leave a tip</Button>}>Tips</Heading>
        {page?.tips.length ? <Card className="overflow-hidden"><ul className="divide-y divide-line">{page.tips.map((t) => line(t, (
          <button type="button" aria-pressed={t.voted} disabled={t.mine} onClick={() => (me ? void run(() => rpc('set_helpful', { tip: t.id, helpful: !t.voted })) : go('sign-up'))} className={`mt-2 flex min-h-11 items-center gap-2 rounded-control border px-3 text-small font-semibold ${t.voted ? 'border-action text-action' : 'border-line text-muted'}`}><Icon name="bulb" size={18} filled={t.voted} />{t.helpful ? `Helpful to ${t.helpful}` : t.mine ? 'No votes yet' : 'Helpful'}</button>
        ), 'tip', () => rpc('delete_tip', { tip: t.id })))}</ul></Card> : <BlankRow art="signpost" title="No tips yet" body={page?.been ? 'Know where to park, or what to order? Be the first to say.' : 'Check in here once, then you can leave the first one.'} />}
      </section>
      {place.category !== 'stay' && (
        <section>
          <Heading>Mayor</Heading>
          <div className="flex items-center gap-4 rounded-card bg-brand p-4 text-on-brand">
            {page?.mayor ? face(page.mayor.by, 64) : <span className="grid size-16 shrink-0 place-items-center rounded-full border-2 border-dashed border-on-brand-muted"><Icon name="star" size={28} /></span>}
            <div className="min-w-0"><p className="text-title font-bold">{page?.mayor ? (page.mayor.mine ? "You're the mayor" : page.mayor.by.name) : 'No mayor yet'}</p><p className="text-small text-on-brand-muted">{page?.mayor ? (page.mayor.days ? `${page.mayor.days} different days in the last 30. Only you see that number.` : 'Around more than anyone else this month.') : 'Goes to whoever visits on the most days in a month, from 3 days up.'}{me && !page?.mayor?.mine && page && page.my_days > 0 && ` You're at ${page.my_days}.`}{me && !me.mayor_opt_in && ' You can take part in Settings.'}</p></div>
          </div>
        </section>
      )}
      <button type="button" onClick={() => start('correction')} className="flex min-h-14 items-center gap-3 rounded-card border border-line bg-surface px-4 text-left font-semibold"><span className="text-action"><Icon name="pencil" size={22} /></span>Something wrong here? Suggest a correction</button>

      {form && (
        <Sheet title={form === 'review' ? `Review ${place.name}` : form === 'tip' ? 'Leave a tip' : 'Suggest a correction'} onClose={() => setForm(null)}>
          {form === 'review' && (
            <fieldset><legend className="mb-1 font-semibold">Your rating</legend><div className="flex">{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" aria-pressed={stars === n} aria-label={`${n} ${n === 1 ? 'star' : 'stars'}`} onClick={() => setStars(n)} className="grid size-12 place-items-center text-star"><Icon name="star" size={32} filled={n <= stars} /></button>)}</div></fieldset>
          )}
          <label className="font-semibold">{form === 'review' ? 'What was it like?' : form === 'tip' ? 'One useful thing' : "What's wrong, and what should it say?"}<textarea rows={form === 'tip' ? 3 : 5} maxLength={limit} value={text} onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setText(e.target.value)} className="mt-1.5 block w-full resize-none rounded-control border border-muted bg-surface p-3 font-normal" /></label>
          <p className="text-small text-muted">{form === 'correction' ? 'A moderator reads these. You get points if it checks out.' : "Public, with your name, portrait and today's date. Your username stays hidden."} {limit - text.length} left.</p>
          <Button block disabled={form === 'review' && !stars} onClick={() => void send()}>{form === 'correction' ? 'Send correction' : 'Publish'}</Button>
        </Sheet>
      )}
      {report && <ReportSheet {...report} onClose={() => setReport(null)} />}
    </>
  )
}
