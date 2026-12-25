import clsx from 'clsx'
import { useRef, useState } from 'react'
import { formatTime, formatValue } from '../../lib/format'
import { useTimer } from '../../lib/hooks'
import { createRng } from '../../lib/rng'
import { play } from '../../lib/sound'
import { useBest, useGame, useOption } from '../../platform/context'
import { LEVELS } from '../../platform/games'
import { Hud, OptionPicker, Segmented, Stat } from '../../ui/controls'
import { Grid } from '../../ui/Grid'
import { Icon } from '../../ui/Icon'
import { countMines, layMines, neighbours, open, SIZES } from './logic'

const HOLD = 350

export default function Minesweeper() {
  const { seed, finish } = useGame()
  const { value: difficulty } = useOption('difficulty', 'easy')
  const size = SIZES[difficulty]
  const [mines, setMines] = useState<ReadonlySet<number>>(new Set())
  const [opened, setOpened] = useState<ReadonlySet<number>>(new Set())
  const [flags, setFlags] = useState<ReadonlySet<number>>(new Set())
  const [flagMode, setFlagMode] = useState(false)
  const [blast, setBlast] = useState<number | null>(null)
  const [everFlagged, setEverFlagged] = useState(false)
  const best = useBest('time', difficulty)
  const total = size.cols * size.rows
  const won = opened.size === total - size.mines && blast === null
  const over = won || blast !== null
  const timer = useTimer(opened.size > 0 && !over)
  const hold = useRef<{ id: number; fired: boolean } | null>(null)

  const toggleFlag = (at: number) => {
    if (over || opened.has(at)) return
    play('flip')
    setEverFlagged(true)
    const next = new Set(flags)
    if (!next.delete(at)) next.add(at)
    setFlags(next)
  }

  const dig = (at: number) => {
    if (over || flags.has(at)) return
    let laid = mines
    if (!laid.size) {
      laid = layMines(size, at, createRng(seed))
      setMines(laid)
    }
    let targets = [at]
    if (opened.has(at)) {
      // Tapping a satisfied number opens everything around it.
      const around = neighbours(size, at)
      const marked = around.filter((n) => flags.has(n)).length
      if (!marked || marked !== countMines(size, laid, at)) return
      targets = around.filter((n) => !flags.has(n) && !opened.has(n))
      if (!targets.length) return
    }
    let next = opened
    for (const target of targets) next = open(size, laid, next, flags, target)
    const hit = targets.find((target) => laid.has(target))
    setOpened(next)
    if (hit !== undefined) {
      setBlast(hit)
      play('boom')
      finish({ outcome: 'lose', headline: 'Boom', detail: 'You hit a mine.', delay: 1300 })
    } else if (next.size === total - size.mines) {
      const time = timer.read()
      finish({
        outcome: 'win', headline: 'Field cleared!', detail: `${size.mines} mines avoided.`, perfect: !everFlagged, feats: difficulty === 'hard' ? ['minesweeper-hard'] : [],
        scores: [{ board: 'time', value: time, variant: difficulty }], delay: 900,
      })
    } else play('tap')
  }

  const cancelHold = () => {
    if (hold.current) clearTimeout(hold.current.id)
  }

  return (
    <div className="game">
      <div className="game__options"><OptionPicker name="difficulty" label="Difficulty" options={LEVELS} fallback="easy" /></div>
      <Hud>
        <Stat label="Mines left" value={size.mines - flags.size} />
        <Stat label="Time" value={formatTime(timer.ms)} />
        <Stat label="Best" value={best === undefined ? 'None yet' : formatValue(best, 'time')} />
      </Hud>
      <Segmented label="Tap action" value={flagMode ? 'flag' : 'dig'} onChange={(value) => setFlagMode(value === 'flag')} options={[{ value: 'dig', label: 'Open' }, { value: 'flag', label: 'Flag' }]} />
      <Grid label="Minefield" cols={size.cols} className={clsx('mines', `mines--${difficulty}`, blast !== null && 'is-blasted')}>
        {Array.from({ length: total }, (_, at) => {
          const isOpen = opened.has(at)
          const isMine = mines.has(at)
          const isFlag = flags.has(at)
          const count = isOpen && !isMine ? countMines(size, mines, at) : 0
          const showMine = over && isMine && !isFlag && blast !== null
          const wrongFlag = blast !== null && isFlag && !isMine
          const state = isFlag ? 'flagged' : showMine ? 'mine' : !isOpen ? 'closed' : count ? `${count} nearby` : 'clear'
          return (
            <button key={at} type="button" data-cell aria-label={`Row ${Math.floor(at / size.cols) + 1}, column ${(at % size.cols) + 1}: ${state}`}
              className={clsx('mine', isOpen && !isMine && 'is-open', showMine && 'is-mine', at === blast && 'is-blast', wrongFlag && 'is-wrong', count > 0 && `n${count}`)}
              onClick={() => {
                if (hold.current?.fired) hold.current = null
                else if (flagMode && !isOpen) toggleFlag(at)
                else dig(at)
              }}
              onContextMenu={(event) => {
                event.preventDefault()
                if (!hold.current?.fired) toggleFlag(at)
              }}
              onKeyDown={(event) => event.key.toLowerCase() === 'f' && toggleFlag(at)}
              onPointerDown={(event) => {
                hold.current = null
                if (event.pointerType === 'mouse') return
                const press = { id: 0, fired: false }
                press.id = window.setTimeout(() => {
                  press.fired = true
                  toggleFlag(at)
                }, HOLD)
                hold.current = press
              }}
              onPointerUp={cancelHold} onPointerLeave={cancelHold} onPointerCancel={cancelHold}>
              {isFlag ? <Icon name="flag" size={16} filled /> : showMine ? <i className="mine__bomb" /> : count || null}
            </button>
          )
        })}
      </Grid>
    </div>
  )
}
