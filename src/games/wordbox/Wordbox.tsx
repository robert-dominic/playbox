import clsx from 'clsx'
import { useState } from 'react'
import { dayKey, dayNumber } from '../../lib/date'
import { useTimeouts } from '../../lib/hooks'
import { createRng, pick, shuffle } from '../../lib/rng'
import { play } from '../../lib/sound'
import { getSave, updateSave } from '../../lib/store'
import { useGame, useOption } from '../../platform/context'
import { Button, OptionPicker, Status } from '../../ui/controls'
import { LetterKeys } from '../../ui/LetterKeys'
import { shareText } from '../../ui/share'
import { ANSWERS } from './answers'
import { DICTIONARY } from './dictionary'
import { keyStates, score, shareGrid } from './logic'

const TRIES = 6
const LENGTH = 5
const FLIP = 300

const known = new Set([...(DICTIONARY.match(/.{5}/g) ?? []), ...ANSWERS])
const DAILY_KEY = 'wordbox/today'

/** One shuffled lap through every answer before any word repeats. */
const wordFor = (day: string) => shuffle(createRng(2048), ANSWERS)[dayNumber(day) % ANSWERS.length]

const PRAISE = ['Unreal!', 'Brilliant!', 'Impressive!', 'Nicely done!', 'Got there!', 'Phew!']

function loadToday(day: string): string[] {
  const [savedDay, ...guesses] = (getSave().options[DAILY_KEY] ?? '').split(' ')
  return savedDay === day ? guesses : []
}

export default function Wordbox() {
  const { seed, finish, restart } = useGame()
  const { value: mode, set: setMode } = useOption('mode', 'daily')
  const isDaily = mode === 'daily'
  const [day] = useState(() => dayKey())
  const [answer] = useState(() => (isDaily ? wordFor(day) : pick(createRng(seed), ANSWERS)))
  const [guesses, setGuesses] = useState<string[]>(() => (isDaily ? loadToday(day) : []))
  const [resumed] = useState(guesses.length)
  const [current, setCurrent] = useState('')
  const [message, setMessage] = useState('')
  const [shake, setShake] = useState(0)
  const [revealing, setRevealing] = useState(false)
  const later = useTimeouts()

  const solved = guesses.at(-1) === answer
  const over = solved || guesses.length >= TRIES
  const title = isDaily ? `Wordbox ${day}` : 'Wordbox'

  const reject = (reason: string) => {
    setMessage(reason)
    setShake((n) => n + 1)
    play('bad')
  }

  const submit = () => {
    if (current.length < LENGTH) return reject('Five letters, please')
    if (!known.has(current)) return reject('That word isn’t in the list')
    const next = [...guesses, current]
    const won = current === answer
    setGuesses(next)
    setCurrent('')
    setMessage('')
    setRevealing(true)
    play('flip')
    if (isDaily) updateSave(({ options }) => ({ options: { ...options, [DAILY_KEY]: [day, ...next].join(' ') } }))
    const revealTime = FLIP * LENGTH
    later(() => setRevealing(false), revealTime)
    const share = shareGrid(title, next, answer)
    if (won) {
      finish({
        outcome: 'win', headline: PRAISE[next.length - 1], detail: `“${answer}” in ${next.length} of ${TRIES}.`, perfect: next.length <= 2,
        scores: [{ board: 'guesses', value: next.length, variant: mode }], delay: revealTime + 500, share,
      })
    } else if (next.length === TRIES) {
      finish({ outcome: 'lose', headline: 'So close', detail: `The word was “${answer}”.`, delay: revealTime + 400, share })
    }
  }

  // Keyboard colours wait for the tiles, so they don't spoil the reveal.
  const states = keyStates(revealing ? guesses.slice(0, -1) : guesses, answer)

  return (
    <div className="game">
      <div className="game__options">
        <OptionPicker name="mode" label="Mode" options={[{ value: 'daily', label: 'Daily word' }, { value: 'free', label: 'Free play' }]} fallback="daily" />
      </div>
      <div className="wordbox" role="group" aria-label="Guesses">
        {Array.from({ length: TRIES }, (_, row) => {
          const guess = guesses[row]
          const active = row === guesses.length && !over
          const text = guess ?? (active ? current : '')
          const marks = guess ? score(guess, answer) : null
          const label = marks ? [...guess].map((letter, i) => `${letter} ${marks[i]}`).join(', ') : active ? `Current guess: ${current || 'empty'}` : 'Empty'
          return (
            <div key={active ? `active-${shake}` : row} role="img" aria-label={label} className={clsx('wordbox__row', active && shake > 0 && message && 'is-shaking')}>
              {Array.from({ length: LENGTH }, (_, i) => (
                <span key={i} className={clsx('wordbox__tile', text[i] && 'has-letter', marks && `is-${marks[i]}`, row < resumed && 'is-still')} style={{ '--i': i } as React.CSSProperties}>
                  {text[i]}
                </span>
              ))}
            </div>
          )
        })}
      </div>
      {over && !revealing && (resumed > 0 || isDaily) ? (
        <div className="wordbox__done">
          <p>{solved ? 'Today’s word is solved.' : `Today’s word was “${answer}”.`} The next one arrives at midnight.</p>
          <Button variant="accent" icon="share" onClick={() => void shareText(shareGrid(title, guesses, answer))}>Share result</Button>
          <Button onClick={() => (isDaily ? setMode('free') : restart())}>Free play</Button>
        </div>
      ) : (
        <Status>{message || (over ? '' : `Guess ${guesses.length + 1} of ${TRIES}`)}</Status>
      )}
      <LetterKeys states={states} disabled={over || revealing}
        onLetter={(letter) => {
          setMessage('')
          setCurrent((word) => (word.length < LENGTH ? word + letter : word))
        }}
        onDelete={() => {
          setMessage('')
          setCurrent((word) => word.slice(0, -1))
        }}
        onEnter={submit} />
    </div>
  )
}
