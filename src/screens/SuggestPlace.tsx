import { useState } from 'react'
import type { ChangeEvent, SyntheticEvent } from 'react'
import { rpc } from '../api'
import { BlankRow } from '../components/cards'
import { Button, Sheet } from '../components/ui'
import { categories } from '../data/places'
import { town } from '../data/towns'
import type { CategoryId } from '../data/types'
import { go } from '../router'
import { useApp } from '../state'
import { Field } from './Account'

export function SuggestPlace() {
  const { me, act } = useApp()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [address, setAddress] = useState('')
  const [note, setNote] = useState('')
  const [category, setCategory] = useState<CategoryId | ''>('')
  const [owner, setOwner] = useState(false)
  const send = (e: SyntheticEvent) => {
    e.preventDefault()
    void act(() => rpc('suggest_place', { name, category, address, note, owner, in_town: town.id }), "Thanks. We'll check it before it goes on the map.").then((ok) => { if (ok) { setOpen(false); setName(''); setAddress(''); setNote('') } })
  }
  return (
    <>
      <BlankRow art="magnifier" title="Missing a place?" body="Suggest it, or ask for a listing if it's your business. It's free." action="Suggest a place" onAction={() => (me ? setOpen(true) : go('sign-up'))} />
      {open && (
        <Sheet title="Suggest a place" onClose={() => setOpen(false)}>
          <form noValidate onSubmit={send} className="flex flex-col gap-4">
            <Field label="Place name" value={name} maxLength={60} onChange={(e: ChangeEvent<HTMLInputElement>) => setName(e.target.value)} />
            <Field label="Street address" value={address} maxLength={80} hint={`In or near ${town.name}. No private homes, please.`} onChange={(e: ChangeEvent<HTMLInputElement>) => setAddress(e.target.value)} />
            <label className="font-semibold">What kind of place?<select value={category} onChange={(e: ChangeEvent<HTMLSelectElement>) => setCategory(e.target.value as CategoryId)} className="mt-1.5 block h-12 w-full rounded-control border border-muted bg-surface px-3 font-normal"><option value="">Choose one</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
            <label className="font-semibold">Anything else? (optional)<textarea rows={3} maxLength={400} value={note} onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setNote(e.target.value)} placeholder="Hours, website, business phone" className="mt-1.5 block w-full resize-none rounded-control border border-muted bg-surface p-3 font-normal" /></label>
            <label className="flex min-h-11 items-center gap-3"><input type="checkbox" checked={owner} onChange={(e: ChangeEvent<HTMLInputElement>) => setOwner(e.target.checked)} className="size-5 shrink-0" />I own or run this business</label>
            <Button type="submit" block>Send</Button>
          </form>
        </Sheet>
      )}
    </>
  )
}
