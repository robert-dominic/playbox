import type { Hand } from './logic'

const INK = '#15171f'

export function HandIcon({ hand }: { hand: Hand | null }) {
  return (
    <svg viewBox="0 0 100 100" className={hand ? 'hand' : undefined} aria-hidden="true">
      {hand === 'rock' && (
        <>
          <path d="M20 58l8-26 22-12 24 6 12 24-8 24-24 10-24-6z" fill="#7c8798" />
          <path d="M28 32l22-12 24 6-16 14z" fill="#a9b4c4" />
        </>
      )}
      {hand === 'paper' && (
        <>
          <path d="M24 14h38l16 16v56H24z" fill="#fffaf0" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
          <path d="M62 14v16h16" fill="none" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
          <path d="M34 44h32M34 56h32M34 68h20" stroke="#4aa8ff" strokeWidth="5" strokeLinecap="round" />
        </>
      )}
      {hand === 'scissors' && (
        <g fill="none" strokeLinecap="round">
          <path d="M38 62L66 14M62 62L34 14" stroke="#a9b4c4" strokeWidth="9" />
          <circle cx="32" cy="74" r="12" stroke="#ff5f57" strokeWidth="8" />
          <circle cx="68" cy="74" r="12" stroke="#ff5f57" strokeWidth="8" />
          <circle cx="50" cy="42" r="3" fill={INK} />
        </g>
      )}
      {!hand && <text x="50" y="50" dy=".36em" textAnchor="middle" fontSize="54" fontWeight="800" fill="currentColor">?</text>}
    </svg>
  )
}
