import type { Unit } from '../platform/types'

export function formatTime(ms: number, tenths = false): string {
  const total = Math.max(0, ms) / 1000
  const minutes = Math.floor(total / 60)
  const seconds = tenths ? (Math.floor((total % 60) * 10) / 10).toFixed(1) : String(Math.floor(total % 60))
  return `${minutes}:${seconds.padStart(tenths ? 4 : 2, '0')}`
}

const plural = (n: number, word: string) => `${n.toLocaleString()} ${word}${n === 1 ? '' : 's'}`

export function formatValue(value: number, unit: Unit): string {
  switch (unit) {
    case 'time':
      return formatTime(value, true)
    case 'ms':
      return `${Math.round(value)} ms`
    case 'points':
      return value.toLocaleString()
    default:
      return plural(value, unit)
  }
}
