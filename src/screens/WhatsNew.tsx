import { useState } from 'react'
import { rpc } from '../api'
import { Icon } from '../components/Icons'
import { Button, Sheet } from '../components/ui'
import { go } from '../router'
import { useApp } from '../state'

const KEY = 'around.news'
const THIS = 'towns-and-people'
/* Whoever joined after this was told all of it while signing up. */
const SINCE = '2027-01-01T03:00:00Z'

/** Shown once to people who were here before, because the privacy notice changed in ways that matter to them. */
export function WhatsNew() {
  const { me, act } = useApp()
  const [seen, setSeen] = useState(() => { try { return localStorage.getItem(KEY) === THIS } catch { return true } })
  if (!me || seen || me.joined >= SINCE) return null
  const done = () => { try { localStorage.setItem(KEY, THIS) } catch { /* It may show again. */ } setSeen(true) }
  return (
    <Sheet title="What's new on around" onClose={done}>
      <ul className="flex flex-col gap-3">
        <li className="flex gap-3"><span className="text-action"><Icon name="map" size={22} /></span><span><strong>Barrhead is here.</strong> Visiting? Tap the town name on the map to look around and check in there. Your home town stays the same.</span></li>
        <li className="flex gap-3"><span className="text-action"><Icon name="profile" size={22} /></span><span><strong>Your profile does more.</strong> Add a cover, interests, favourite places and your own collections.</span></li>
        <li className="flex gap-3"><span className="text-action"><Icon name="search" size={22} /></span><span><strong>People search.</strong> You're hidden from it unless you turn it on.</span></li>
        <li className="flex gap-3"><span className="text-action"><Icon name="lock" size={22} /></span><span><strong>The privacy notice has changed</strong> to cover all of this. What friends see of your profile is in Settings. <button type="button" onClick={() => { done(); go('privacy') }} className="py-1 font-semibold text-action underline underline-offset-2">Read it</button></span></li>
      </ul>
      {!me.discoverable && <Button block onClick={() => void act(() => rpc('save_visibility', { find_me: true, parts: {} }), 'People can find you now').then((ok) => ok && done())}>Let people find me</Button>}
      <Button block variant="secondary" onClick={done}>{me.discoverable ? 'Got it' : 'Stay hidden'}</Button>
    </Sheet>
  )
}
