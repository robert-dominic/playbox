const DAY = 86_400_000

/** Local calendar day as YYYY-MM-DD, so "today" flips at the player's midnight. */
export function dayKey(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Days since the epoch for a calendar day. Immune to daylight saving shifts. */
export function dayNumber(key: string): number {
  const [y, m, d] = key.split('-').map(Number)
  return Math.round(Date.UTC(y, m - 1, d) / DAY)
}

export const keyFromNumber = (n: number) => new Date(n * DAY).toISOString().slice(0, 10)

export function msUntilTomorrow(now = new Date()): number {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() - now.getTime()
}
