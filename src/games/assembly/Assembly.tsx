import clsx from 'clsx'
import { useState } from 'react'
import { useTimer } from '../../lib/hooks'
import { createRng, pick } from '../../lib/rng'
import { useGame, useOption } from '../../platform/context'
import { LEVELS } from '../../platform/games'
import { OptionPicker, Status } from '../../ui/controls'
import { LetterKeys } from '../../ui/LetterKeys'
import { findCategory, WORD_CATEGORIES } from '../words/bank'
import { useLetterGuess } from '../words/useLetterGuess'
import { WordSlots } from '../words/WordSlots'
import { farewell, LANGUAGES } from './languages'

/** Harder levels field fewer languages and longer words. */
const RULES: Record<string, { languages: number; shortest: number; longest: number }> = {
  easy: { languages: 9, shortest: 4, longest: 6 },
  medium: { languages: 8, shortest: 5, longest: 8 },
  hard: { languages: 6, shortest: 8, longest: 12 },
}

const CATEGORIES = [{ value: 'mixed', label: 'Mixed' }, ...WORD_CATEGORIES]

export default function Assembly() {
  const { seed, finish } = useGame()
  const { value: difficulty } = useOption('difficulty', 'easy')
  const { value: category } = useOption('category', 'mixed')
  const rules = RULES[difficulty]
  const languages = LANGUAGES.slice(-rules.languages)
  const [{ word, hint }] = useState(() => {
    const rng = createRng(seed)
    const chosen = category === 'mixed' ? pick(rng, WORD_CATEGORIES) : findCategory(category)
    return { word: pick(rng, chosen.words.filter((w) => w.length >= rules.shortest && w.length <= rules.longest)), hint: chosen.label }
  })

  const game = useLetterGuess(word, languages.length - 1, (won, misses) => {
    const saved = languages.length - misses
    finish(
      won
        ? {
            outcome: 'win', headline: 'Languages saved!', detail: `The word was “${word}”.`, perfect: misses === 0,
            scores: [{ board: 'saved', value: saved, variant: difficulty }, { board: 'time', value: timer.read(), variant: difficulty }],
          }
        : { outcome: 'lose', headline: 'Better start learning Assembly', detail: `The word was “${word}”.`, delay: 1100 },
    )
  })
  const timer = useTimer(!game.over)

  return (
    <div className="game">
      <div className="game__options">
        <OptionPicker name="difficulty" label="Difficulty" options={LEVELS} fallback="easy" />
        <OptionPicker name="category" label="Category" options={CATEGORIES} fallback="mixed" />
      </div>
      <ul className="languages" aria-label={`${languages.length - game.misses} languages left`}>
        {languages.map((language, i) => (
          <li key={language.name} className={clsx(i < game.misses && 'is-lost')} style={{ background: language.background, color: language.color }}>
            {language.name}
          </li>
        ))}
      </ul>
      <Status>
        {game.won ? 'You win! Well done.' : game.lost ? 'Only Assembly is left.' : game.lastMissed ? farewell(languages[game.misses - 1].name, word.length + game.misses) : `Category: ${hint}`}
      </Status>
      <WordSlots word={word} guessed={game.guessed} reveal={game.lost} />
      <LetterKeys states={game.states} onLetter={game.guess} once disabled={game.over} />
    </div>
  )
}
