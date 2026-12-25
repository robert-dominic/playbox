import clsx from 'clsx'
import { useEffect, useState } from 'react'
import { useKeys, useTimeouts, useTimer } from '../../lib/hooks'
import { createRng, shuffle } from '../../lib/rng'
import { play } from '../../lib/sound'
import { useBest, useGame, useOption } from '../../platform/context'
import { Button, Hud, OptionPicker, Stat, Status } from '../../ui/controls'
import { QUIZ_CATEGORIES, type Question } from './questions'

const ROUND = 10
const LIMIT = 15_000
const PASS = 6

const OPTIONS = [{ value: 'mixed', label: 'Mixed' }, ...QUIZ_CATEGORIES.map(({ value, label }) => ({ value, label }))]

function deal(category: string, seed: number) {
  const rng = createRng(seed)
  const pool: readonly Question[] = category === 'mixed' ? QUIZ_CATEGORIES.flatMap((c) => c.questions) : (QUIZ_CATEGORIES.find((c) => c.value === category) ?? QUIZ_CATEGORIES[0]).questions
  return shuffle(rng, pool).slice(0, ROUND).map(([text, answer, ...wrong]) => ({ text, answer, choices: shuffle(rng, [answer, ...wrong]) }))
}

/** One question's countdown. Keyed per question so each starts from zero. */
function Clock({ running, onTimeout, onRead }: { running: boolean; onTimeout: () => void; onRead: { current: () => number } }) {
  const timer = useTimer(running)
  const expired = running && timer.ms >= LIMIT
  useEffect(() => {
    onRead.current = timer.read
  }, [onRead, timer.read])
  useEffect(() => {
    if (expired) onTimeout()
    // Runs once, when time is up.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expired])
  const left = Math.max(0, LIMIT - timer.ms)
  return (
    <div className={clsx('quiz__clock', left < 5000 && 'is-low')} role="timer" aria-label={`${Math.ceil(left / 1000)} seconds left`}>
      <i style={{ transform: `scaleX(${left / LIMIT})` }} />
    </div>
  )
}

export default function Quiz() {
  const { seed, finish } = useGame()
  const { value: category } = useOption('category', 'mixed')
  const best = useBest('score') ?? 0
  const [questions] = useState(() => deal(category, seed))
  const [started, setStarted] = useState(false)
  const [index, setIndex] = useState(0)
  /** The chosen answer, '' for a timeout, or null while still thinking. */
  const [chosen, setChosen] = useState<string | null>(null)
  const [score, setScore] = useState(0)
  const [right, setRight] = useState(0)
  const [read] = useState(() => ({ current: () => 0 }))
  const later = useTimeouts()
  const question = questions[index]

  const answer = (choice: string) => {
    if (chosen !== null) return
    const correct = choice === question.answer
    const points = correct ? 100 + Math.round(Math.max(0, LIMIT - read.current()) / 150) : 0
    const total = score + points
    const hits = right + Number(correct)
    setChosen(choice)
    setScore(total)
    setRight(hits)
    play(correct ? 'good' : 'bad')
    if (index === ROUND - 1) {
      finish({
        outcome: hits >= PASS ? 'win' : 'lose', headline: hits === ROUND ? 'Full marks!' : hits >= PASS ? 'Well played!' : 'Not this time', detail: `${hits} of ${ROUND} right.`,
        medal: hits === ROUND ? 'gold' : hits >= 8 ? 'silver' : hits >= PASS ? 'bronze' : null, perfect: hits === ROUND, scores: [{ board: 'score', value: total }], delay: 1500,
      })
      return
    }
    later(() => {
      setIndex(index + 1)
      setChosen(null)
    }, correct ? 1000 : 1900)
  }

  useKeys((key) => {
    const choice = question.choices[Number(key) - 1]
    if (started && choice) answer(choice)
  })

  if (!started) {
    return (
      <div className="game">
        <div className="quiz__intro">
          <OptionPicker name="category" label="Category" options={OPTIONS} fallback="mixed" />
          <p>Ten questions, fifteen seconds each. Six right wins.</p>
          <Button variant="accent" icon="play" onClick={() => setStarted(true)}>Start the quiz</Button>
        </div>
      </div>
    )
  }

  return (
    <div className="game">
      <Hud>
        <Stat label="Question" value={`${index + 1} / ${ROUND}`} />
        <Stat label="Right" value={right} />
        <Stat label="Score" value={score} />
        <Stat label="Best" value={Math.max(best, score)} />
      </Hud>
      <div className="quiz" key={index}>
        <Clock running={chosen === null} onTimeout={() => answer('')} onRead={read} />
        <h2>{question.text}</h2>
        <div className="quiz__choices">
          {question.choices.map((choice, i) => (
            <button key={choice} type="button" disabled={chosen !== null} onClick={() => answer(choice)}
              className={clsx(chosen !== null && choice === question.answer && 'is-right', chosen === choice && choice !== question.answer && 'is-wrong')}>
              <kbd>{i + 1}</kbd>{choice}
            </button>
          ))}
        </div>
      </div>
      <Status>{chosen === null ? '' : chosen === question.answer ? 'Correct!' : `${chosen ? 'Not quite' : 'Out of time'}. It’s ${question.answer}.`}</Status>
    </div>
  )
}
