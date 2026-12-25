import { pick, randomInt, type Rng } from '../../lib/rng'

export const SIZE = 8
export const FLEET = [
  { name: 'Carrier', length: 5 },
  { name: 'Battleship', length: 4 },
  { name: 'Cruiser', length: 3 },
  { name: 'Submarine', length: 3 },
  { name: 'Destroyer', length: 2 },
] as const

export type Level = 'easy' | 'medium' | 'hard'

/** Squares held by each ship, in FLEET order. */
export type Ships = readonly (readonly number[])[]

/** Squares a ship would cover from its bow, or null if it runs off the grid. */
export function squaresFor(at: number, length: number, vertical: boolean): number[] | null {
  const row = Math.floor(at / SIZE)
  const col = at % SIZE
  if ((vertical ? row : col) + length > SIZE) return null
  return Array.from({ length }, (_, i) => at + i * (vertical ? SIZE : 1))
}

export function canPlace(ships: Ships, squares: readonly number[] | null): squares is number[] {
  if (!squares) return false
  const taken = new Set(ships.flat())
  return squares.every((square) => !taken.has(square))
}

export function randomFleet(rng: Rng): Ships {
  const ships: number[][] = []
  while (ships.length < FLEET.length) {
    const squares = squaresFor(randomInt(rng, SIZE * SIZE), FLEET[ships.length].length, rng() < 0.5)
    if (canPlace(ships, squares)) ships.push(squares)
  }
  return ships
}

export const isSunk = (ship: readonly number[], shots: ReadonlySet<number>) => ship.every((square) => shots.has(square))
export const allSunk = (ships: Ships, shots: ReadonlySet<number>) => ships.every((ship) => isSunk(ship, shots))
export const squareName = (at: number) => `${'ABCDEFGH'[at % SIZE]}${Math.floor(at / SIZE) + 1}`

const neighbours = (at: number) => [at - SIZE, at + SIZE, ...(at % SIZE ? [at - 1] : []), ...(at % SIZE < SIZE - 1 ? [at + 1] : [])].filter((s) => s >= 0 && s < SIZE * SIZE)

/** The computer's next shot, using only what a player across the table would know. */
export function chooseShot(ships: Ships, shots: ReadonlySet<number>, level: Level, rng: Rng): number {
  const afloat = ships.filter((ship) => !isSunk(ship, shots))
  /** Hits on ships that haven't gone down yet. */
  const wounds = new Set(afloat.flat().filter((at) => shots.has(at)))
  const open = Array.from({ length: SIZE * SIZE }, (_, at) => at).filter((at) => !shots.has(at))
  if (level !== 'hard') {
    const near = open.filter((at) => neighbours(at).some((s) => wounds.has(s)))
    return pick(rng, near.length && (level === 'medium' || rng() < 0.4) ? near : open)
  }

  // Count the ways the ships still afloat could lie across each square.
  const heat = new Map(open.map((at) => [at, 0]))
  for (const { length } of afloat) {
    for (const vertical of [false, true]) {
      for (let bow = 0; bow < SIZE * SIZE; bow++) {
        const squares = squaresFor(bow, length, vertical)
        if (!squares?.every((at) => heat.has(at) || wounds.has(at))) continue
        const struck = squares.filter((at) => wounds.has(at)).length
        if (wounds.size && !struck) continue
        for (const at of squares) if (heat.has(at)) heat.set(at, heat.get(at)! + 20 ** struck)
      }
    }
  }
  const hottest = Math.max(...heat.values())
  return pick(rng, open.filter((at) => heat.get(at) === hottest))
}
