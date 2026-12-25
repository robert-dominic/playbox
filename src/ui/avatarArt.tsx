import type { ReactNode } from 'react'

const INK = '#15171f'
const eyes = <path d="M23 30v4M41 30v4" stroke={INK} strokeWidth="5" strokeLinecap="round" />
const smile = <path d="M26 43q6 5 12 0" stroke={INK} strokeWidth="3.5" strokeLinecap="round" fill="none" />

export const AVATARS: readonly { name: string; background: string; art: ReactNode }[] = [
  { name: 'Cube', background: '#4aa8ff', art: <><rect x="12" y="16" width="40" height="40" rx="9" fill="#ffd23f" />{eyes}{smile}</> },
  { name: 'Ghost', background: '#6a57f5', art: <><path d="M12 56V32a20 20 0 0 1 40 0v24l-7-6-6.5 6-6.5-6-6.5 6-6.5-6z" fill="#fffaf0" />{eyes}</> },
  { name: 'Cat', background: '#ff9d2e', art: <><path d="M12 14l12 8h16l12-8v28a20 16 0 0 1-40 0z" fill={INK} /><path d="M23 32v4M41 32v4" stroke="#a6d63a" strokeWidth="5" strokeLinecap="round" /><path d="M29 43h6l-3 3z" fill="#ff6fae" /></> },
  { name: 'Robot', background: '#ff6a4d', art: <><path d="M32 16V7" stroke={INK} strokeWidth="4" strokeLinecap="round" /><rect x="11" y="16" width="42" height="36" rx="8" fill="#c9d4e4" /><rect x="17" y="24" width="30" height="14" rx="7" fill={INK} /><circle cx="25" cy="31" r="3" fill="#6fd3ff" /><circle cx="39" cy="31" r="3" fill="#6fd3ff" /><path d="M25 45h14" stroke={INK} strokeWidth="3.5" strokeLinecap="round" /></> },
  { name: 'Frog', background: '#ff6fae', art: <><circle cx="20" cy="20" r="10" fill="#35c46f" /><circle cx="44" cy="20" r="10" fill="#35c46f" /><rect x="8" y="22" width="48" height="32" rx="16" fill="#35c46f" /><circle cx="20" cy="20" r="4" fill={INK} /><circle cx="44" cy="20" r="4" fill={INK} /><path d="M20 40q12 8 24 0" stroke={INK} strokeWidth="3.5" strokeLinecap="round" fill="none" /></> },
  { name: 'Die', background: '#19b8a6', art: <><rect x="12" y="12" width="40" height="40" rx="10" fill="#fffaf0" transform="rotate(8 32 32)" />{[[23, 22], [41, 25], [32, 32], [22, 39], [40, 42]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="4" fill={INK} />)}</> },
  { name: 'Alien', background: '#15171f', art: <><path d="M32 8c16 0 22 10 22 20S42 56 32 56 10 38 10 28 16 8 32 8z" fill="#a6d63a" /><ellipse cx="22" cy="30" rx="6" ry="8" fill={INK} transform="rotate(-24 22 30)" /><ellipse cx="42" cy="30" rx="6" ry="8" fill={INK} transform="rotate(24 42 30)" /></> },
  { name: 'Sun', background: '#7ea2ff', art: <><path d="M32 4l6 8 9-4 2 10 10 2-4 9 8 6-8 6 4 9-10 2-2 10-9-4-6 8-6-8-9 4-2-10-10-2 4-9-8-6 8-6-4-9 10-2 2-10 9 4z" fill="#ff9d2e" transform="translate(2 -1) scale(.94)" /><circle cx="32" cy="33" r="17" fill="#ffd23f" />{eyes}{smile}</> },
]
