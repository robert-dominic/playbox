import clsx from 'clsx'
import { useEffect, useRef, useState } from 'react'
import { useKeys, useTimeouts } from '../../lib/hooks'
import { createRng, hashString } from '../../lib/rng'
import { play } from '../../lib/sound'
import { useGame, useOpponent } from '../../platform/context'
import { LEVELS } from '../../platform/games'
import { Button, OpponentPicker, Status, Versus } from '../../ui/controls'
import { Grid } from '../../ui/Grid'
import { HandOver } from '../../ui/HandOver'
import { allSunk, canPlace, chooseShot, FLEET, isSunk, randomFleet, SIZE, squareName, squaresFor, type Level, type Ships } from './logic'

const COLORS: [string, string] = ['#2f6bff', '#ff5f57']
const NONE: ReadonlySet<number> = new Set()

type Side = 0 | 1
type Phase = 'place' | 'pass' | 'fire' | 'missed' | 'over'

const rival = (side: Side): Side => (side ? 0 : 1)

function Placement({ name, color, onReady }: { name: string; color: string; onReady: (ships: Ships) => void }) {
  const { seed } = useGame()
  const [ships, setShips] = useState<Ships>([])
  const [vertical, setVertical] = useState(false)
  const [hover, setHover] = useState<number | null>(null)
  const [shuffles, setShuffles] = useState(0)
  const next = FLEET[ships.length]
  const taken = new Set(ships.flat())
  const preview = next && hover !== null ? squaresFor(hover, next.length, vertical) : null
  const fits = canPlace(ships, preview)

  const put = (at: number) => {
    if (taken.has(at)) {
      // Tapping a placed ship picks it and every later one back up.
      setShips(ships.slice(0, ships.findIndex((ship) => ship.includes(at))))
      return play('flip')
    }
    if (!next) return
    const squares = squaresFor(at, next.length, vertical)
    if (!canPlace(ships, squares)) return play('bad')
    setShips([...ships, squares])
    setHover(null)
    play('place')
  }

  useKeys((key) => key === 'r' && setVertical(!vertical))

  return (
    <>
      <p className="turn" style={{ '--side': color } as React.CSSProperties}>{name === 'You' ? 'Hide your fleet' : `${name}, hide your fleet`}</p>
      <Status>{next ? `Place your ${next.name} (${next.length} squares)` : 'All set. Press Ready.'}</Status>
      <Grid label="Your sea" cols={SIZE} className="sea">
        {Array.from({ length: SIZE * SIZE }, (_, at) => (
          <button key={at} type="button" data-cell aria-label={`${squareName(at)}: ${taken.has(at) ? 'ship' : 'open water'}`}
            className={clsx('sea__cell', taken.has(at) && 'is-ship', preview?.includes(at) && (fits ? 'is-preview' : 'is-blocked'))}
            onClick={() => put(at)} onFocus={() => setHover(at)} onPointerEnter={(event) => event.pointerType === 'mouse' && setHover(at)} onPointerLeave={() => setHover(null)} />
        ))}
      </Grid>
      <div className="game__row">
        <Button icon="rotate" onClick={() => setVertical(!vertical)}>{vertical ? 'Vertical' : 'Horizontal'}</Button>
        <Button onClick={() => {
          play('flip')
          setShips(randomFleet(createRng(seed + hashString(name) + shuffles)))
          setShuffles(shuffles + 1)
        }}>Shuffle</Button>
        <Button icon="undo" disabled={!ships.length} onClick={() => setShips(ships.slice(0, -1))}>Undo</Button>
      </div>
      <Button variant="accent" wide disabled={Boolean(next)} onClick={() => onReady(ships)}>Ready</Button>
    </>
  )
}

interface SeaProps {
  label: string
  ships: Ships
  shots: ReadonlySet<number>
  /** Show ships that haven't been hit. */
  reveal?: boolean
  small?: boolean
  last?: number | null
  onFire?: (at: number) => void
}

function Sea({ label, ships, shots, reveal, small, last, onFire }: SeaProps) {
  const occupied = new Set(ships.flat())
  const sunk = new Set(ships.filter((ship) => isSunk(ship, shots)).flat())
  const cells = Array.from({ length: SIZE * SIZE }, (_, at) => {
    const shot = shots.has(at)
    const hit = shot && occupied.has(at)
    return {
      at,
      state: sunk.has(at) ? 'sunk' : hit ? 'hit' : shot ? 'miss' : 'not tried',
      className: clsx('sea__cell', hit && 'is-hit', shot && !hit && 'is-miss', sunk.has(at) && 'is-sunk', reveal && occupied.has(at) && 'is-ship', at === last && 'is-last'),
    }
  })
  if (!onFire) {
    return (
      <div className={clsx('sea', small && 'sea--small')} role="img" aria-label={label} style={{ '--cols': SIZE } as React.CSSProperties}>
        {cells.map(({ at, className }) => <span key={at} className={className} />)}
      </div>
    )
  }
  return (
    <Grid label={label} cols={SIZE} className="sea">
      {cells.map(({ at, state, className }) => (
        <button key={at} type="button" data-cell className={className} aria-disabled={shots.has(at)} aria-label={`${squareName(at)}: ${state}`} onClick={() => onFire(at)} />
      ))}
    </Grid>
  )
}

