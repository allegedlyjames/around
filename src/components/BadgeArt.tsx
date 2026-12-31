import { useId } from 'react'
import type { ReactNode } from 'react'
import type { BadgeDefinition, BadgeShape, Rarity } from '../data/types'
import { drawn } from './badgeScenes'

/*
  Badge artwork. A badge = silhouette + scene + rarity rim, drawn on a 120 grid.
  Colours here are artwork, not interface, so they live with the drawings.
*/
const scallop = Array.from({ length: 12 }, (_, i) => {
  const p = (d: number) => `${(60 + 48 * Math.cos(d)).toFixed(1)} ${(60 + 48 * Math.sin(d)).toFixed(1)}`
  return `${i ? '' : `M${p(0)}`}A14 14 0 0 1 ${p(((i + 1) * Math.PI) / 6)}`
}).join('') + 'Z'

const shapes: Record<BadgeShape, string> = {
  round: 'M60 10a50 50 0 1 1 0 100 50 50 0 1 1 0-100z',
  hex: 'M60 8 105 34v52l-45 26-45-26V34z',
  arch: 'M14 108V56a46 46 0 0 1 92 0v52z',
  shield: 'M60 8c14 9 29 12 45 12v42c0 25-20 42-45 51C35 104 15 87 15 62V20c16 0 31-3 45-12z',
  diamond: 'M60 5 115 60 60 115 5 60z',
  scallop,
  octagon: 'M39 9h42l30 30v42l-30 30H39L9 81V39z',
  pennant: 'M16 12h88v74l-44 24-44-24z',
  ticket: 'M8 24h104v24a12 12 0 0 0 0 24v24H8V72a12 12 0 0 0 0-24z',
  crest: 'M60 6l14 10 18-3 3 17 13 12-7 16 3 18-17 7-9 16-18-4-18 4-9-16-17-7 3-18-7-16 13-12 3-17 18 3z',
  drop: 'M20 12h80a10 10 0 0 1 10 10v54a10 10 0 0 1-10 10H78l-18 24-18-24H20a10 10 0 0 1-10-10V22a10 10 0 0 1 10-10z',
}

const steam = <path d="M48 30c-5-6 5-9 0-16M60 28c-5-6 5-9 0-16M72 30c-5-6 5-9 0-16" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" opacity=".75" />

