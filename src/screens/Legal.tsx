import type { ReactNode } from 'react'
import { Screen } from '../components/AppShell'
import { IconButton } from '../components/ui'
import { photos } from '../data/photos'
import { CONTACT, UPDATED } from '../data/contact'
import { back, go } from '../router'

const Back = () => <IconButton icon="back" label="Back" onClick={back} className="-ml-2" />
const Part = ({ title, children }: { title: string; children: ReactNode }) => <section><h2 className="mb-1.5 text-title font-bold">{title}</h2><div className="flex flex-col gap-2">{children}</div></section>
const Out = ({ href, children }: { href: string; children: ReactNode }) => <a className="font-semibold text-action underline underline-offset-2" href={href} target="_blank" rel="noreferrer">{children}</a>
export const Mail = ({ about }: { about?: string }) => <a className="font-semibold break-all text-action underline underline-offset-2" href={`mailto:${CONTACT}${about ? `?subject=${encodeURIComponent(about)}` : ''}`}>{CONTACT}</a>
const List = ({ items }: { items: ReactNode[] }) => <ul className="flex list-disc flex-col gap-1.5 pl-5">{items.map((x, i) => <li key={i}>{x}</li>)}</ul>
const Intro = ({ children }: { children: ReactNode }) => <div className="rounded-card bg-surface p-4"><p>{children}</p><p className="mt-2 text-small text-muted">In effect from {UPDATED}</p></div>

