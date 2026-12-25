import type { LetterState } from '../../ui/LetterKeys'

/** Marks exact matches first so repeated letters are never over-counted. */
export function score(guess: string, answer: string): LetterState[] {
  const result: LetterState[] = Array(guess.length).fill('wrong')
  const left: Record<string, number> = {}
  for (let i = 0; i < answer.length; i++) {
    if (guess[i] === answer[i]) result[i] = 'correct'
    else left[answer[i]] = (left[answer[i]] ?? 0) + 1
  }
  for (let i = 0; i < guess.length; i++) {
    if (result[i] !== 'correct' && left[guess[i]]) {
      result[i] = 'present'
      left[guess[i]]--
    }
  }
  return result
}

const RANK: Record<LetterState, number> = { wrong: 0, present: 1, correct: 2 }

export function keyStates(guesses: readonly string[], answer: string): Partial<Record<string, LetterState>> {
  const states: Partial<Record<string, LetterState>> = {}
  for (const guess of guesses) {
    score(guess, answer).forEach((state, i) => {
      const current = states[guess[i]]
      if (!current || RANK[state] > RANK[current]) states[guess[i]] = state
    })
  }
  return states
}

const SQUARES: Record<LetterState, string> = { correct: '🟩', present: '🟨', wrong: '⬛' }

export const shareGrid = (title: string, guesses: readonly string[], answer: string) =>
  [`${title} ${guesses.at(-1) === answer ? guesses.length : 'X'}/6`, '', ...guesses.map((g) => score(g, answer).map((s) => SQUARES[s]).join(''))].join('\n')
