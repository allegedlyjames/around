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
      <Part title="What we keep"><p>Your email, name, username, portrait or picture, and bio. The places you check in at, when, what you wrote, and who may see it. Photos you add to check-ins, your reviews, tips, comments and likes. Places you save, your friends, people you block, corrections, places and photos you send in, reports you make, notifications, and your points, badges and mayorships.</p><p>If the app breaks, we keep which screen you were on and the error, for 30 days. We also keep a private log of visits, used only to stop repeat check-ins being counted twice.</p></Part>
      <Part title="What we don't"><p>We don't follow your location. If you tap "Find me", your phone works it out and nothing is sent to us. Only if you choose Share my location do we store one position, rounded to about 100 metres, until the time you picked runs out or you stop. It isn't updated in the background and we keep no history of it. Pictures are redrawn on your phone and again on our server, which removes hidden details such as where they were taken. There are no ads and no tracking tools, and we don't sell information.</p></Part>
      <Part title="Who can see things"><p>New check-ins start as Only me: nobody else sees them. If you choose Approved friends, friends you accepted see the place, time, words and photo for 30 days. No check-in can be made public. Your profile is seen by friends, and by people you send a request to. A location you share is seen only by your friends, and only until it ends. Your profile picture can be seen by friends, by people you send a request to, and by anyone reading your reviews and tips. Photos of places are public once approved, with the name you give. Reviews and tips are public, with your name, portrait and the day you wrote them, but not the time or your username. Because only visitors can write them, they do tell people you've been there. If you turn on mayorships, your name and portrait show publicly on places where you're mayor, without your visits. Moderators can read reports, corrections, suggestions, and the text that was reported. The founder's tools show names, usernames and counts, never your email, private check-ins or location. Changes made with them are logged.</p></Part>
      <Part title="Where it is kept"><p>Accounts and check-ins are stored by Supabase, our database provider, which may keep them outside Canada.</p></Part>
      <Part title="Your choices"><p>In Profile you can make everything private at once, download everything we hold about you, or delete your account. Deleting removes your profile, check-ins, photos, reviews, tips, comments, friends, points and badges straight away. Backups clear on our provider's schedule. Reports and corrections you sent stay, without your name.</p></Part>
      <Part title="Age"><p>around is for adults, 18 and over, for now.</p></Part>
    </Screen>
  )
}

export function Terms() {
  return (
    <Screen title="Terms" action={<Back />}>
      <Draft />
      <Part title="Using around"><p>You must be 18 or older. One account each, and keep your password to yourself. Check in only at places you're really visiting, and only share photos you took. Ask before posting a picture of someone else.</p></Part>
      <Part title="Be decent"><p>Reviews should be your own honest experience: don't review your own business or a competitor's. No harassment, threats, impersonation, spam or posting other people's private details. Respect private property and opening hours. We may remove content or close accounts that break these rules.</p></Part>
      <Part title="Place details"><p>We check details against the sources shown, but things change. Call ahead if it matters. Places listed here haven't endorsed around.</p></Part>
      <Part title="Points and badges"><p>They're for fun and have no cash value. We may correct them if something goes wrong.</p></Part>
    </Screen>
  )
}

export function Help({ onReplay }: { onReplay: () => void }) {
  return (
    <Screen title="Help and credits" action={<Back />}>
      <Part title="New here?"><button type="button" onClick={onReplay} className="min-h-12 rounded-control border border-line bg-surface px-4 text-left font-semibold text-action">Watch the tutorial again</button></Part>
      <Part title="How we check places"><p><strong>Official</strong> details come from the business itself or the Town of Westlock. <strong>Mapped</strong> places come from OpenStreetMap. <strong>Listed</strong> places appear in public directories, and we haven't confirmed them. <strong>Confirmed open</strong> means someone from around in Westlock says so. See something wrong? Use Suggest a correction on the place's page.</p></Part>
      <Part title="Map"><p>Map data © <a className="font-semibold text-action underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>, under the Open Database Licence.</p></Part>
      <Part title="Pictures"><p>The photo on Explore is a real one of Westlock, by <a className="font-semibold text-action underline" href="https://www.flickr.com/photos/wilsonhui/10119990274" target="_blank" rel="noreferrer">Wilson Hui</a>, <a className="font-semibold text-action underline" href="https://creativecommons.org/licenses/by/2.0/" target="_blank" rel="noreferrer">CC BY 2.0</a>, cropped. Places without a licensed photo have a drawing instead.</p><p>Photos used as decoration are in the public domain (CC0), from the Unsplash collection on Wikimedia Commons, and don't show Westlock. By {[...new Set(Object.entries(photos).filter(([id]) => id !== 'elevator').map(([, p]) => p.by))].join(', ')}.</p></Part>
    </Screen>
  )
}
