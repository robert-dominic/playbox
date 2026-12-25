import type { ReactNode } from 'react'
import { colorOf, kindOf, type Kind, type Piece } from './logic'

const base = <path d="M12 38h21v-3.5l-3-2.5H15l-3 2.5z" />

const SHAPES: Record<Kind, ReactNode> = {
  p: <><path d="M17.5 32c0-5 2.5-7 2.8-11h4.4c.3 4 2.8 6 2.8 11z" /><circle cx="22.5" cy="15.5" r="5.5" />{base}</>,
  r: <><path d="M15.5 32l1.5-15h11l1.5 15z" /><path d="M13 8h4.5v3H20V8h5v3h2.5V8H32v7l-3 2.5H16L13 15z" />{base}</>,
  n: <><path d="M14 32c0-7 7-8.5 6.5-14l-5 3.5-3.5-3c1-5 4-9 8.5-10.5l2-3.5 2.5 3.5c7 3 7.5 13 5.5 24z" /><circle className="piece__eye" cx="19.5" cy="13.5" r="1.2" />{base}</>,
  b: <><path d="M16.5 32c.5-3 1.5-4 2-6h8c.5 2 1.5 3 2 6z" /><path d="M22.5 8c5 4 7 8 7 11.5 0 3-2 5-3.5 6.5h-7c-1.5-1.5-3.5-3.5-3.5-6.5 0-3.5 2-7.5 7-11.5z" /><circle cx="22.5" cy="7" r="2.2" /><path className="piece__line" d="M22.5 15v7M19.3 18.3h6.4" />{base}</>,
  q: <><path d="M14.5 32L10 14l6.5 7 1.5-11 4.5 9.5L27 10l1.5 11 6.5-7-4.5 18z" /><circle cx="10" cy="12.5" r="2" /><circle cx="18" cy="8.5" r="2" /><circle cx="27" cy="8.5" r="2" /><circle cx="35" cy="12.5" r="2" />{base}</>,
  k: <><path d="M14.5 32C9 25 9.5 16.5 15.5 15.5c3.5-.5 6 2 7 5 1-3 3.5-5.5 7-5C35.5 16.5 36 25 30.5 32z" /><path d="M20.8 17V11.5h-3V8.3h3V5.3h3.4v3h3v3.2h-3V17z" />{base}</>,
}

export const PieceIcon = ({ piece }: { piece: Piece }) => (
  <svg viewBox="0 0 45 45" className={`piece piece--${colorOf(piece)}`} aria-hidden="true">{SHAPES[kindOf(piece)]}</svg>
)
