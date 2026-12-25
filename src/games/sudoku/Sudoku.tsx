import clsx from 'clsx'
import { useState } from 'react'
import { formatTime, formatValue } from '../../lib/format'
import { useKeys, useTimer } from '../../lib/hooks'
import { createRng } from '../../lib/rng'
import { play } from '../../lib/sound'
import { useBest, useGame, useOption } from '../../platform/context'
import { LEVELS } from '../../platform/games'
import { Button, Hud, OptionPicker, Stat } from '../../ui/controls'
import { Grid } from '../../ui/Grid'
import { CLUES, generate, PEERS, sameUnit } from './logic'

const LIMIT = 3
const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9]

type Notes = Readonly<Record<number, readonly number[]>>

export default function Sudoku() {
  const { seed, finish } = useGame()
  const { value: difficulty } = useOption('difficulty', 'easy')
  const [{ puzzle, solution }] = useState(() => generate(CLUES[difficulty], createRng(seed)))
  const [grid, setGrid] = useState<readonly number[]>(puzzle)
  const [notes, setNotes] = useState<Notes>({})
  const [noting, setNoting] = useState(false)
  const [selected, setSelected] = useState(() => puzzle.indexOf(0))
  const [mistakes, setMistakes] = useState(0)
  const best = useBest('time', difficulty)
  const solved = grid.every((n, i) => n === solution[i])
  const over = solved || mistakes >= LIMIT
  const timer = useTimer(!over)
  const value = grid[selected]
  const remaining = (digit: number) => 9 - grid.filter((n, i) => n === digit && solution[i] === digit).length

  const enter = (digit: number) => {
    if (over || puzzle[selected] || grid[selected] === solution[selected]) return
    if (noting) {
      if (grid[selected]) return
      const current = notes[selected] ?? []
      setNotes({ ...notes, [selected]: current.includes(digit) ? current.filter((n) => n !== digit) : [...current, digit] })
      play('tap')
      return
    }
    if (grid[selected] === digit) return
    const next = grid.map((n, i) => (i === selected ? digit : n))
    setGrid(next)
    if (digit !== solution[selected]) {
      play('bad')
      setMistakes(mistakes + 1)
      if (mistakes + 1 >= LIMIT) finish({ outcome: 'lose', headline: 'Three mistakes', detail: `${next.filter((n, i) => n !== solution[i]).length} squares were left.`, delay: 900 })
      return
    }
    play('place')
    const tidy: Record<number, readonly number[]> = { ...notes, [selected]: [] }
    for (const peer of PEERS[selected]) if (tidy[peer]) tidy[peer] = tidy[peer].filter((n) => n !== digit)
    setNotes(tidy)
    if (next.every((n, i) => n === solution[i])) {
      finish({
        outcome: 'win', headline: 'Solved!', detail: mistakes ? `With ${mistakes} ${mistakes === 1 ? 'mistake' : 'mistakes'}.` : 'Without a single mistake.', perfect: mistakes === 0,
        feats: difficulty === 'hard' ? ['sudoku-hard'] : [], scores: [{ board: 'time', value: timer.read(), variant: difficulty }], delay: 1000,
      })
    }
  }

  const erase = () => {
    if (over || puzzle[selected] || grid[selected] === solution[selected]) return
    setGrid(grid.map((n, i) => (i === selected ? 0 : n)))
    setNotes({ ...notes, [selected]: [] })
  }

  useKeys((key) => {
    if (/^[1-9]$/.test(key)) enter(Number(key))
    else if (key === 'n') setNoting(!noting)
    else if (key === 'Backspace' || key === 'Delete' || key === '0') erase()
  })

  return (
    <div className="game">
      <div className="game__options"><OptionPicker name="difficulty" label="Difficulty" options={LEVELS} fallback="easy" /></div>
      <Hud>
        <Stat label="Mistakes" value={`${mistakes} / ${LIMIT}`} alert={mistakes === LIMIT - 1} />
        <Stat label="Time" value={formatTime(timer.ms)} />
        <Stat label="Best" value={best === undefined ? 'None yet' : formatValue(best, 'time')} />
      </Hud>
      <Grid label="Sudoku grid" cols={9} className={clsx('sudoku', solved && 'is-solved')}>
        {grid.map((n, at) => {
          const wrong = n !== 0 && n !== solution[at]
          const pencilled = notes[at] ?? []
          return (
            <button key={at} type="button" data-cell onFocus={() => setSelected(at)} onClick={() => setSelected(at)}
              aria-label={`Row ${Math.floor(at / 9) + 1}, column ${(at % 9) + 1}: ${n ? `${n}${puzzle[at] ? ', given' : wrong ? ', wrong' : ''}` : pencilled.length ? `notes ${pencilled.join(' ')}` : 'empty'}`}
              className={clsx('sudoku__cell', puzzle[at] && 'is-given', wrong && 'is-wrong', at === selected && 'is-selected', at !== selected && sameUnit(at, selected) && 'is-peer', n !== 0 && n === value && at !== selected && 'is-same')}
              style={{ '--i': Math.floor(at / 9) + (at % 9) } as React.CSSProperties}>
              {n || (pencilled.length > 0 && <span className="sudoku__notes">{DIGITS.map((d) => <i key={d}>{pencilled.includes(d) ? d : ''}</i>)}</span>)}
            </button>
          )
        })}
      </Grid>
      <div className="digits" role="group" aria-label="Digits">
        {DIGITS.map((digit) => (
          <button key={digit} type="button" disabled={over || remaining(digit) === 0} onClick={() => enter(digit)}>
            {digit} <small>{remaining(digit)}<span className="sr-only"> left</span></small>
          </button>
        ))}
      </div>
      <div className="game__row">
        <Button icon="pencil" variant={noting ? 'accent' : 'plain'} aria-pressed={noting} onClick={() => setNoting(!noting)}>Notes</Button>
        <Button icon="eraser" onClick={erase} disabled={over}>Erase</Button>
      </div>
    </div>
  )
}
