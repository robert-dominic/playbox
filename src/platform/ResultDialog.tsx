import { useEffect, useState } from 'react'
import { formatValue } from '../lib/format'
import { useSave } from '../lib/store'
import { Button } from '../ui/controls'
import { Dialog } from '../ui/Dialog'
import { shareText } from '../ui/share'
import { currentStreak } from './daily'
import type { Recorded } from './progress'
import type { GameDef, GameResult, Medal } from './types'

const MEDALS: Record<Medal, { label: string; color: string }> = {
  gold: { label: 'Gold medal', color: '#ffcb2e' },
  silver: { label: 'Silver medal', color: '#c3cedd' },
  bronze: { label: 'Bronze medal', color: '#dd9a62' },
}

function MedalIcon({ medal }: { medal: Medal }) {
  return (
    <svg className="medal" viewBox="0 0 64 80" width="64" height="80" role="img" aria-label={MEDALS[medal].label}>
      <path d="M14 0h14l8 30H22zM50 0H36l-8 30h14z" fill="var(--accent)" />
      <circle cx="32" cy="52" r="26" fill={MEDALS[medal].color} />
      <circle cx="32" cy="52" r="18" fill="none" stroke="#15171f" strokeOpacity=".25" strokeWidth="3" />
      <path d="M32 41l3.4 7 7.6 1-5.5 5.4 1.3 7.6-6.8-3.6-6.8 3.6 1.3-7.6L21 49l7.6-1z" fill="#15171f" fillOpacity=".7" />
    </svg>
  )
}

interface ResultDialogProps {
  game: GameDef
  result: GameResult
  recorded: Recorded
  daily: boolean
  onAgain: () => void
  onClose: () => void
}

export function ResultDialog({ game, result, recorded, daily, onAgain, onClose }: ResultDialogProps) {
  const streak = currentStreak(useSave((save) => save.daily))
  // Someone still mashing the controls shouldn't dismiss a result they haven't seen.
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    const id = setTimeout(() => setArmed(true), 350)
    return () => clearTimeout(id)
  }, [])
  const guard = (action: () => void) => () => {
    if (armed) action()
  }

  return (
    <Dialog label="Result" onClose={guard(onClose)} className={`result result--${result.outcome}`}>
      <div className="result__in">
        {result.medal && <MedalIcon medal={result.medal} />}
        <h2>{result.headline}</h2>
        {result.detail && <p className="result__detail">{result.detail}</p>}

        {(result.perfect || recorded.records.length > 0) && (
          <ul className="result__tags">
            {result.perfect && <li>Perfect game</li>}
            {recorded.records.map((board) => <li key={board.id}>New best: {board.label.toLowerCase()}</li>)}
          </ul>
        )}

        {!!result.scores?.length && (
          <dl className="result__scores">
            {result.scores.map((score) => {
              const board = game.boards.find((b) => b.id === score.board)
              return board && (
                <div key={score.board}>
                  <dt>{board.label}</dt>
                  <dd>{formatValue(score.value, board.unit)}</dd>
                </div>
              )
            })}
          </dl>
        )}

        {daily && (
          <p className="result__daily">
            {recorded.dailyDone ? `Daily challenge complete. Streak: ${streak} ${streak === 1 ? 'day' : 'days'}.` : 'Daily goal not reached this time. You can try again today.'}
          </p>
        )}

        <div className="result__actions">
          <Button variant="accent" icon="restart" onClick={guard(onAgain)} autoFocus>Play again</Button>
          {result.share && <Button icon="share" onClick={() => void shareText(result.share!)}>Share</Button>}
          <Button onClick={guard(onClose)}>Close</Button>
        </div>
      </div>
    </Dialog>
  )
}
