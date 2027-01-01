import { useState } from 'react'
import type { ChangeEvent, InputHTMLAttributes, ReactNode, SyntheticEvent } from 'react'
import * as api from '../api'
import { Tagline, Wordmark } from '../components/Brand'
import { Icon } from '../components/Icons'
import { Portrait } from '../components/Portrait'
import { Town } from './Welcome'
import { Button } from '../components/ui'
import { homeTown as here, openTown, towns } from '../data/towns'
import { looks } from '../data/looks'
import { back, go } from '../router'
import type { Screen } from '../router'
import { BIO_MAX, NAME_MAX, useApp } from '../state'

const PASSWORD_MIN = 10
const emailOk = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)
const said = (e: unknown) => (e instanceof api.AppError ? (e.message === 'signed-out' ? 'That took too long. Start again.' : e.message) : 'Something went wrong. Try again.')

export function Field({ label, hint, error, ...rest }: { label: string; hint?: string; error?: string | undefined } & InputHTMLAttributes<HTMLInputElement>) {
  const id = `field-${label.toLowerCase().replace(/\W+/g, '-')}`
  return (
    <div>
      <label htmlFor={id} className="font-semibold">{label}</label>
      <input id={id} aria-invalid={error ? true : undefined} aria-describedby={error || hint ? `${id}-note` : undefined} className={`mt-1.5 block h-12 w-full rounded-control border bg-surface px-3 ${error ? 'border-danger' : 'border-muted'}`} {...rest} />
      {(error || hint) && <p id={`${id}-note`} className={`mt-1 text-small ${error ? 'font-semibold text-danger' : 'text-muted'}`}>{error || hint}</p>}
    </div>
  )
}

function Frame({ title, body, children }: { title: string; body?: string; children: ReactNode }) {
  return (
    <main className="h-dvh overflow-y-auto bg-canvas">
      <header className="on-brand map-night relative overflow-hidden bg-brand px-6 pt-[max(1rem,env(safe-area-inset-top))] pb-7 text-on-brand">
        <Town />
        <div className="relative mx-auto max-w-md">
          <button type="button" aria-label="Back" onClick={back} className="-ml-2 grid size-11 place-items-center rounded-control"><Icon name="back" size={24} /></button>
          <div className="flex flex-col items-center gap-2.5"><Wordmark height={46} /><Tagline className="text-[min(1.0625rem,4.4vw)] whitespace-nowrap" /></div>
        </div>
      </header>
      <div className="mx-auto flex max-w-md flex-col gap-5 px-5 pt-6 pb-12">
        <div><h1 className="text-display font-extrabold">{title}</h1>{body && <p className="mt-1 text-muted">{body}</p>}</div>
        {children}
      </div>
    </main>
  )
}