const scenes: Record<string, ReactNode> = {
  map: (
    <><rect width="120" height="120" fill="#2878e8" /><circle cx="60" cy="52" r="62" fill="#4f97f2" /><path d="M22 58l25-9 26 9 25-9v43l-25 9-26-9-25 9z" fill="#fff" /><path d="M47 49v43M73 58v43" stroke="#c9dcf4" strokeWidth="2" /><path d="M22 78c18-12 30 10 48-4 10-7 18-4 28-9v27l-25 9-26-9-25 9z" fill="#a9dbb4" /><path d="M30 92c10-14 20 0 34-12" stroke="#f3b73e" strokeWidth="4" strokeDasharray="1 7" strokeLinecap="round" fill="none" /><path d="M60 78C44 58 46 26 62 24c18 0 20 32-2 54z" fill="#142b4d" /><circle cx="61.5" cy="44" r="9" fill="#fff" /><circle cx="68" cy="37" r="4.5" fill="#f3b73e" /></>
  ),
  coffee: (
    <><rect width="120" height="120" fill="#7c2f2b" /><path d="M0 78h120v42H0z" fill="#5b201f" /><circle cx="60" cy="56" r="40" fill="#94423a" />{steam}<path d="M34 38h46v14c0 12-8 18-23 18S34 64 34 52z" fill="#f6e7d2" /><path d="M80 42h5a8 8 0 0 1 0 16h-6" stroke="#f6e7d2" strokeWidth="5" fill="none" /><ellipse cx="57" cy="38" rx="23" ry="5" fill="#4a2417" /><path d="M36 74h42v10c0 10-8 15-21 15s-21-5-21-15z" fill="#e8a33d" /><path d="M78 77h4a7 7 0 0 1 0 14h-5" stroke="#e8a33d" strokeWidth="5" fill="none" /><rect x="28" y="70" width="58" height="5" rx="2.5" fill="#fff" /><rect x="26" y="99" width="62" height="5" rx="2.5" fill="#fff" /></>
  ),
  trail: (
    <><rect width="120" height="120" fill="#8fd0ee" /><circle cx="82" cy="38" r="13" fill="#fff3c4" /><path d="M0 74 34 38l22 24 16-14 48 34v38H0z" fill="#4f8fae" /><path d="m34 38 9 10-7 5-5-4-7 0z" fill="#fff" /><path d="M0 84c30-14 60-10 120 4v32H0z" fill="#3f8f63" /><path d="M58 120c22-10-18-16 6-32" stroke="#f3dfb0" strokeWidth="8" fill="none" strokeLinecap="round" />{[[24, 92, 1], [40, 98, .8], [92, 96, 1.1], [80, 90, .7]].map(([x, y, s]) => <g key={x} transform={`translate(${x} ${y}) scale(${s})`}><path d="M0-34 11-16H6L14-2h-28l8-14h-5z" fill="#1f5c42" /><path d="M-2-2h4v7h-4z" fill="#6b4528" /></g>)}</>
  ),
  museum: (
    <><rect width="120" height="120" fill="#4b3b93" /><path d="M60 60 10 0h100z" fill="#6b57c8" opacity=".6" /><circle cx="60" cy="30" r="24" fill="#6b57c8" /><path d="M24 50 60 26l36 24z" fill="#f7edd8" /><circle cx="60" cy="42" r="4.5" fill="#4b3b93" /><path d="M22 50h76v6H22z" fill="#e6d3ac" />{[30, 45, 67, 82].map((x) => <path key={x} d={`M${x} 58h8v26h-8z`} fill="#f7edd8" />)}<path d="M54 64a6 6 0 0 1 12 0v20H54z" fill="#f3b73e" /><path d="M20 84h80v6H20zM15 90h90v7H15z" fill="#e6d3ac" /></>
  ),
  weather: (
    <><rect width="120" height="120" fill="#f8c04e" /><path d="M120 0v120H0z" fill="#2c5f95" /><circle cx="42" cy="44" r="15" fill="#fff5d6" />{[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <path key={a} d="M42 20v-7" transform={`rotate(${a} 42 44)`} stroke="#fff5d6" strokeWidth="4" strokeLinecap="round" />)}<path d="M54 74a13 13 0 0 1 3-25 17 17 0 0 1 32 5 11 11 0 0 1-1 20z" fill="#fff" /><path d="m60 82-4 9M72 82l-4 9M84 82l-4 9M66 95l-3 7" stroke="#8fd0ee" strokeWidth="4" strokeLinecap="round" /></>
  ),
  hockey: (
    <><rect width="120" height="120" fill="#dcecf8" /><path d="M0 60h120" stroke="#d64545" strokeWidth="6" /><circle cx="60" cy="60" r="30" fill="#f4faff" stroke="#2878e8" strokeWidth="4" /><g strokeLinecap="round" strokeLinejoin="round" fill="none"><path d="M88 18 48 86H28" stroke="#142b4d" strokeWidth="9" /><path d="M32 18 72 86h20" stroke="#b8742f" strokeWidth="9" /><path d="M42 86H28M78 86h14" stroke="#fff" strokeWidth="5" /></g><ellipse cx="60" cy="101" rx="12" ry="5" fill="#142b4d" /></>
  ),
  tip: (
    <><rect width="120" height="120" fill="#0f7f86" /><circle cx="60" cy="46" r="36" fill="#17a0a3" /><path d="M60 20a22 22 0 0 1 13 40c-3 3-4 5-4 9H51c0-4-1-6-4-9a22 22 0 0 1 13-40z" fill="#ffd866" /><path d="M53 44l7 6 7-6M60 50v18" stroke="#c4861a" strokeWidth="3" fill="none" strokeLinecap="round" /><path d="M51 72h18M53 78h14" stroke="#fff" strokeWidth="4" strokeLinecap="round" /><path d="M24 44h-6M102 44h-6M32 20l-4-4M88 20l4-4" stroke="#ffd866" strokeWidth="4" strokeLinecap="round" /></>
  ),
  cheers: (
    <><rect width="120" height="120" fill="#e0614a" /><circle cx="60" cy="60" r="40" fill="#ec7c63" /><g transform="rotate(14 42 66)"><path d="M26 46h30v40a5 5 0 0 1-5 5H31a5 5 0 0 1-5-5z" fill="#2878e8" /><path d="M24 40c4-8 10-4 12-6 6-4 9 0 12 2 6-2 10 2 9 8v6H24z" fill="#fff" /><path d="M26 56h-5a5 5 0 0 0-5 5v10a5 5 0 0 0 5 5h5" stroke="#2878e8" strokeWidth="5" fill="none" /></g><g transform="rotate(-14 80 66)"><path d="M65 46h30v40a5 5 0 0 1-5 5H70a5 5 0 0 1-5-5z" fill="#ffd166" /><path d="M63 40c4-8 10-4 12-6 6-4 9 0 12 2 6-2 10 2 9 8v6H63z" fill="#fff3dd" /><path d="M95 56h5a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5h-5" stroke="#ffd166" strokeWidth="5" fill="none" /></g><path d="M60 30V18M48 28l-5-9M72 28l5-9" stroke="#fff" strokeWidth="4" strokeLinecap="round" /></>
  ),
  ramen: (
    <><rect width="120" height="120" fill="#f2b84b" />{[0, 30, 60, 90, 120, 150].map((a) => <path key={a} d="M60 60 52-20h16zM60 60l-8 80h16z" fill="#f7ca72" transform={`rotate(${a} 60 60)`} />)}<path d="M84 14 58 58M94 20 66 60" stroke="#b8322a" strokeWidth="4.5" strokeLinecap="round" /><ellipse cx="60" cy="60" rx="38" ry="12" fill="#c96f2b" /><path d="M32 60c5-7 10 5 15-2s10 5 15-2 10 5 15-2 8 3 11 2" stroke="#ffe9ae" strokeWidth="4" fill="none" strokeLinecap="round" /><ellipse cx="44" cy="55" rx="9" ry="6" fill="#fff" /><ellipse cx="44" cy="55" rx="4" ry="3" fill="#f08c2e" /><path d="M66 52h14v8H66z" fill="#1f5c42" /><path d="M20 60h80c0 22-14 36-40 36S20 82 20 60z" fill="#b8322a" /><path d="M24 72c22 8 50 8 72 0" stroke="#fff" strokeWidth="4" fill="none" /><path d="M46 95h28v6H46z" fill="#8f231d" /></>
  ),
  sunrise: (
    <><rect width="120" height="120" fill="#26346b" /><path d="M0 40h120v80H0z" fill="#7b4a8c" /><path d="M0 58h120v62H0z" fill="#e56f6b" /><path d="M0 72h120v48H0z" fill="#f9a65a" /><circle cx="60" cy="84" r="22" fill="#fff0b8" /><path d="M0 86h120v34H0z" fill="#1b2a52" /><path d="M14 86V74h10v12zM28 86V68l8-6 8 6v18zM80 86V70h14v16zM98 86V76h12v10z" fill="#1b2a52" /><path d="M32 74h3M87 76h3M40 74h2" stroke="#fff0b8" strokeWidth="3" /><path d="M50 97h20M44 104h32" stroke="#f9a65a" strokeWidth="3" strokeLinecap="round" /><path d="M36 34q5-5 8 0 4-5 8 0M66 26q4-4 6.5 0 3-4 6.5 0" stroke="#fff" strokeWidth="2.5" fill="none" strokeLinecap="round" /></>
  ),
  legend: (
    <><rect width="120" height="120" fill="#142b4d" />{Array.from({ length: 12 }, (_, i) => <path key={i} d="M60 58 54-10h12z" fill="#1f4478" transform={`rotate(${i * 30} 60 58)`} />)}<path d="m60 24 8.5 17.5 19 2.7-13.8 13.4 3.3 19L60 67.5 43 76.6l3.3-19-13.8-13.4 19-2.7z" fill="#ffd34d" /><path d="m60 24 0 43.5L43 76.6l3.3-19-13.8-13.4 19-2.7z" fill="#ffe48d" /><g fill="#8fcf9f">{[0, 1, 2, 3, 4].map((i) => <g key={i}><ellipse cx={26 + i * 5} cy={62 + i * 8} rx="4" ry="8" transform={`rotate(${-35 - i * 8} ${26 + i * 5} ${62 + i * 8})`} /><ellipse cx={94 - i * 5} cy={62 + i * 8} rx="4" ry="8" transform={`rotate(${35 + i * 8} ${94 - i * 5} ${62 + i * 8})`} /></g>)}</g></>
  ),
  circle: (
    <><rect width="120" height="120" fill="#f4f0ff" /><circle cx="60" cy="60" r="58" fill="#e5defb" /><g fill="none" strokeWidth="15">{['#d9573f', '#2b8a60', '#c07a12', '#2878e8', '#6b57c8'].map((c, i) => <circle key={c} cx="60" cy="60" r="32" stroke={c} pathLength="100" strokeDasharray="17 83" transform={`rotate(${i * 72 - 86} 60 60)`} strokeLinecap="butt" />)}</g><circle cx="60" cy="60" r="16" fill="#142b4d" /><path d="M56 53a8 8 0 1 0 11 7" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" /><circle cx="65" cy="54" r="3" fill="#66b9f5" /></>
  ),
  market: (
    <><rect width="120" height="120" fill="#bfe3c0" />{[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${12 + i * 16} 8h16v22a8 8 0 0 1-16 0z`} fill={i % 2 ? '#fff' : '#c8443a'} />)}<circle cx="42" cy="62" r="12" fill="#d64545" /><path d="M42 52q2-6 7-6" stroke="#4d7a3a" strokeWidth="3" fill="none" /><circle cx="64" cy="58" r="12" fill="#f2b233" /><circle cx="82" cy="64" r="11" fill="#7ab648" /><path d="M54 46c-2-10 8-14 12-10M60 46c2-10 14-8 14-2" stroke="#2b8a60" strokeWidth="5" fill="none" strokeLinecap="round" /><path d="M24 66h72l-7 28H31z" fill="#b8742f" /><path d="M26 75h68M29 85h62" stroke="#94591f" strokeWidth="3" /></>
  ),
  owl: (
    <><rect width="120" height="120" fill="#141c3f" /><circle cx="82" cy="34" r="16" fill="#ffe9a8" /><circle cx="90" cy="29" r="14" fill="#141c3f" />{[[28, 30], [44, 20], [98, 62], [22, 56], [62, 22]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.8" fill="#fff" />)}<path d="M36 50 40 36l12 8h16l12-8 4 14v28c0 14-10 22-24 22S36 92 36 78z" fill="#8a5a3c" /><path d="M46 74c0-10 28-10 28 0v10c0 8-6 13-14 13s-14-5-14-13z" fill="#d9b48a" /><circle cx="49" cy="58" r="11" fill="#fff" /><circle cx="71" cy="58" r="11" fill="#fff" /><circle cx="50" cy="59" r="5.5" fill="#141c3f" /><circle cx="70" cy="59" r="5.5" fill="#141c3f" /><path d="m56 65 4 7 4-7z" fill="#f2b233" /><path d="M10 100h100v7H10z" fill="#5a3a26" /></>
  ),
  books: (
    <><rect width="120" height="120" fill="#21566b" /><path d="M0 84h120v36H0z" fill="#173f50" /><rect x="26" y="70" width="60" height="13" rx="2" fill="#d9573f" /><rect x="32" y="57" width="54" height="13" rx="2" fill="#f2b84b" /><rect x="24" y="44" width="56" height="13" rx="2" fill="#f4ead6" /><path d="M34 70v13M40 57v13M72 44v13" stroke="#173f50" strokeWidth="3" opacity=".5" /><path d="M36 36h34" stroke="#fff" strokeWidth="0" /><g fill="none" stroke="#fff" strokeWidth="3"><circle cx="42" cy="36" r="7" /><circle cx="60" cy="36" r="7" /><path d="M49 35h4" /></g><path d="M94 84V46l5-10 5 10v38z" fill="#f2b233" /><path d="M94 46h10l-5-10z" fill="#f4ead6" /></>
  ),
}

const rims: Record<Rarity, { outer: string; inner: string }> = {
  common: { outer: '#ffffff', inner: '#ffffff' },
  uncommon: { outer: '#ffffff', inner: '#f3b73e' },
  rare: { outer: '#66b9f5', inner: '#eaf6ff' },
  epic: { outer: '#7a5be0', inner: '#e9e1ff' },
  legendary: { outer: '#e2a21b', inner: '#fff1bf' },
}

export function BadgeArt({ badge, size = 96, state = 'earned' }: { badge: Pick<BadgeDefinition, 'shape' | 'scene' | 'rarity' | 'hidden'>; size?: number; state?: 'earned' | 'locked' }) {
  const id = useId()
  const d = shapes[badge.shape]
  const rim = rims[badge.rarity]
  const secret = badge.hidden && state === 'locked'
  const rays = badge.rarity === 'legendary' || badge.rarity === 'epic'
  return (
    <svg width={size} height={size} viewBox="-10 -10 140 140" aria-hidden="true" className={`block shrink-0 overflow-visible ${state === 'locked' && !secret ? 'badge-locked' : ''}`}>
      <clipPath id={id}><path d={d} /></clipPath>
      {rays && !secret && Array.from({ length: 16 }, (_, i) => <path key={i} d="m60-9 4 16h-8z" fill={rim.outer} opacity=".75" transform={`rotate(${i * 22.5} 60 60)`} />)}
      <path d={d} fill="none" stroke="#142b4d" strokeOpacity=".22" strokeWidth="15" strokeLinejoin="round" transform="translate(0 2.5)" />
      <path d={d} fill={secret ? '#1f3b65' : rim.outer} stroke={secret ? '#c4d3e8' : rim.outer} strokeWidth="13" strokeLinejoin="round" />
      {secret ? (
        <text x="60" y="78" textAnchor="middle" fontSize="52" fontWeight="800" fill="#66b9f5">?</text>
      ) : (
        <>
          <path d={d} fill="none" stroke={rim.inner} strokeWidth="6" strokeLinejoin="round" />
          {scenes[badge.scene] ? <g clipPath={`url(#${id})`}>{scenes[badge.scene]}</g> : <g clipPath={`url(#${id})`} dangerouslySetInnerHTML={{ __html: drawn[badge.scene] ?? '' }} />}
          {badge.rarity === 'uncommon' && <path d={d} fill="none" stroke="#fff" strokeWidth="1.8" strokeDasharray="5 4" strokeLinejoin="round" />}
          <path d={d} fill="none" stroke="#142b4d" strokeOpacity=".35" strokeWidth="1.5" strokeLinejoin="round" />
        </>
      )}
    </svg>
  )
}
