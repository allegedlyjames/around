/*
  Talks to Supabase over plain HTTPS. The address and public key come from environment variables.
  The public key is safe to ship: it can only do what the database rules allow.
  Never put a service-role or secret key in this app.
*/
const URL_ = (import.meta.env.VITE_SUPABASE_URL ?? '').replace(/\/$/, '')
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY ?? ''
export const accountsReady = URL_ !== '' && KEY !== ''

interface Session { access: string; refresh: string; expires: number }
const STORE = 'around.session'
let session: Session | null = null

export class AppError extends Error {}

function read(): Session | null {
  try {
    const s = JSON.parse(localStorage.getItem(STORE) ?? 'null') as Partial<Session> | null
    return s && typeof s.access === 'string' && typeof s.refresh === 'string' && typeof s.expires === 'number' ? (s as Session) : null
  } catch {
    return null
  }
}
function keep(s: Session | null) {
  session = s
  try {
    if (s) localStorage.setItem(STORE, JSON.stringify(s))
    else localStorage.removeItem(STORE)
  } catch { /* Signed in until the app is closed. */ }
}
interface Tokens { access_token?: string; refresh_token?: string; expires_in?: number }
function accept(t: Tokens) {
  if (!t.access_token || !t.refresh_token) return false
  keep({ access: t.access_token, refresh: t.refresh_token, expires: Date.now() + (t.expires_in ?? 3600) * 1000 })
  return true
}

/* Links in confirmation and reset emails come back with a session, or an error, after the #. */
export type Arrival = 'recovery' | 'confirmed' | 'expired' | null
export const arrival: Arrival = (() => {
  const params = new URLSearchParams(window.location.hash.slice(1))
  const failed = params.has('error') || params.has('error_code')
  if (!failed && !params.has('access_token')) return null
  window.history.replaceState(null, '', window.location.pathname)
  if (failed) return 'expired'
  accept({ access_token: params.get('access_token') ?? '', refresh_token: params.get('refresh_token') ?? '', expires_in: Number(params.get('expires_in')) || 3600 })
  return params.get('type') === 'recovery' ? 'recovery' : 'confirmed'
})()

const messages: Record<string, string> = {
  invalid_credentials: "That email and password don't match. Check both, or reset your password.",
  email_not_confirmed: 'Confirm your email first. Open the link we sent you.',
  user_already_exists: 'There may already be an account for that email. Try signing in.',
  email_exists: 'There may already be an account for that email. Try signing in.',
  weak_password: 'Choose a longer or less common password.',
  same_password: 'Choose a password you have not used here before.',
  email_address_invalid: "That email address doesn't look right.",
  validation_failed: 'Check your email and password, then try again.',
  over_email_send_rate_limit: "We've sent several emails already. Wait an hour, then try again.",
  over_request_rate_limit: 'Too many tries. Wait a few minutes, then try again.',
  email_address_not_authorized: "We can't send email to that address yet. around is still being set up.",
  signup_disabled: 'New accounts are paused right now.',
}

async function call<T>(path: string, body: unknown, method = 'POST', token?: string): Promise<T> {
  if (!accountsReady) throw new AppError("Accounts aren't switched on yet.")
  let res: Response
  try {
    res = await fetch(URL_ + path, { method, headers: { apikey: KEY, 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) })
  } catch {
    throw new AppError("You're offline, or around can't be reached. Check your connection and try again.")
  }
  const text = await res.text()
  let data: Record<string, unknown> = {}
  try { data = text ? (JSON.parse(text) as Record<string, unknown>) : {} } catch { /* handled below */ }
  if (res.ok) return data as T
  if (res.status === 401 && token) throw new AppError('signed-out')
  /* P0001 messages are written by our own database functions for people to read. Anything else stays private. */
  if (data.code === 'P0001' && typeof data.message === 'string') throw new AppError(data.message)
  const code = String(data.error_code ?? data.code ?? '')
  throw new AppError(messages[code] ?? (res.status === 429 ? messages.over_request_rate_limit : undefined) ?? 'Something went wrong on our side. Try again in a moment.')
}

let refreshing: Promise<void> | null = null
async function token(): Promise<string> {
  session ??= read()
  if (!session) throw new AppError('signed-out')
  if (session.expires - Date.now() < 60_000) {
    refreshing ??= (async () => {
      /* Another tab may have refreshed already. */
      const latest = read()
      if (latest && latest.expires - Date.now() > 60_000) { session = latest; return }
      try {
        accept(await call<Tokens>('/auth/v1/token?grant_type=refresh_token', { refresh_token: (latest ?? session)?.refresh }))
      } catch (e) {
        if (e instanceof AppError && e.message.startsWith("You're offline")) throw e
        keep(null)
        throw new AppError('signed-out')
      }
    })().finally(() => { refreshing = null })
    await refreshing
  }
  if (!session) throw new AppError('signed-out')
  return session.access
}

const home = () => encodeURIComponent(window.location.origin + window.location.pathname)
export const hasSession = () => accountsReady && (session ??= read()) !== null

