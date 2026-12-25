import type { ReactNode } from 'react'
import { getGame } from './games'
import type { GameId } from './types'

const INK = '#15171f'
const PAPER = '#fffaf0'
const RED = '#ff5f57'
const YELLOW = '#ffd23f'
const GREEN = '#35c46f'
const BLUE = '#2f6bff'

const range = (n: number) => Array.from({ length: n }, (_, i) => i)

const Tile = ({ x, y, s, fill, text, color = INK, r = 8 }: { x: number; y: number; s: number; fill: string; text?: string; color?: string; r?: number }) => (
  <g>
    <rect x={x} y={y} width={s} height={s} rx={r} fill={fill} />
    {text && (
      <text x={x + s / 2} y={y + s / 2} dy=".36em" textAnchor="middle" fontSize={s * 0.5} fontWeight="800" fill={color}>
        {text}
      </text>
    )}
  </g>
)

const Cross = ({ x, y, s, color, w = 13 }: { x: number; y: number; s: number; color: string; w?: number }) => (
  <path d={`M${x - s} ${y - s}L${x + s} ${y + s}M${x + s} ${y - s}L${x - s} ${y + s}`} stroke={color} strokeWidth={w} strokeLinecap="round" />
)

const PIPS: Record<number, number[][]> = {
  5: [[0, 0], [-1, -1], [1, 1], [-1, 1], [1, -1]],
  6: [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1]],
}

const Die = ({ x, y, s, n, rotate, fill }: { x: number; y: number; s: number; n: 5 | 6; rotate: number; fill: string }) => (
  <g transform={`translate(${x} ${y}) rotate(${rotate})`}>
    <rect x={-s / 2} y={-s / 2} width={s} height={s} rx={s * 0.22} fill={fill} />
    {PIPS[n].map(([px, py]) => (
      <circle key={`${px}${py}`} cx={px * s * 0.26} cy={py * s * 0.26} r={s * 0.09} fill={INK} />
    ))}
  </g>
)

const Discs = ({ a, b }: { a: string; b: string }) => (
  <g>
    <rect x="22" y="42" width="156" height="158" rx="18" fill={INK} opacity=".28" />
    {range(4).map((row) =>
      range(4).map((col) => {
        const fill = row + col === 3 ? a : (row === 3 && col > 0) || (row === 2 && col === 2) ? b : 'rgba(255,255,255,.22)'
        return <circle key={`${row}${col}`} cx={43 + col * 38} cy={64 + row * 38} r="15" fill={fill} />
      }),
    )}
  </g>
)

const Noughts = ({ x, o }: { x: string; o: string }) => (
  <g>
    <path d="M76 26v148M124 26v148M26 76h148M26 124h148" stroke={INK} strokeWidth="7" strokeLinecap="round" opacity=".32" />
    <Cross x={50} y={50} s={13} color={x} />
    <Cross x={100} y={100} s={13} color={x} />
    <Cross x={150} y={150} s={13} color={x} />
    <circle cx="150" cy="50" r="15" fill="none" stroke={o} strokeWidth="12" />
    <circle cx="50" cy="150" r="15" fill="none" stroke={o} strokeWidth="12" />
  </g>
)

const Scissors = ({ color }: { color: string }) => (
  <g fill="none" stroke={color} strokeWidth="11" strokeLinecap="round">
    <path d="M-14 24L16 -34M14 24L-16 -34" />
    <circle cx="-20" cy="36" r="12" />
    <circle cx="20" cy="36" r="12" />
  </g>
)

