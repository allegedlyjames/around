/* The around mark: an open ring with a person arriving to complete it. */
const GAP_RING = 'M24.8 10.6A14.5 14.5 0 1 0 37.4 23.2'

export function Mark({ size = 32, title }: { size?: number; title?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <path d={GAP_RING} stroke="currentColor" strokeWidth="7" strokeLinecap="round" />
      <circle cx="33.6" cy="14.4" r="5.2" fill="var(--role-highlight)" />
    </svg>
  )
}

/* Drawn from circles and stems, so the "o" can carry the mark. */
export function Wordmark({ height = 28, accent = 'var(--role-highlight)' }: { height?: number; accent?: string }) {
  return (
    <svg height={height} width={(height * 281) / 68} viewBox="0 -4 281 68" fill="none" role="img" aria-label="around">
      <g stroke="currentColor" strokeWidth="10.5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="23" cy="40" r="17" />
        <path d="M40 23V57" />
        <path d="M60 57V23M60 38C60 28 66 23 74 23" />
        <path d="M104.8 23.1A17 17 0 1 0 119.9 38.2" />
        <path d="M138 23V42a15 15 0 0 0 30 0V23M168 42V57" />
        <path d="M188 57V23M188 38a15 15 0 0 1 30 0V57" />
        <circle cx="255" cy="40" r="17" />
        <path d="M272 3V57" />
      </g>
      <circle cx="115.6" cy="27.4" r="6.8" fill={accent} />
    </svg>
  )
}

export function Tagline({ className = '' }: { className?: string }) {
  return (
    <p className={className}>
      Your People. Your Friends, All <span className="glow">AROUND</span>.
    </p>
  )
}
