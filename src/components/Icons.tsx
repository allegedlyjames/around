import type { ReactNode } from 'react'

/* One icon family: 24px grid, 2px round strokes, open shapes. */
const paths = {
  map: <><path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20z" /><path d="M9 4v13.5M15 6.5V20" /></>,
  explore: <><circle cx="12" cy="12" r="9" /><path d="m15.5 8.5-2 5-5 2 2-5z" /></>,
  friends: <><circle cx="9" cy="8.5" r="3.5" /><path d="M2.5 20c.4-4 3-6 6.5-6s6.1 2 6.5 6M16 5.3a3.5 3.5 0 0 1 0 6.4M18 14.6c2 .8 3.2 2.6 3.5 5.4" /></>,
  badges: <><circle cx="12" cy="9.5" r="6" /><path d="m8.5 14.5-1.5 7 5-2.5 5 2.5-1.5-7" /></>,
  profile: <><circle cx="12" cy="8" r="4" /><path d="M4 21c.6-4.6 3.6-7 8-7s7.4 2.4 8 7" /></>,
  activity: <><path d="M4 5h16v11H11l-5 4v-4H4z" /><path d="M8 9h8M8 12h5" /></>,
  search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></>,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  recentre: <><circle cx="12" cy="12" r="6" /><path d="M12 2v4M12 18v4M2 12h4M18 12h4" /></>,
  chevron: <path d="m9 5 7 7-7 7" />,
  up: <path d="m5 15 7-7 7 7" />,
  down: <path d="m5 9 7 7 7-7" />,
  back: <path d="M20 12H4m7-7-7 7 7 7" />,
  heart: <path d="M12 20.5C5 15.5 3 12 3 8.7A4.7 4.7 0 0 1 12 7a4.7 4.7 0 0 1 9 1.7c0 3.3-2 6.8-9 11.8z" />,
  share: <><path d="M12 15V3.5m-4 4 4-4 4 4" /><path d="M5 12v8h14v-8" /></>,
  star: <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9z" />,
  camera: <><path d="M3 8h4l2-3h6l2 3h4v11H3z" /><circle cx="12" cy="13" r="3.5" /></>,
  bulb: <><path d="M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3z" /><path d="M9.5 20h5" /></>,
  stay: <><path d="M3 19V6M3 15h18v4M21 15v-2a4 4 0 0 0-4-4h-6v6" /><circle cx="7" cy="11" r="2" /></>,
  phone: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2z" />,
  link: <path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1" />,
  lock: <><rect x="5" y="10.5" width="14" height="10" rx="2" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" /></>,
  save: <path d="M6 3.5h12V21l-6-4.5L6 21z" />,
  check: <path d="m4.5 12.5 5 5 10-11" />,
  alert: <><circle cx="12" cy="12" r="9" /><path d="M12 7v6M12 16.5v.1" /></>,
  pin: <><circle cx="12" cy="12" r="8" strokeDasharray="38 13" /><circle cx="12" cy="12" r="1.5" /></>,
  bell: <><path d="M5 17h14c-1.5-2-2-3.5-2-7a5 5 0 0 0-10 0c0 3.5-.5 5-2 7z" /><path d="M10 20.500h4M12 5V3" /></>,
  flag: <path d="M5 21V4c5-3 8 3 14 0v10c-6 3-9-3-14 0" />,
  calendar: <><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M8.5 3v4M15.5 3v4" /></>,
  pencil: <path d="m4 20 1-5L16 4l4 4L9 19zM13.5 6.5l4 4" />,
  food: <><path d="M4 9h13v5a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6z" /><path d="M17 10.5h1.5a2.5 2.5 0 0 1 0 5H17M8 3v2.5M12.5 3v2.5" /></>,
  outdoors: <><path d="M12 3 6.5 10H9l-4 6h14l-4-6h2.5z" /><path d="M12 16v5" /></>,
  shopping: <><path d="M5 8h14l1 12.5H4z" /><path d="M8.5 11V7a3.5 3.5 0 0 1 7 0v4" /></>,
  recreation: <><circle cx="12" cy="12" r="9" /><path d="M3.5 9.5c5 .5 9 4.5 9.5 11M11 3.1c.5 5 4 9 9.5 9.9" /></>,
  culture: <><path d="M3.5 9 12 4l8.5 5zM3.5 20h17M6.5 12v5M12 12v5M17.5 12v5" /></>,
} satisfies Record<string, ReactNode>

export type IconName = keyof typeof paths

export function Icon({ name, size = 24, filled = false }: { name: IconName; size?: number; filled?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
      {paths[name]}
    </svg>
  )
}