/** true: signed in at once. false: they must confirm their email first. */
export const signUp = async (email: string, password: string, town: string) => accept(await call<Tokens>(`/auth/v1/signup?redirect_to=${home()}`, { email, password, data: { adult: true, town } }))
export const resend = (email: string) => call(`/auth/v1/resend?redirect_to=${home()}`, { type: 'signup', email })
export const signIn = async (email: string, password: string) => { accept(await call<Tokens>('/auth/v1/token?grant_type=password', { email, password })) }
export const forgot = (email: string) => call(`/auth/v1/recover?redirect_to=${home()}`, { email })
/** Changing the password also signs out every other device. */
export async function setPassword(password: string) {
  await call('/auth/v1/user', { password }, 'PUT', await token())
  await call('/auth/v1/logout?scope=others', undefined, 'POST', await token()).catch(() => undefined)
}
export async function signOut(everywhere = false) {
  try { await call(`/auth/v1/logout?scope=${everywhere ? 'global' : 'local'}`, undefined, 'POST', await token()) } catch { /* Leaving still works offline. */ }
  forgetSession()
}
export function forgetSession() {
  keep(null)
  for (const url of opened.values()) url.then((u) => URL.revokeObjectURL(u), () => undefined)
  opened.clear()
}
/** For things visitors may read too. Uses the session when there is one, so blocked people stay hidden. */
export const visit = async <T,>(name: string, args: Record<string, unknown> = {}) => call<T>(`/rest/v1/rpc/${name}`, args, 'POST', hasSession() ? await token() : undefined)

/* Check-in photos live in a private bucket, so they are fetched with the session and never have a public address. */
const FILES = '/storage/v1/object'
async function file(path: string, init: RequestInit) {
  const access = hasSession() ? await token() : null
  let res: Response
  try { res = await fetch(URL_ + path, { ...init, headers: { apikey: KEY, ...(access ? { Authorization: `Bearer ${access}` } : {}), ...init.headers } }) } catch { throw new AppError("The picture couldn't be sent or loaded. Check your connection.") }
  if (!res.ok) {
    const said = (await res.json().catch(() => ({}))) as { message?: unknown }
    throw new AppError(path.startsWith(UPLOAD) && typeof said.message === 'string' ? said.message : "That picture couldn't be used. Try another one.")
  }
  return res
}
/* Every picture goes through a server function that checks it, redraws it without hidden data, and picks its name. */
const UPLOAD = '/functions/v1/upload'
export async function upload(kind: 'avatar' | 'cover' | 'place' | 'check_in', picture: Blob, extra: Record<string, string> = {}) {
  const res = await file(`${UPLOAD}?${new URLSearchParams({ kind, ...extra }).toString()}`, { method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: picture })
  return ((await res.json()) as { path: string }).path
}
export const forgetPictures = (what: 'avatar' | 'cover' | 'everything') => file(`${UPLOAD}?what=${what}`, { method: 'DELETE' })
export const avatarUrl = (path: string) => `${URL_}${FILES}/public/avatars/${encodeURIComponent(path)}`
/** Moderators only; the storage rules check. */
export const dropFile = (bucket: 'avatars' | 'covers' | 'place-photos', path: string) => file(`${FILES}/${bucket}`, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prefixes: [path] }) })
export const removePhotos = (paths: string[]) => file(`${FILES}/photos`, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prefixes: paths }) })
const opened = new Map<string, Promise<string>>()
export function openPhoto(path: string, bucket: 'photos' | 'place-photos' | 'covers' = 'photos'): Promise<string> {
  let url = opened.get(path)
  if (!url) {
    /* The delivery network keeps a copy for whoever loaded it before. A new address each time sends the question back to the access rules. */
    url = file(`${FILES}/authenticated/${bucket}/${path}?at=${Date.now()}`, {}).then((r) => r.blob()).then((b) => URL.createObjectURL(b))
    url.catch(() => opened.delete(path))
    opened.set(path, url)
  }
  return url
}
/** Redraws a picture at a sensible size. Redrawing also drops hidden details such as where it was taken. */
export async function shrink(source: Blob): Promise<Blob> {
  try {
    const image = await createImageBitmap(source, { imageOrientation: 'from-image' })
    const k = Math.min(1, 1280 / Math.max(image.width, image.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(image.width * k)
    canvas.height = Math.round(image.height * k)
    canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise<Blob | null>((done) => { canvas.toBlob(done, 'image/jpeg', 0.8) })
    if (blob && blob.size < 1_000_000) return blob
  } catch { /* handled below */ }
  throw new AppError("That picture can't be used here. Try a different one.")
}

export const rpc = async <T,>(name: string, args: Record<string, unknown> = {}) => call<T>(`/rest/v1/rpc/${name}`, args, 'POST', await token())

/** Tells the founder something broke: the screen and the message, nothing the person typed. */
export function reportError(message: string) {
  if (hasSession()) void rpc('report_error', { screen: window.location.hash.slice(1).split('-')[0] || 'map', message: message.slice(0, 300) }).catch(() => undefined)
}
