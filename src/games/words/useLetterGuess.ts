import { useState } from 'react'
import { play } from '../../lib/sound'
import type { LetterState } from '../../ui/LetterKeys'

/** Shared rules for guessing a hidden word one letter at a time. */
export function useLetterGuess(word: string, lives: number, onEnd: (won: boolean, misses: number) => void, given: readonly string[] = []) {
  const [letters, setLetters] = useState<readonly string[]>(given)
  const guessed = new Set(letters)
  const misses = letters.filter((letter) => !word.includes(letter)).length
  const won = [...word].every((letter) => guessed.has(letter))
  const lost = misses >= lives

  const guess = (letter: string) => {
    if (won || lost || guessed.has(letter)) return
    const next = [...letters, letter]
    const hit = word.includes(letter)
    setLetters(next)
    play(hit ? 'good' : 'bad')
    if (hit && [...word].every((l) => next.includes(l))) onEnd(true, misses)
    else if (!hit && misses + 1 >= lives) onEnd(false, misses + 1)
  }

  const states: Partial<Record<string, LetterState>> = {}
  for (const letter of letters) states[letter] = word.includes(letter) ? 'correct' : 'wrong'
  const last = letters.at(-1)
  return { guess, guessed, misses, won, lost, over: won || lost, states, lastMissed: last !== undefined && !word.includes(last) }
}
