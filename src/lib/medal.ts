import type { Medal } from '../platform/types'

/** Medal for a higher-is-better score, or null below bronze. */
export function medalFor(value: number, [bronze, silver, gold]: readonly [number, number, number]): Medal | null {
  return value >= gold ? 'gold' : value >= silver ? 'silver' : value >= bronze ? 'bronze' : null
}