/* Keep both pages true to what the app does. If a feature changes what is stored or shown, change these too, and the date. */
export function Privacy() {
  return (
    <Screen title="Privacy notice" action={<Back />}>
      <Intro>around is a community app for Westlock and Barrhead, Alberta. This notice says what we collect, why, who sees it and what you can do about it. By creating an account you agree to it. If you don't agree, please don't create one.</Intro>
      <Part title="What we collect">
        <List items={[
          <><strong>Your account:</strong> email, password (stored scrambled, so we can't read it), name, username, town, portrait or picture, cover, bio, and that you said you're 18 or older.</>,
          <><strong>What you add to your profile, if you want to:</strong> interests, favourite places, a website, and your Instagram or Facebook name.</>,
          <><strong>What you do:</strong> check-ins with their time, words and photos, reviews, tips, comments, likes, saved and recommended places, collections, points, badges and mayorships.</>,
          <><strong>Your people:</strong> friends, friend requests (including a username you typed, even if nobody has it) and people you block.</>,
          <><strong>How often you search for people or open profiles,</strong> for one day, to stop anyone copying the member list. We don't record what you searched for.</>,
          <><strong>What you send us:</strong> places, place photos, corrections, reports and emails.</>,
          <><strong>Your location, only if you choose to share it.</strong> See below.</>,
          <><strong>Technical records:</strong> if the app breaks, the screen and the error. Our providers also log things like IP addresses to run and protect their services.</>,
        ]} />
      </Part>
      <Part title="Why we use it">
        <p>To run your account, show what you chose to share, work out points, badges and mayors, send account emails, answer you, fix problems, and keep people safe from spam and abuse. Nothing else. There are no ads and no tracking tools, and we don't sell your information.</p>
      </Part>
      <Part title="Location">
        <p>We don't follow you. "Find me" works on your phone and sends us nothing.</p>
        <p>If you choose Share my location, we store one spot, rounded to about 100 metres, for the time you pick. Only your friends can see it, and it stops showing when the time runs out or you stop. It isn't updated in the background. The old spot is deleted the next time anyone uses location sharing.</p>
        <p>A check-in also says where you were and when, so treat it the same way. Pictures are redrawn on your phone and again on our server, which removes hidden details such as where they were taken.</p>
      </Part>
      <Part title="Who can see what">
        <List items={[
          <><strong>Only you:</strong> your email, passport, and every check-in and collection marked Only me. New ones start that way. So do your saved places and friends list, unless you change it.</>,
          <><strong>Friends you approved:</strong> your profile, the parts of it you left on Friends in Settings (your town, what you're into, badges, recommendations, and your reviews and tips in one list start that way), and check-ins you share, for 30 days. People you send a friend request to can open your profile, but see only what everyone would.</>,
          <><strong>Other members, only if you turn on Let people find me.</strong> It's off until you do. Then any signed-in member can find you by name or username, may see you suggested, and can open your profile: picture, cover, name, username, bio, how many friends you share, and the parts you set to Everyone. You can turn it off at any time, and it stops at once.</>,
          <><strong>Check-ins you set to Everyone:</strong> members who can open your profile see the place, the day and your words, starting the next day, for 90 days. They never see the time or the photo, and only your latest visit to each place, so a routine doesn't show. This isn't offered for hotels and other places to stay.</>,
          <><strong>Everyone:</strong> your reviews and tips, with your name, portrait or picture, and the day you wrote them. They show that you've been there. The number of people who recommend a place is public too, without names. Place photos we approve are public with the name you give. So is your name on a place where you're mayor, if you turned mayorships on.</>,
          <><strong>Moderators and the founder:</strong> reports, corrections, suggestions, submitted photos and anything that was reported, plus names, usernames, pictures, covers, towns and activity counts. The app's own tools don't show them your email, private check-ins or location. The founder also runs the database and could reach more when it's needed to fix a problem, protect someone or follow the law.</>,
        ]} />
        <p>We may share information if the law requires it, or to prevent serious harm to someone.</p>
      </Part>
      <Part title="Companies that help us, and other countries">
        <List items={[
          <><strong>Supabase</strong> (United States) runs our accounts, database and picture storage, and sends account emails. Our database is kept in Canada. Some processing may happen in other countries.</>,
          <><strong>GitHub</strong> (United States) delivers the app to your phone.</>,
          <><strong>Microsoft</strong> (United States) provides our email, if you write to us.</>,
        ]} />
        <p>We use them only for these services, and their own privacy policies apply too. While it is in another country, that country's courts and authorities may be able to get it under their laws. The founder of around can answer questions about this at <Mail about="Privacy question" />.</p>
        <p>Links to Google Maps, Apple Maps, phone numbers and websites open only when you tap them. What happens there follows their own rules.</p>
      </Part>
      <Part title="How long we keep it">
        <List items={[
          'Your account and what you posted: until you delete it or your account.',
          'A replaced or removed picture: deleted right away, though copies already loaded can last about a day.',
          'App errors: about 30 days.',
          'Reports and corrections: kept after you leave, without your name, so we can act on them.',
          'A log of changes made by the founder and moderators, which can include a username: kept to protect everyone.',
          "Our providers' backups and logs: until they expire on the provider's schedule.",
        ]} />
      </Part>
      <Part title="Your choices and rights">
        <p>In Profile you can edit your details. In Settings you can choose who sees each part, make everything private at once, download your data, sign out everywhere, or delete your account. Deleting is immediate and can't be undone.</p>
        <p>You can also email us to ask what we hold about you, how it was used, or to correct it. We answer within 45 days, and may need to check that it's really you. You can withdraw your agreement at any time by deleting your account.</p>
      </Part>
      <Part title="Keeping it safe">
        <p>Connections are encrypted, access rules are enforced by the database, and uploads are checked. No service can promise perfect security. If a breach creates a real risk of significant harm, we'll tell Alberta's Information and Privacy Commissioner, and the people affected, as the law requires.</p>
      </Part>
      <Part title="On your phone">
        <p>We keep a few things in your browser: your sign-in, your home town and any town you're visiting, and a copy of the app and places so it opens without a connection. We don't use advertising cookies.</p>
      </Part>
      <Part title="Age"><p>around is for people 18 and over. If you think someone younger has an account, tell us and we'll remove it.</p></Part>
      <Part title="Changes"><p>If we change this notice, we'll update the date above. If the change is important, we'll say so in the app before it takes effect.</p></Part>
      <Part title="Questions and complaints">
        <p>The founder of around is responsible for privacy. Email <Mail about="Privacy" />.</p>
        <p>If you're not happy with our answer, you can contact the <Out href="https://oipc.ab.ca">Office of the Information and Privacy Commissioner of Alberta</Out>, 1-888-878-4044.</p>
      </Part>
    </Screen>
  )
}

export function Terms() {
  return (
    <Screen title="Terms and conditions" action={<Back />}>
      <Intro>These terms are the agreement between you and around, a community app for Westlock and Barrhead, Alberta. By creating an account or using around, you accept them and the <button type="button" onClick={() => go('privacy')} className="font-semibold text-action underline underline-offset-2">privacy notice</button>.</Intro>
      <Part title="1. Who can use around"><p>You must be 18 or older. Keep one account, give a working email, and don't pretend to be someone else, in your name, picture, cover or links. Keep your password to yourself, and tell us if you think someone else has used your account.</p></Part>
      <Part title="2. Check-ins, points and badges"><p>Check in only when you're really there. Points, levels, badges and mayorships are for fun. They have no cash value and can't be sold or swapped. We may correct or remove them if there was a mistake or cheating.</p></Part>
      <Part title="3. Be decent">
        <p>Don't use around to:</p>
        <List items={[
          'harass, threaten, stalk, shame or discriminate against anyone',
          "share someone's private details, home or whereabouts without their permission",
          'post sexual, violent, hateful or illegal content, or anything involving children in a harmful way',
          'post false information about a person or business, or review your own business or a competitor',
          'send spam, run ads without our permission, or copy or collect other people\'s profiles or information',
          'break into, overload, copy in bulk or get around the limits of the app',
        ]} />
        <p>To report something, use Report in the app or email us.</p>
      </Part>
      <Part title="4. Reviews and tips"><p>Only write about places you've been to, and be honest and fair. They are the opinion of the person who wrote them, not of around.</p></Part>
      <Part title="5. What you post stays yours">
        <p>You keep your rights in what you post. You give us permission, free of charge, to store it, resize it and show it in around to the people you chose, for as long as it's posted. For reviews, tips and approved place photos, that means everyone. For your profile, cover and collections, it means the people you chose in Settings.</p>
        <p>Only post photos and words you made or have permission to use, and ask people before posting a picture of them. Deleting something ends our permission, apart from backups and copies others already made. We won't use your posts in advertising without asking you.</p>
        <p>If something here uses your work without permission, email us with a link and proof that it's yours. We'll look into it and take it down if you're right.</p>
      </Part>
      <Part title="6. Places and businesses"><p>We check details against the sources shown, but hours, addresses and pin positions can be wrong or out of date. Call ahead if it matters. A listing is free, and doesn't mean that a business endorses around or that we endorse it. Owners can ask us to add, correct or remove a listing.</p></Part>
      <Part title="7. Stay safe"><p>Look up from your phone. Respect private property, closing times and signs, and never check in while driving. Think before sharing where you are, and meet people carefully. around is not for emergencies: call 911.</p></Part>
      <Part title="8. Removing content and pausing accounts"><p>We may hide or remove content, or pause or close an account, if these terms are broken or someone could be harmed. If you think we got it wrong, email us and a person will look at it again. You can stop using around and delete your account at any time.</p></Part>
      <Part title="9. The app itself"><p>The around name, logo, design, drawings and badges belong to around. Map data belongs to OpenStreetMap contributors, and some pictures have their own licences, listed in Help and credits. We may change, pause or end parts of around. If we ever close it, we'll try to give you time to download your data.</p></Part>
      <Part title="10. No guarantees"><p>around is free and provided as it is. We work to keep it running, accurate and safe, but we can't promise that it always will be. As far as the law allows, we make no warranties about it.</p></Part>
      <Part title="11. Our responsibility"><p>As far as the law allows, around and the people who run it aren't responsible for indirect losses, for what other people do or post, or for what happens at a place you visit. Nothing here takes away rights you have under Alberta or Canadian law that can't be waived, or limits responsibility that the law doesn't let us limit.</p></Part>
      <Part title="12. Law"><p>The laws of Alberta, and the laws of Canada that apply there, govern these terms, and Alberta courts deal with disputes. Please write to us first. Most things can be sorted out by email.</p></Part>
      <Part title="13. Changes"><p>We may update these terms. We'll change the date above, and say so in the app first if the change is important. If you keep using around after that, you accept the new terms. If one part turns out not to be valid, the rest still applies.</p></Part>
      <Part title="14. Contact"><p>Email <Mail about="Terms" />.</p></Part>
    </Screen>
  )
}

export function Help({ onReplay }: { onReplay: () => void }) {
  return (
    <Screen title="Help and credits" action={<Back />}>
      <Part title="New here?"><button type="button" onClick={onReplay} className="min-h-12 rounded-control border border-line bg-surface px-4 text-left font-semibold text-action">Watch the tutorial again</button></Part>
      <Part title="Contact us"><p>Questions, problems, a business listing, or anything else: <Mail />. A person reads it.</p></Part>
      <Part title="How we check places"><p><strong>Official</strong> details come from the business itself, or from the town, county or province that runs the place. <strong>Mapped</strong> places come from OpenStreetMap. <strong>Listed</strong> places appear in public directories, and we haven't confirmed them. <strong>Confirmed open</strong> means someone from around says so. A place outside town limits says which county it's in. See something wrong? Use Suggest a correction on the place's page.</p></Part>
      <Part title="Map"><p>Map data © <a className="font-semibold text-action underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>, under the Open Database Licence.</p></Part>
      <Part title="Pictures"><p>The photo on Explore is a real one of Westlock, by <a className="font-semibold text-action underline" href="https://www.flickr.com/photos/wilsonhui/10119990274" target="_blank" rel="noreferrer">Wilson Hui</a>, <a className="font-semibold text-action underline" href="https://creativecommons.org/licenses/by/2.0/" target="_blank" rel="noreferrer">CC BY 2.0</a>, cropped. Places without a licensed photo have a drawing instead.</p><p>Photos used as decoration are in the public domain (CC0), from the Unsplash collection on Wikimedia Commons, and don't show Westlock or Barrhead. By {[...new Set(Object.entries(photos).filter(([id]) => id !== 'elevator').map(([, p]) => p.by))].join(', ')}.</p></Part>
    </Screen>
  )
}
