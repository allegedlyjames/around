import { useId } from 'react'
import type { ReactNode } from 'react'
import type { HairStyle, Look } from '../data/types'

/* Portraits are drawn from parts, so sample friends never borrow a real person's face. */
const behind: Partial<Record<HairStyle, string>> = {
  waves: 'M28 48C23 22 38 15 51 15s28 10 24 34c-2 13 6 20 1 30-7 6-15 1-15-11H40c0 11-8 17-16 11-6-9 4-18 4-31z',
  bob: 'M29 60C24 30 34 17 50 17s26 13 21 43c-3 8-9 7-11 2H40c-2 5-8 6-11-2z',
  scarf: 'M26 52C23 24 36 13 50 13s27 11 24 39c0 14 6 20 10 30-20 10-48 10-68 0 4-10 10-16 10-30z',
}
const front: Record<HairStyle, ReactNode> = {
  waves: <path d="M32 47c0-15 8-22 21-23 6 7 13 9 15 23 5-18-3-29-18-29S27 29 32 47z" />,
  curls: <>{[[34, 36, 6], [40, 28, 7], [50, 24, 8], [60, 28, 7], [66, 36, 6], [32.5, 43, 4], [67.5, 43, 4]].map(([x, y, r]) => <circle key={`${x}`} cx={x} cy={y} r={r} />)}</>,
  bun: <><circle cx="50" cy="15" r="8.5" /><path d="M32.5 47C30 27 41 21 50 21s20 6 17.5 26C65 37 58 32 50 27.5 42 32 35 37 32.5 47z" /></>,
  bob: <path d="M32 46c0-17 9-24 18-24s18 7 18 24c-9-9-25-10-36 0z" />,
  crop: <path d="M32.5 44C29 23 42 17 53 18c13 1 18 11 14.5 26-1-6-4-10-8-12-8 4-17 2-22 1-3 3-4 7-5 11z" />,
  beanie: null,
  scarf: null,
}

export function Portrait({ look }: { look: Look }) {
  const id = useId()
  const { hair, skin, hairColour, shirt, backdrop } = look
  return (
    <svg viewBox="0 0 100 100" className="block size-full" aria-hidden="true">
      <clipPath id={id}><circle cx="50" cy="50" r="50" /></clipPath>
      <g clipPath={`url(#${id})`}>
        <rect width="100" height="100" fill={backdrop} />
        <circle cx="78" cy="22" r="26" fill="#fff" opacity=".16" />
        <path d="M12 104c2-23 18-31 38-31s36 8 38 31z" fill={shirt} />
        {behind[hair] && <path d={behind[hair]} fill={hairColour} />}
        {hair !== 'scarf' && <><path d="M42 60h16v13c-3 6-13 6-16 0z" fill={skin} /><path d="M42 64c4 5 12 5 16 0v4c-4 4-12 4-16 0z" opacity=".16" /></>}
        {hair !== 'scarf' && <><circle cx="33" cy="48" r="4" fill={skin} /><circle cx="67" cy="48" r="4" fill={skin} /></>}
        <ellipse cx="50" cy="46" rx={hair === 'scarf' ? 15.5 : 17} ry={hair === 'scarf' ? 18 : 20} fill={skin} />
        {look.beard && <path d="M33.5 49c0 14 7 21 16.5 21s16.5-7 16.5-21c-3 6-8 6.5-16.5 6.5S36.5 55 33.5 49z" fill={hairColour} />}
        <g fill={hairColour}>{front[hair]}</g>
        {hair === 'beanie' && <><path d="M31 37c0-16 9-23 19-23s19 7 19 23z" fill={hairColour} /><rect x="28.5" y="32" width="43" height="9" rx="4.5" fill={hairColour} /><path d="M31 41h38" stroke="#000" strokeOpacity=".18" strokeWidth="2" /></>}
        <circle cx="40" cy="53" r="3.5" fill="#e8604c" opacity=".22" /><circle cx="60" cy="53" r="3.5" fill="#e8604c" opacity=".22" />
        <g fill="#1d2433"><circle cx="43" cy="47" r="1.9" /><circle cx="57" cy="47" r="1.9" /></g>
        <g fill="none" stroke="#1d2433" strokeWidth="1.7" strokeLinecap="round">
          <path d="M39.5 42.5q3.5-2 6.5 0M54 42.5q3-2 6.5 0" opacity=".65" />
          <path d="M45 56.5q5 4.5 10 0" stroke={look.beard ? '#fff' : '#1d2433'} />
          {look.glasses && <><circle cx="42.5" cy="47" r="6" /><circle cx="57.5" cy="47" r="6" /><path d="M48.5 46.5h3" /></>}
        </g>
      </g>
    </svg>
  )
}