export default function Battleship() {
  const { seed, finish } = useGame()
  const { computer, level } = useOpponent()
  const names: [string, string] = computer ? ['You', 'Computer'] : ['Player 1', 'Player 2']
  const [phase, setPhase] = useState<Phase>('place')
  /** Whose turn it is to place or fire. */
  const [side, setSide] = useState<Side>(0)
  const [fleets, setFleets] = useState<readonly [Ships, Ships]>([[], []])
  /** Shots each player has taken. */
  const [shots, setShots] = useState<readonly [ReadonlySet<number>, ReadonlySet<number>]>([NONE, NONE])
  const [last, setLast] = useState<number | null>(null)
  const [message, setMessage] = useState('')
  const [peeking, setPeeking] = useState(false)
  const rng = useRef(createRng(seed))
  const later = useTimeouts()
  const foe = rival(side)
  const over = phase === 'over'
  const incoming = computer && side === 1
  const sunkBy = (player: Side) => fleets[rival(player)].filter((ship) => isSunk(ship, shots[player])).length

  const ready = (ships: Ships) => {
    if (computer) {
      setFleets([ships, randomFleet(rng.current)])
      setPhase('fire')
      return
    }
    setFleets(side ? [fleets[0], ships] : [ships, []])
    setSide(foe)
    // Once both fleets are hidden the screen holds no secrets, so it never needs covering again.
    setPhase(side ? 'fire' : 'pass')
  }

  const fire = (at: number) => {
    if (phase !== 'fire' || shots[side].has(at)) return
    const mine = new Set(shots[side]).add(at)
    const square = squareName(at)
    setShots(side ? [shots[0], mine] : [mine, shots[1]])
    setLast(at)
    setPeeking(false)
    const index = fleets[foe].findIndex((ship) => ship.includes(at))
    if (index < 0) {
      play('tap')
      setMessage(incoming ? `Computer fired at ${square} and missed` : `${square}: miss`)
      setPhase('missed')
      later(() => {
        setSide(foe)
        setLast(null)
        setMessage('')
        setPhase('fire')
      }, 1100)
      return
    }
    play('boom')
    const sunk = isSunk(fleets[foe][index], mine)
    setMessage(
      incoming
        ? sunk ? `Computer sank your ${FLEET[index].name}` : `Computer hit you at ${square}`
        : sunk ? `You sank the ${FLEET[index].name}! Fire again.` : `${square}: hit! Fire again.`,
    )
    if (!allSunk(fleets[foe], mine)) return
    setPhase('over')
    setMessage('')
    const scores = [{ board: 'shots', value: mine.size, variant: computer ? level : undefined, who: computer ? undefined : names[side] }]
    const detail = `The whole fleet, sunk in ${mine.size} shots.`
    if (!computer) finish({ outcome: 'done', headline: `${names[side]} wins!`, detail, scores, delay: 1200 })
    else if (incoming) finish({ outcome: 'lose', headline: 'Computer wins', detail: `Your fleet went down in ${mine.size} shots.`, delay: 1200 })
    else finish({ outcome: 'win', headline: 'You win!', detail, scores, delay: 1200 })
  }

  const aiming = incoming && phase === 'fire'
  useEffect(() => {
    if (!aiming) return
    const id = setTimeout(() => fire(chooseShot(fleets[0], shots[1], level as Level, rng.current)), 900)
    return () => clearTimeout(id)
    // `fire` only depends on the shots so far, which are listed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aiming, shots, level])

  if (phase === 'pass') {
    return (
      <div className="game">
        <HandOver to={names[1]} color={COLORS[1]} onReady={() => setPhase('place')}>Player 1’s fleet is hidden. Now it’s your turn to place ships.</HandOver>
      </div>
    )
  }

  if (phase === 'place') {
    return (
      <div className="game">
        {side === 0 && <div className="game__options"><OpponentPicker levels={LEVELS} /></div>}
        <Placement key={side} name={names[side]} color={COLORS[side]} onReady={ready} />
      </div>
    )
  }

  const target = incoming ? 'your fleet' : computer ? 'the computer’s sea' : `${names[foe]}’s sea`
  const showOwn = computer || peeking || over

  return (
    <div className="game">
      <Versus names={names} scores={[sunkBy(0), sunkBy(1)]} active={over ? null : side} colors={COLORS} />
      <Status>{message || (over ? 'Both fleets revealed' : incoming ? 'Computer is taking aim…' : computer ? 'Pick a square to fire at' : `${names[side]}, fire at ${target}`)}</Status>
      <Sea label={`Shots at ${target}`} ships={fleets[foe]} shots={shots[side]} last={last} reveal={over || incoming} onFire={incoming ? undefined : fire} />
      <ul className="fleet" aria-label={`Ships in ${target}`}>
        {FLEET.map((ship, i) => {
          const sunk = isSunk(fleets[foe][i], shots[side])
          return (
            <li key={ship.name} className={clsx(sunk && 'is-sunk')}>
              <span aria-hidden="true">{Array.from({ length: ship.length }, (_, n) => <i key={n} />)}</span>
              {ship.name}{sunk && <span className="sr-only"> (sunk)</span>}
            </li>
          )
        })}
      </ul>
      {!computer && !over && <Button aria-expanded={peeking} onClick={() => setPeeking(!peeking)}>{peeking ? 'Hide my fleet' : `Show my fleet (${names[foe]}, look away)`}</Button>}
      {showOwn && (
        <div className="own-sea">
          <p>{incoming ? 'Computer’s sea' : over && !computer ? `${names[side]}’s fleet` : 'Your fleet'}</p>
          <Sea label={incoming ? 'Your shots at the computer’s sea' : 'Your fleet and the shots against it'} ships={fleets[side]} shots={shots[foe]} reveal={over || !incoming} small />
        </div>
      )}
    </div>
  )
}