const Problem = ({ children }: { children: string }) => (children ? <p role="alert" className="rounded-control border border-danger bg-surface p-3 font-semibold text-danger">{children}</p> : null)
const TextLink = ({ to, children, inline = false }: { to: Screen; children: ReactNode; inline?: boolean }) => <button type="button" onClick={() => go(to)} className={inline ? 'py-1 font-semibold text-action underline underline-offset-3' : 'min-h-11 font-semibold text-action underline underline-offset-3'}>{children}</button>
const NotReady = () => (api.accountsReady ? null : <p role="status" className="rounded-control bg-brand p-4 text-on-brand"><strong className="block">Accounts aren't switched on yet</strong>You can look around {here.name} in the meantime.</p>)

/** One town at a time. The app opens in the one you pick. */
function TownPicker({ value, onChange, hint }: { value: string; onChange: (id: string) => void; hint: string }) {
  const [find, setFind] = useState('')
  const shown = towns.filter((t) => t.name.toLowerCase().includes(find.trim().toLowerCase()))
  return (
    <fieldset>
      <legend className="mb-1.5 font-semibold">Your town</legend>
      {towns.length > 5 && <input type="search" aria-label="Find a town" placeholder="Find a town" value={find} onChange={(e: ChangeEvent<HTMLInputElement>) => setFind(e.target.value)} className="mb-2 h-12 w-full rounded-control border border-muted bg-surface px-3 placeholder:text-muted" />}
      <div className="grid grid-cols-2 gap-3">
        {shown.map((t) => <button key={t.id} type="button" aria-pressed={value === t.id} onClick={() => onChange(t.id)} className={`flex min-h-16 flex-col justify-center rounded-control border-2 bg-surface px-3 text-left ${value === t.id ? 'border-action text-action' : 'border-line'}`}><span className="font-bold">{t.name}</span><span className="text-small text-muted">{t.places.length} places</span></button>)}
      </div>
      <p className="mt-1 text-small text-muted">{hint}</p>
    </fieldset>
  )
}

/** Runs a form's work once at a time and shows what went wrong. */
function useSend() {
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const send = async (work: () => Promise<void>) => {
    if (busy) return
    setBusy(true)
    setProblem('')
    try { await work() } catch (e) { setProblem(said(e)) }
    setBusy(false)
  }
  return { busy, problem, setProblem, send }
}

export function SignUp() {
  const { refresh } = useApp()
  const { busy, problem, send } = useSend()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [adult, setAdult] = useState(false)
  const [town, setTown] = useState<string>(here.id)
  const [tried, setTried] = useState(false)
  const [sent, setSent] = useState(false)
  const bad = { email: emailOk(email) ? '' : 'Enter an email address, like name@example.com.', password: password.length >= PASSWORD_MIN ? '' : `Use at least ${PASSWORD_MIN} characters.`, adult: adult ? '' : 'You need to be 18 or older to use around.' }

  if (sent) {
    return (
      <Frame title="Check your email" body={`We sent a link to ${email.trim()}. Open it on this phone to finish.`}>
        <Problem>{problem}</Problem>
        <p className="text-muted">Nothing after a few minutes? Look in your spam folder, or send it again.</p>
        <Button variant="secondary" disabled={busy} onClick={() => void send(async () => { await api.resend(email.trim()) })}>Send it again</Button>
        <TextLink to="sign-in">I've confirmed it. Sign in</TextLink>
      </Frame>
    )
  }
  return (
    <Frame title="Create your account" body="It's free, and you choose who sees what.">
      <NotReady />
      <form noValidate className="flex flex-col gap-5" onSubmit={(e: SyntheticEvent) => { e.preventDefault(); setTried(true); if (!bad.email && !bad.password && !bad.adult) void send(async () => { if (await api.signUp(email.trim(), password, town)) await refresh(); else setSent(true) }) }}>
        <TownPicker value={town} onChange={setTown} hint="around opens with this town's map and places. You can change it later in Edit profile." />
        <Field label="Email" type="email" autoComplete="email" inputMode="email" value={email} error={tried ? bad.email : ''} onChange={(e: ChangeEvent<HTMLInputElement>) => setEmail(e.target.value)} />
        <div>
          <Field label="Password" type={show ? 'text' : 'password'} autoComplete="new-password" maxLength={72} value={password} hint={`At least ${PASSWORD_MIN} characters. A few unrelated words works well.`} error={tried ? bad.password : ''} onChange={(e: ChangeEvent<HTMLInputElement>) => setPassword(e.target.value)} />
          <label className="mt-1 flex min-h-11 items-center gap-2.5"><input type="checkbox" checked={show} onChange={(e: ChangeEvent<HTMLInputElement>) => setShow(e.target.checked)} className="size-5" />Show password</label>
        </div>
        <div>
          <label className="flex min-h-11 items-center gap-2.5 font-semibold"><input type="checkbox" checked={adult} onChange={(e: ChangeEvent<HTMLInputElement>) => setAdult(e.target.checked)} className="size-5" />I'm 18 or older</label>
          {tried && bad.adult && <p className="text-small font-semibold text-danger">{bad.adult}</p>}
        </div>
        <Problem>{problem}</Problem>
        <Button type="submit" block disabled={busy || !api.accountsReady}>{busy ? 'Creating your account…' : 'Create account'}</Button>
      </form>
      <p className="text-small text-muted">By creating an account you agree to the <TextLink inline to="terms">terms and conditions</TextLink> and <TextLink inline to="privacy">privacy notice</TextLink>.</p>
      <p>Already have an account? <TextLink to="sign-in">Sign in</TextLink></p>
    </Frame>
  )
}

export function SignIn() {
  const { refresh } = useApp()
  const { busy, problem, send } = useSend()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [tried, setTried] = useState(false)
  return (
    <Frame title="Welcome back">
      <NotReady />
      <form noValidate className="flex flex-col gap-5" onSubmit={(e: SyntheticEvent) => { e.preventDefault(); setTried(true); if (emailOk(email) && password) void send(async () => { await api.signIn(email.trim(), password); await refresh() }) }}>
        <Field label="Email" type="email" autoComplete="email" inputMode="email" value={email} error={tried && !emailOk(email) ? 'Enter the email you signed up with.' : ''} onChange={(e: ChangeEvent<HTMLInputElement>) => setEmail(e.target.value)} />
        <Field label="Password" type="password" autoComplete="current-password" value={password} error={tried && !password ? 'Enter your password.' : ''} onChange={(e: ChangeEvent<HTMLInputElement>) => setPassword(e.target.value)} />
        <Problem>{problem}</Problem>
        <Button type="submit" block disabled={busy || !api.accountsReady}>{busy ? 'Signing in…' : 'Sign in'}</Button>
      </form>
      <div className="flex flex-wrap justify-between"><TextLink to="forgot">Forgot password</TextLink><TextLink to="sign-up">Create an account</TextLink></div>
    </Frame>
  )
}

export function Forgot() {
  const { busy, problem, send } = useSend()
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  if (sent) return <Frame title="Check your email" body={`If ${email.trim()} has an account, a reset link is on its way.`}><TextLink to="sign-in">Back to sign in</TextLink></Frame>
  return (
    <Frame title="Reset your password" body="We'll email you a link to choose a new one.">
      <NotReady />
      <form noValidate className="flex flex-col gap-5" onSubmit={(e: SyntheticEvent) => { e.preventDefault(); void send(async () => { if (!emailOk(email)) throw new api.AppError('Enter an email address, like name@example.com.'); await api.forgot(email.trim()); setSent(true) }) }}>
        <Field label="Email" type="email" autoComplete="email" inputMode="email" value={email} onChange={(e: ChangeEvent<HTMLInputElement>) => setEmail(e.target.value)} />
        <Problem>{problem}</Problem>
        <Button type="submit" block disabled={busy || !api.accountsReady}>{busy ? 'Sending…' : 'Email me a link'}</Button>
      </form>
    </Frame>
  )
}

export function NewPassword() {
  const { refresh, say } = useApp()
  const { busy, problem, send } = useSend()
  const [password, setPassword] = useState('')
  return (
    <Frame title="Choose a new password">
      <form noValidate className="flex flex-col gap-5" onSubmit={(e: SyntheticEvent) => { e.preventDefault(); void send(async () => { if (password.length < PASSWORD_MIN) throw new api.AppError(`Use at least ${PASSWORD_MIN} characters.`); await api.setPassword(password); await refresh(); say('Password changed') }) }}>
        <Field label="New password" type="password" autoComplete="new-password" maxLength={72} value={password} hint={`At least ${PASSWORD_MIN} characters.`} onChange={(e: ChangeEvent<HTMLInputElement>) => setPassword(e.target.value)} />
        <Problem>{problem}</Problem>
        <Button type="submit" block disabled={busy}>{busy ? 'Saving…' : 'Save password'}</Button>
      </form>
    </Frame>
  )
}

/** Used right after sign-up, and again from Profile to edit. */
export function ProfileForm({ onSaved, button, first = false }: { onSaved: () => void; button: string; first?: boolean }) {
  const { me, refresh } = useApp()
  const { busy, problem, send } = useSend()
  const [name, setName] = useState(me?.name ?? '')
  const [username, setUsername] = useState(me?.username ?? '')
  const [bio, setBio] = useState(me?.bio ?? '')
  const [look, setLook] = useState(me?.look ?? 6)
  const [adult, setAdult] = useState(me?.adult ?? false)
  const [town, setTown] = useState(me?.town ?? here.id)
  const [findable, setFindable] = useState(false)
  return (
    <form noValidate className="flex flex-col gap-5" onSubmit={(e: SyntheticEvent) => { e.preventDefault(); void send(async () => { await api.rpc('save_profile', { new_username: username, new_name: name, new_bio: bio, new_look: look, adult, new_town: town }); if (first && findable) await api.rpc('save_visibility', { find_me: true, parts: {} }); if (openTown(town)) return; await refresh(); onSaved() }) }}>
      <fieldset>
        <legend className="mb-2 font-semibold">Choose a portrait</legend>
        <div className="grid grid-cols-4 gap-3">{looks.map((l, i) => <button key={i} type="button" aria-label={`Portrait ${i + 1}`} aria-pressed={look === i} onClick={() => setLook(i)} className={`overflow-hidden rounded-full border-4 ${look === i ? 'border-accent' : 'border-surface'}`}><Portrait look={l} /></button>)}</div>
      </fieldset>
      <Field label="Name" autoComplete="nickname" maxLength={NAME_MAX} value={name} hint="What your friends call you." onChange={(e: ChangeEvent<HTMLInputElement>) => setName(e.target.value)} />
      <Field label="Username" autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={20} value={username} hint="Friends add you with this. Letters, numbers and underscores." onChange={(e: ChangeEvent<HTMLInputElement>) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))} />
      <label className="font-semibold">About you<textarea rows={3} maxLength={BIO_MAX} value={bio} onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setBio(e.target.value)} className="mt-1.5 block w-full resize-none rounded-control border border-muted bg-surface p-3 font-normal" /><span className="mt-1 block text-small font-normal text-muted">Optional. Anyone who can open your profile sees it.</span></label>
      <TownPicker value={town} onChange={setTown} hint={!first && town !== here.id ? 'This becomes your home and around restarts there. Your friends, badges and points come with you.' : first ? 'You can change it later in Edit profile.' : 'The town you live in. To check in somewhere else for a day, tap the town name on the map instead.'} />
      {first && <label className="flex items-start gap-3 rounded-card border border-line bg-surface p-4"><input type="checkbox" checked={findable} onChange={(e: ChangeEvent<HTMLInputElement>) => setFindable(e.target.checked)} className="mt-0.5 size-5 shrink-0" /><span><span className="font-semibold">Let people on around find me</span><span className="block text-small text-muted">Members can find your name in People search and see how many friends you share. Leave it off and only someone who knows your exact username can ask to be friends.</span></span></label>}
      {!me?.adult && <label className="flex min-h-11 items-center gap-2.5 font-semibold"><input type="checkbox" checked={adult} onChange={(e: ChangeEvent<HTMLInputElement>) => setAdult(e.target.checked)} className="size-5" />I'm 18 or older</label>}
      <Problem>{problem}</Problem>
      <Button type="submit" block disabled={busy}>{busy ? 'Saving…' : button}</Button>
    </form>
  )
}

export function ProfileSetup() {
  const { signOut } = useApp()
  return (
    <main className="h-dvh overflow-y-auto bg-canvas">
      <div className="mx-auto flex max-w-md flex-col gap-6 px-5 pt-[max(2rem,env(safe-area-inset-top))] pb-12">
        <div><h1 className="text-[2rem] leading-tight font-extrabold tracking-tight">You're in. Who are you?</h1><p className="mt-1 text-muted">You can change any of this later.</p></div>
        <ProfileForm first button="Continue" onSaved={() => undefined} />
        <button type="button" onClick={() => void signOut()} className="min-h-11 font-semibold text-action">Sign out</button>
      </div>
    </main>
  )
}