const ART: Record<GameId, ReactNode> = {
  assembly: (
    <g>
      <rect x="28" y="30" width="144" height="100" rx="14" fill={INK} />
      <path d="M50 58l16 14-16 14" fill="none" stroke={YELLOW} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M78 90h34" stroke={PAPER} strokeWidth="9" strokeLinecap="round" />
      <circle cx="146" cy="52" r="6" fill={RED} />
      {['E', 'N', '', ''].map((letter, i) => (
        <Tile key={i} x={22 + i * 40} y={146} s={36} fill={letter ? PAPER : 'rgba(255,255,255,.28)'} text={letter} />
      ))}
    </g>
  ),
  wordbox: (
    <g>
      {[['P', 'L', 'A'], ['Y', 'B', 'O'], ['X', '', '']].map((row, r) =>
        row.map((letter, c) => (
          <Tile key={`${r}${c}`} x={25 + c * 52} y={25 + r * 52} s={46} text={letter} color={(r + c) % 3 === 1 ? INK : PAPER}
            fill={!letter ? 'rgba(255,255,255,.3)' : (r + c) % 3 === 1 ? YELLOW : INK} />
        )),
      )}
    </g>
  ),
  tenzies: (
    <g>
      <Die x={72} y={118} s={92} n={5} rotate={-14} fill={PAPER} />
      <Die x={140} y={72} s={68} n={5} rotate={18} fill={YELLOW} />
      <Die x={152} y={156} s={46} n={5} rotate={-6} fill={PAPER} />
    </g>
  ),
  tictactoe: <Noughts x={PAPER} o={INK} />,
  'tictactoe-duo': <Noughts x={INK} o={PAPER} />,
  connect4: <Discs a={YELLOW} b={RED} />,
  'connect4-duo': <Discs a={RED} b={YELLOW} />,
  rps: (
    <g>
      <circle cx="62" cy="66" r="36" fill={INK} />
      <path d="M44 58a22 22 0 0 1 20-14" stroke={PAPER} strokeWidth="6" strokeLinecap="round" opacity=".5" fill="none" />
      <g transform="translate(140 66) rotate(10)">
        <path d="M-28 -36h40l16 16v56h-56z" fill={PAPER} />
        <path d="M-14 -10h28M-14 6h28M-14 22h18" stroke={INK} strokeWidth="5" strokeLinecap="round" opacity=".4" />
      </g>
      <g transform="translate(100 142)"><Scissors color={RED} /></g>
    </g>
  ),
  'rps-duo': (
    <g>
      <path d="M0 200L200 0v200z" fill={INK} />
      <circle cx="64" cy="66" r="36" fill={PAPER} />
      <text x="64" y="66" dy=".36em" textAnchor="middle" fontSize="44" fontWeight="800" fill={INK}>?</text>
      <g transform="translate(138 138)"><Scissors color={YELLOW} /></g>
    </g>
  ),
  memory: (
    <g>
      {range(9).map((i) => {
        const up = i === 1 || i === 6
        const x = 25 + (i % 3) * 52
        const y = 25 + Math.floor(i / 3) * 52
        return (
          <g key={i}>
            <rect x={x} y={y} width="46" height="46" rx="10" fill={up ? PAPER : INK} />
            {up ? <path d={`M${x + 23} ${y + 9}l14 14-14 14-14-14z`} fill={BLUE} /> : <circle cx={x + 23} cy={y + 23} r="7" fill="rgba(255,255,255,.25)" />}
          </g>
        )
      })}
    </g>
  ),
  snake: (
    <g>
      <path d="M36 164h78a22 22 0 0 0 0-44H76a22 22 0 0 1 0-44h52" fill="none" stroke={INK} strokeWidth="26" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="130" cy="70" r="4.5" fill={PAPER} />
      <circle cx="130" cy="82" r="4.5" fill={PAPER} />
      <circle cx="168" cy="74" r="13" fill={RED} />
      <path d="M168 61q2-10 10-12" stroke={INK} strokeWidth="5" fill="none" strokeLinecap="round" />
    </g>
  ),
  '2048': (
    <g>
      <Tile x={22} y={22} s={74} fill={PAPER} text="2" r={14} />
      <Tile x={104} y={22} s={74} fill={YELLOW} text="0" r={14} />
      <Tile x={22} y={104} s={74} fill={RED} text="4" color={PAPER} r={14} />
      <Tile x={104} y={104} s={74} fill={INK} text="8" color={PAPER} r={14} />
    </g>
  ),
  minesweeper: (
    <g>
      <path d="M100 32v136M32 100h136M52 52l96 96M148 52l-96 96" stroke={INK} strokeWidth="13" strokeLinecap="round" />
      <circle cx="100" cy="100" r="46" fill={INK} />
      <circle cx="84" cy="84" r="11" fill={PAPER} />
      <path d="M142 176v-50l34 14-34 14" fill={RED} stroke={PAPER} strokeWidth="6" strokeLinejoin="round" />
    </g>
  ),
  sudoku: (
    <g>
      <rect x="24" y="24" width="152" height="152" rx="16" fill={PAPER} />
      <path d="M75 24v152M125 24v152M24 75h152M24 125h152" stroke={INK} strokeWidth="6" />
      {[['5', 49, 50], ['3', 150, 50], ['7', 100, 100], ['1', 49, 150], ['9', 150, 150]].map(([n, x, y]) => (
        <text key={n} x={x} y={y} dy=".36em" textAnchor="middle" fontSize="32" fontWeight="800" fill={n === '7' ? RED : INK}>{n}</text>
      ))}
    </g>
  ),
  hangman: (
    <g fill="none" stroke={INK} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round">
      <path d="M34 172h72M58 172V32h78v22" />
      <circle cx="136" cy="74" r="19" fill={PAPER} />
      <path d="M136 94v42M136 106l-18 16M136 106l18 16M136 136l-15 24" />
      <path d="M136 136l15 24" stroke={RED} />
    </g>
  ),
  reaction: (
    <g>
      <circle cx="100" cy="100" r="74" fill={INK} />
      <path d="M112 34L62 110h34l-10 56 54-80h-36z" fill={YELLOW} />
    </g>
  ),
  aim: (
    <g>
      <circle cx="92" cy="108" r="74" fill={PAPER} />
      <circle cx="92" cy="108" r="52" fill={INK} />
      <circle cx="92" cy="108" r="30" fill={PAPER} />
      <circle cx="92" cy="108" r="12" fill={RED} />
      <path d="M92 108L152 48" stroke={YELLOW} strokeWidth="9" strokeLinecap="round" />
      <path d="M150 50V24l26 26z" fill={YELLOW} stroke={YELLOW} strokeWidth="8" strokeLinejoin="round" />
    </g>
  ),
  simon: (
    <g fill="none" strokeWidth="44">
      <path d="M100 100m-54 -8A54 54 0 0 1 92 46" stroke={GREEN} />
      <path d="M108 46A54 54 0 0 1 154 92" stroke={PAPER} />
      <path d="M154 108A54 54 0 0 1 108 154" stroke={BLUE} />
      <path d="M92 154A54 54 0 0 1 46 108" stroke={YELLOW} />
      <circle cx="100" cy="100" r="20" fill={INK} />
    </g>
  ),
  breakout: (
    <g>
      {range(3).map((row) =>
        range(4).map((col) => (
          <rect key={`${row}${col}`} x={18 + col * 42} y={26 + row * 24} width="37" height="18" rx="5"
            fill={row === 2 && col === 2 ? 'none' : [RED, YELLOW, PAPER][row]} />
        )),
      )}
      <path d="M96 150L124 104" stroke={PAPER} strokeWidth="6" strokeDasharray="2 12" strokeLinecap="round" />
      <circle cx="126" cy="98" r="11" fill={INK} />
      <rect x="58" y="158" width="76" height="16" rx="8" fill={INK} />
    </g>
  ),
  flappy: (
    <g>
      <rect x="128" y="0" width="46" height="62" rx="6" fill={INK} />
      <rect x="128" y="142" width="46" height="60" rx="6" fill={INK} />
      <g transform="rotate(-12 74 100)">
        <rect x="44" y="72" width="58" height="56" rx="12" fill={YELLOW} />
        <path d="M44 88h58" stroke={INK} strokeWidth="5" opacity=".25" />
        <circle cx="86" cy="104" r="6" fill={INK} />
        <path d="M48 104q-34-26-34 6 16 14 34 6z" fill={PAPER} />
      </g>
    </g>
  ),
  quiz: (
    <g>
      <path d="M30 40a14 14 0 0 1 14-14h112a14 14 0 0 1 14 14v82a14 14 0 0 1-14 14H92l-34 34v-34H44a14 14 0 0 1-14-14z" fill={INK} />
      <text x="100" y="82" dy=".36em" textAnchor="middle" fontSize="86" fontWeight="800" fill={YELLOW}>?</text>
    </g>
  ),
  dots: (
    <g>
      <rect x="42" y="42" width="58" height="58" fill={INK} />
      <rect x="100" y="100" width="58" height="58" fill={PAPER} />
      <path d="M42 42h58v58H42zM100 100h58v58h-58zM42 100v58" fill="none" stroke={INK} strokeWidth="8" strokeLinecap="round" />
      {range(9).map((i) => <circle key={i} cx={42 + (i % 3) * 58} cy={42 + Math.floor(i / 3) * 58} r="11" fill={INK} stroke="#4ed6b0" strokeWidth="4" />)}
    </g>
  ),
  battleship: (
    <g>
      <path d="M22 118h156l-24 40H46z" fill={INK} />
      <path d="M58 118V92h70v26M80 92V68h28v24" fill={PAPER} />
      <path d="M128 100h34M94 68V44" stroke={PAPER} strokeWidth="8" strokeLinecap="round" />
      <path d="M0 166q25-16 50 0t50 0 50 0 50 0v40H0z" fill="#7fd0ff" />
      <circle cx="158" cy="50" r="13" fill={RED} />
    </g>
  ),
  chess: (
    <g>
      {range(16).map((i) => ((i + Math.floor(i / 4)) % 2 ? <rect key={i} x={(i % 4) * 50} y={Math.floor(i / 4) * 50} width="50" height="50" fill={INK} opacity=".16" /> : null))}
      <path d="M62 168h84v-14l-10-8c6-40 2-78-30-90l-6-20-14 20c-22 12-34 34-38 52l12 14 24-10c-2 18-14 24-16 42l-6 8z" fill={INK} />
      <circle cx="94" cy="80" r="6" fill={PAPER} />
    </g>
  ),
  meme: (
    <g>
      <rect x="26" y="26" width="148" height="148" rx="14" fill={INK} />
      <rect x="44" y="40" width="112" height="16" rx="5" fill={PAPER} />
      <rect x="60" y="144" width="80" height="16" rx="5" fill={PAPER} />
      <circle cx="100" cy="100" r="34" fill={YELLOW} />
      <path d="M80 94h16M106 94h16" stroke={INK} strokeWidth="8" strokeLinecap="round" />
      <path d="M90 114q12 6 22-4" stroke={INK} strokeWidth="6" fill="none" strokeLinecap="round" />
    </g>
  ),
  draw: (
    <g>
      <path d="M26 150c30-70 50 30 78-20s-10-70-34-52 10 70 60 60" fill="none" stroke={BLUE} strokeWidth="13" strokeLinecap="round" />
      <g transform="translate(128 134) rotate(-42)">
        <path d="M0 0l22-13h62v26H22z" fill={YELLOW} />
        <path d="M0 0l22-13v26z" fill={PAPER} />
        <path d="M0 0l9-5.4v10.8z" fill={INK} />
        <rect x="76" y="-13" width="18" height="26" rx="5" fill={RED} />
      </g>
    </g>
  ),
}

/** The illustrated box lid. Decorative: the link or heading beside it carries the name. */
export function Cover({ id, className = '' }: { id: GameId; className?: string }) {
  return (
    <span className={`cover ${className}`} style={{ background: getGame(id).accent }} aria-hidden="true">
      <svg viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice">{ART[id]}</svg>
    </span>
  )
}
