import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent, KeyboardEvent, PointerEvent } from 'react'
import { AppError, forgetPictures, upload } from '../api'
import type { Place } from '../data/types'
import { useApp } from '../state'
import { Icon } from './Icons'
import { ProfileCover } from './ProfileCover'
import { Avatar, Button, Sheet } from './ui'

interface View { x: number; y: number; z: number }
const START: View = { x: 0, y: 0, z: 1 }

/** Draws the chosen part of the picture. The preview and the saved file both come from here, so they always match. */
function draw(canvas: HTMLCanvasElement, image: ImageBitmap, v: View) {
  const k = Math.max(canvas.width / image.width, canvas.height / image.height) * v.z
  const w = image.width * k
  const h = image.height * k
  const g = canvas.getContext('2d')
  g?.clearRect(0, 0, canvas.width, canvas.height)
  g?.drawImage(image, (canvas.width - w) / 2 + v.x * canvas.width, (canvas.height - h) / 2 + v.y * canvas.height, w, h)
}
/** Keeps the picture covering the whole frame. */
function hold(v: View, image: ImageBitmap, ratio: number): View {
  const z = Math.min(4, Math.max(1, v.z))
  const k = Math.max(ratio / image.width, 1 / image.height) * z
  const mx = Math.max(0, (image.width * k / ratio - 1) / 2)
  const my = Math.max(0, (image.height * k - 1) / 2)
  return { x: Math.min(mx, Math.max(-mx, v.x)), y: Math.min(my, Math.max(-my, v.y)), z }
}

