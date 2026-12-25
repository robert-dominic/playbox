export type Hand = 'rock' | 'paper' | 'scissors'

export const HANDS: readonly Hand[] = ['rock', 'paper', 'scissors']

const BEATS: Record<Hand, Hand> = { rock: 'scissors', paper: 'rock', scissors: 'paper' }

/** 0 when the first hand wins, 1 when the second does, null for a tie. */
export const winner = (a: Hand, b: Hand): 0 | 1 | null => (a === b ? null : BEATS[a] === b ? 0 : 1)

export const describe = (a: Hand, b: Hand) => {
  if (a === b) return `Both threw ${a}`
  const [win, lose] = winner(a, b) === 0 ? [a, b] : [b, a]
  const verb = win === 'rock' ? 'blunts' : win === 'paper' ? 'wraps' : 'cut'
  return `${win[0].toUpperCase()}${win.slice(1)} ${verb} ${lose}`
}
