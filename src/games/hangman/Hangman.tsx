import { useState } from 'react'
import { createRng, pick } from '../../lib/rng'
import { useGame, useOption } from '../../platform/context'
import { Hud, OptionPicker, Stat, Status } from '../../ui/controls'
import { LetterKeys } from '../../ui/LetterKeys'
import { findCategory, WORD_CATEGORIES } from '../words/bank'
import { useLetterGuess } from '../words/useLetterGuess'
import { WordSlots } from '../words/WordSlots'

const LIVES = 6
const STROKES = [
  'M150 62a20 20 0 1 0 .01 0z',
  'M150 102v52',
  'M150 114l-24 22',
  'M150 114l24 22',
  'M150 154l-20 32',
  'M150 154l20 32',
]

export default function Hangman() {
  const { seed, finish } = useGame()
  const { value: category } = useOption('category', 'animals')
  const [word] = useState(() => pick(createRng(seed), findCategory(category).words))
  const game = useLetterGuess(word, LIVES, (won, misses) =>
    finish(
      won
        ? { outcome: 'win', headline: 'You got it!', detail: `The word was “${word}”.`, perfect: misses === 0, scores: [{ board: 'lives', value: LIVES - misses }] }
        : { outcome: 'lose', headline: 'Out of guesses', detail: `The word was “${word}”.`, delay: 1100 },
    ),
  )

  return (
    <div className="game">
      <div className="game__options"><OptionPicker name="category" label="Category" options={WORD_CATEGORIES} fallback="animals" /></div>
      <Hud>
        <Stat label="Category" value={findCategory(category).label} />
        <Stat label="Lives" value={LIVES - game.misses} alert={game.misses >= 4} />
      </Hud>
      <svg className="gallows" viewBox="0 0 220 210" role="img" aria-label={`${game.misses} of ${LIVES} strokes drawn`}>
        <path className="gallows__frame" d="M30 200h90M60 200V20h90v42M60 56l36-36" />
        {STROKES.slice(0, game.misses).map((d) => <path key={d} className="gallows__stroke" pathLength={1} d={d} />)}
      </svg>
      <WordSlots word={word} guessed={game.guessed} reveal={game.lost} />
      <Status>{game.won ? 'Solved.' : game.lost ? 'Hanged.' : `${LIVES - game.misses} ${LIVES - game.misses === 1 ? 'miss' : 'misses'} left`}</Status>
      <LetterKeys states={game.states} onLetter={game.guess} once disabled={game.over} />
    </div>
  )
}
