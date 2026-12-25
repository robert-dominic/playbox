export function Badge({ glyph, color, locked = false, size = 64 }: { glyph: string; color: string; locked?: boolean; size?: number }) {
  return (
    <svg className={locked ? 'badge is-locked' : 'badge'} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <path d="M32 2l26 15v30L32 62 6 47V17z" fill={locked ? 'var(--sunken)' : `color-mix(in oklab, ${color} 70%, #15171f)`} />
      <path d="M32 2l26 15v25L32 57 6 42V17z" fill={locked ? 'var(--line)' : color} />
      <text x="32" y="30" dy=".36em" textAnchor="middle" fontSize={glyph.length > 2 ? 16 : 20} fontWeight="800" fill={locked ? 'var(--muted)' : '#15171f'}>{glyph}</text>
    </svg>
  )
}
