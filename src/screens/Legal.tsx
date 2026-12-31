import type { ReactNode } from 'react'
import { Screen } from '../components/AppShell'
import { IconButton } from '../components/ui'
import { photos } from '../data/photos'
import { back } from '../router'

const Back = () => <IconButton icon="back" label="Back" onClick={back} className="-ml-2" />
const Part = ({ title, children }: { title: string; children: ReactNode }) => <section><h2 className="mb-1.5 text-title font-bold">{title}</h2><div className="flex flex-col gap-2">{children}</div></section>
const Draft = () => <p className="rounded-control bg-brand p-3 text-small text-on-brand">Early version, for testing. It will be reviewed before around opens to the public.</p>

export function Privacy() {
  return (
    <Screen title="Privacy" action={<Back />}>
      <Draft />
      <Part title="What we keep"><p>Your email, name, username, portrait choice and bio. The places you check in at, when, what you wrote, and who may see it. Places you save, your friends, people you block, reports you send, and your points and badges.</p><p>We also keep a private log of visits, used only to stop repeat check-ins being counted twice.</p></Part>
      <Part title="What we don't"><p>We don't collect your phone's location. If you tap "Find me", your phone works it out and nothing is sent to us. There are no ads and no tracking tools, and we don't sell information.</p></Part>
      <Part title="Who can see things"><p>Check-ins marked Friends are seen by friends you accepted. Check-ins marked Only me are seen by you. Your profile is seen by friends, and by people you send a request to. Moderators can read reports.</p></Part>
      <Part title="Where it is kept"><p>Accounts and check-ins are stored by Supabase, our database provider, which may keep them outside Canada.</p></Part>
      <Part title="Your choices"><p>In Profile you can download everything we hold about you, or delete your account. Deleting removes your profile, check-ins, friends, points and badges straight away. Backups clear on our provider's schedule. Reports you sent stay, without your name.</p></Part>
      <Part title="Age"><p>around is for adults, 18 and over, for now.</p></Part>
    </Screen>
  )
}

export function Terms() {
  return (
    <Screen title="Terms" action={<Back />}>
      <Draft />
      <Part title="Using around"><p>You must be 18 or older. One account each, and keep your password to yourself. Check in only at places you're really visiting.</p></Part>
      <Part title="Be decent"><p>No harassment, threats, impersonation, spam or posting other people's private details. Respect private property and opening hours. We may remove content or close accounts that break these rules.</p></Part>
      <Part title="Place details"><p>We check details against the sources shown, but things change. Call ahead if it matters. Places listed here haven't endorsed around.</p></Part>
      <Part title="Points and badges"><p>They're for fun and have no cash value. We may correct them if something goes wrong.</p></Part>
    </Screen>
  )
}

export function Help({ onReplay }: { onReplay: () => void }) {
  return (
    <Screen title="Help and credits" action={<Back />}>
      <Part title="New here?"><button type="button" onClick={onReplay} className="min-h-12 rounded-control border border-line bg-surface px-4 text-left font-semibold text-action">Watch the tutorial again</button></Part>
      <Part title="How we check places"><p><strong>Official</strong> details come from the business itself or the Town of Westlock. <strong>Mapped</strong> places come from OpenStreetMap. <strong>Listed</strong> places appear in public directories, and we haven't confirmed them.</p></Part>
      <Part title="Map"><p>Map data © <a className="font-semibold text-action underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>, under the Open Database Licence.</p></Part>
      <Part title="Photos"><p>Every photo is an illustration in the public domain (CC0), from the Unsplash collection on Wikimedia Commons. None shows a Westlock business. By {[...new Set(Object.values(photos).map((p) => p.by))].join(', ')}.</p></Part>
    </Screen>
  )
}