/** Pick or take a picture, move and zoom it, then save. */
export function PictureSheet({ kind, place, onClose }: { kind: 'avatar' | 'cover' | 'place'; place?: Place; onClose: () => void }) {
  const { me, act } = useApp()
  const [image, setImage] = useState<ImageBitmap | null>(null)
  const [view, setView] = useState<View>(START)
  const [credit, setCredit] = useState(me?.name ?? '')
  const [mine, setMine] = useState(false)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const canvas = useRef<HTMLCanvasElement>(null)
  const fingers = useRef(new Map<number, { x: number; y: number }>())
  const [w, h] = kind === 'avatar' ? [512, 512] : kind === 'cover' ? [1280, 576] : [1200, 800]
  const ratio = w / h

  useEffect(() => { if (image && canvas.current) draw(canvas.current, image, view) }, [image, view])
  useEffect(() => () => image?.close(), [image])

  const pick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setProblem('')
    if (file.size > 30_000_000) return setProblem('That file is very large. Pick one under 30 MB.')
    try {
      const next = await createImageBitmap(file, { imageOrientation: 'from-image' })
      setImage(next)
      setView(START)
    } catch { setProblem("That file isn't a picture this phone can open. Try a JPEG or PNG.") }
  }
  const move = (e: PointerEvent<HTMLCanvasElement>) => {
    const last = fingers.current.get(e.pointerId)
    if (!last || !image) return
    const box = e.currentTarget.getBoundingClientRect()
    const other = [...fingers.current].find(([id]) => id !== e.pointerId)?.[1]
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (other) {
      const before = Math.hypot(last.x - other.x, last.y - other.y)
      const after = Math.hypot(e.clientX - other.x, e.clientY - other.y)
      if (before > 0) setView((v) => hold({ ...v, z: (v.z * after) / before }, image, ratio))
    } else setView((v) => hold({ ...v, x: v.x + (e.clientX - last.x) / box.width, y: v.y + (e.clientY - last.y) / box.height }, image, ratio))
  }
  const nudge = (e: KeyboardEvent) => {
    const by = ({ ArrowLeft: [-0.03, 0], ArrowRight: [0.03, 0], ArrowUp: [0, -0.03], ArrowDown: [0, 0.03] } as Record<string, [number, number]>)[e.key]
    if (!by || !image) return
    e.preventDefault()
    setView((v) => hold({ ...v, x: v.x + by[0], y: v.y + by[1] }, image, ratio))
  }
  const save = async () => {
    if (!canvas.current) return
    if (kind === 'place' && !mine) return setProblem('Tick the box to confirm you may share this photo.')
    setBusy(true)
    setProblem('')
    const blob = await new Promise<Blob | null>((done) => { canvas.current?.toBlob(done, 'image/jpeg', 0.85) })
    const ok = blob && await act(async () => {
      try { await upload(kind, blob, place ? { place: place.id, credit } : {}) } catch (e) { setProblem(e instanceof AppError && e.message !== 'signed-out' ? e.message : 'That took too long. Try again.'); throw e }
    }, kind !== 'place' ? (kind === 'avatar' ? 'Your new picture is up' : 'Your new cover is up') : "Thanks. It shows once it's been checked.")
    setBusy(false)
    if (ok) onClose()
  }

  const option = 'flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-control border border-line bg-surface font-semibold text-action focus-within:outline-3 focus-within:outline-accent'
  const choose = (
    <div className="grid grid-cols-2 gap-3">
      <label className={option}><Icon name="map" size={20} />Gallery<input type="file" accept="image/*" aria-label="Choose from gallery" className="sr-only" onChange={(e: ChangeEvent<HTMLInputElement>) => void pick(e)} /></label>
      <label className={option}><Icon name="camera" size={20} />Camera<input type="file" accept="image/*" capture={kind === 'avatar' ? 'user' : 'environment'} aria-label="Take a picture" className="sr-only" onChange={(e: ChangeEvent<HTMLInputElement>) => void pick(e)} /></label>
    </div>
  )
  return (
    <Sheet title={kind === 'avatar' ? 'Your picture' : kind === 'cover' ? 'Your cover' : `Photo of ${place?.name ?? ''}`} onClose={onClose}>
      {image ? (
        <>
          <canvas
            ref={canvas} width={w} height={h} tabIndex={0} role="img" aria-label="Your picture. Drag to move it, or use the arrow keys."
            onKeyDown={nudge} onPointerMove={move}
            onPointerDown={(e: PointerEvent<HTMLCanvasElement>) => { e.currentTarget.setPointerCapture(e.pointerId); fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY }) }}
            onPointerUp={(e: PointerEvent<HTMLCanvasElement>) => { fingers.current.delete(e.pointerId) }} onPointerCancel={(e: PointerEvent<HTMLCanvasElement>) => { fingers.current.delete(e.pointerId) }}
            className={`mx-auto block cursor-grab touch-none bg-canvas ${kind === 'avatar' ? 'w-64 max-w-full rounded-full' : 'w-full rounded-card'}`}
          />
          <label className="flex items-center gap-3 text-small font-semibold"><Icon name="minus" size={18} /><input type="range" min={1} max={4} step={0.01} value={view.z} aria-label="Zoom" onChange={(e: ChangeEvent<HTMLInputElement>) => setView((v) => hold({ ...v, z: Number(e.target.value) }, image, ratio))} className="h-11 min-w-0 flex-1 accent-[var(--role-action)]" /><Icon name="plus" size={18} /></label>
          <p className="-mt-2 text-center text-small text-muted">Drag to move. Pinch or slide to zoom.</p>
        </>
      ) : kind === 'avatar' && me ? <span className="mx-auto"><Avatar person={me} size={176} ring={false} /></span> : kind === 'cover' && me ? <span className="block aspect-[20/9] overflow-hidden rounded-card"><ProfileCover path={me.cover} seed={me.id} /></span> : <p className="text-muted">Only send photos you took, or have permission to share. Someone from around checks each one before it shows.</p>}
      {choose}
      {image && kind === 'place' && (
        <>
          <label className="font-semibold">Photo by<input value={credit} maxLength={40} onChange={(e: ChangeEvent<HTMLInputElement>) => setCredit(e.target.value)} className="mt-1.5 block h-12 w-full rounded-control border border-muted bg-surface px-3 font-normal" /></label>
          <label className="flex min-h-11 items-start gap-3"><input type="checkbox" checked={mine} onChange={(e: ChangeEvent<HTMLInputElement>) => setMine(e.target.checked)} className="mt-0.5 size-5 shrink-0" />I took this photo or have permission, and around may show it publicly with that name.</label>
        </>
      )}
      {problem && <p role="alert" className="rounded-control bg-canvas p-3 font-semibold text-danger">{problem}</p>}
      {image && <Button block disabled={busy} onClick={() => void save()}>{busy ? 'Checking and saving…' : kind === 'avatar' ? 'Save picture' : kind === 'cover' ? 'Save cover' : 'Send for review'}</Button>}
      {!image && kind === 'avatar' && me?.avatar && <Button block variant="secondary" disabled={busy} onClick={() => { setBusy(true); void act(() => forgetPictures('avatar'), 'Picture removed').then((ok) => { setBusy(false); if (ok) onClose() }) }}>Remove picture</Button>}
      {!image && kind === 'cover' && me?.cover && <Button block variant="secondary" disabled={busy} onClick={() => { setBusy(true); void act(() => forgetPictures('cover'), 'Cover removed').then((ok) => { setBusy(false); if (ok) onClose() }) }}>Remove cover</Button>}
      {kind === 'cover' && <p className="text-small text-muted">Anyone who can open your profile sees it. Without one, a piece of your town's map shows.</p>}
      {kind === 'avatar' && <p className="text-small text-muted">Friends see it, and so does anyone reading a review or tip you write. Without one, your drawn portrait shows.</p>}
    </Sheet>
  )
}
