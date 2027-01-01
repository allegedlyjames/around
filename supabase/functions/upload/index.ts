/*
  The only way a picture gets into around.
  POST   ?kind=avatar | cover | check_in | place&place=<id>&credit=<name>   body: a JPEG
  DELETE ?what=avatar | cover | everything
  The service key stays in this function's environment. It is never sent anywhere else.
*/
import jpeg from 'npm:jpeg-js@0.4.4'
import { BadPicture, clean, MAX_BYTES } from './clean.ts'

const URL_ = Deno.env.get('SUPABASE_URL')!
const PUBLIC = Deno.env.get('SUPABASE_ANON_KEY')!
const SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const cors = { 'Access-Control-Allow-Origin': 'https://allegedlyjames.github.io', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, DELETE', Vary: 'Origin' }
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
const rpc = (name: string, args: unknown, token: string, key: string) => fetch(`${URL_}/rest/v1/rpc/${name}`, { method: 'POST', headers: { apikey: key, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(args) })
const store = (path: string, init: RequestInit) => fetch(`${URL_}/storage/v1/object/${path}`, { ...init, headers: { apikey: SERVICE, Authorization: `Bearer ${SERVICE}`, ...init.headers } })

/** Takes in the whole body, but keeps no more than the limit. Refusing without reading would leave the sender hanging. */
async function read(req: Request): Promise<Uint8Array | null> {
  const parts: Uint8Array[] = []
  let total = 0
  for await (const part of req.body ?? []) {
    total += part.length
    if (total <= MAX_BYTES) parts.push(part)
  }
  return total > MAX_BYTES ? null : new Uint8Array(await new Blob(parts).arrayBuffer())
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors })
  try {
    const body = req.method === 'POST' ? await read(req) : new Uint8Array()
    const token = /^Bearer (.+)$/.exec(req.headers.get('authorization') ?? '')?.[1] ?? ''
    const who = token ? await fetch(`${URL_}/auth/v1/user`, { headers: { apikey: PUBLIC, Authorization: `Bearer ${token}` } }) : null
    if (!who?.ok) return reply(401, { message: 'Sign in first' })
    const user = (await who.json()) as { id: string }
    const ask = new URL(req.url).searchParams

    if (req.method === 'DELETE') {
      const res = await rpc('forget_files', { who: user.id, everything: ask.get('what') === 'everything', what: ask.get('what') === 'cover' ? 'cover' : 'avatar' }, SERVICE, SERVICE)
      if (!res.ok) throw new Error('forget_files failed')
      const files = (await res.json()) as { bucket: string; path: string }[]
      for (const bucket of new Set(files.map((f) => f.bucket))) await store(bucket, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prefixes: files.filter((f) => f.bucket === bucket).map((f) => f.path) }) })
      return reply(200, { removed: files.length })
    }
    if (req.method !== 'POST') return reply(405, { message: 'Not here' })
    if (!body) return reply(413, { message: 'That picture is too big.' })

    const slot = await rpc('upload_slot', { kind: ask.get('kind'), place: ask.get('place'), credit: ask.get('credit') }, token, PUBLIC)
    const given = await slot.json()
    if (!slot.ok) return reply(400, { code: given.code, message: given.code === 'P0001' ? given.message : 'That picture could not be added.' })

    const picture = clean(body, jpeg)
    /* Private pictures shouldn't be kept by the delivery network. The app also asks at a new address each time. */
    const saved = await store(`${given.bucket}/${given.path}`, { method: 'POST', headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': given.bucket === 'avatars' ? 'max-age=86400' : 'no-store', 'x-upsert': 'false' }, body: picture })
    if (!saved.ok) throw new Error(`storage said ${saved.status}`)
    const done = await rpc('finish_upload', { file: given.path }, SERVICE, SERVICE)
    if (!done.ok) {
      await store(given.bucket, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prefixes: [given.path] }) })
      throw new Error('finish_upload failed')
    }
    const old = (await done.json()) as string | null
    if (old) await store(given.bucket, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prefixes: [old] }) })
    return reply(200, { path: given.path })
  } catch (e) {
    if (e instanceof BadPicture) return reply(415, { message: "That file isn't a picture around can use. Try another one." })
    console.error(e)
    return reply(500, { message: 'The picture could not be saved. Try again.' })
  }
})
