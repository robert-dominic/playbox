import { useState } from 'react'
import { formatValue } from '../lib/format'
import { useSave } from '../lib/store'
import { Segmented } from '../ui/controls'
import { GameTile } from './GameTile'
import { GAMES } from './games'
import { boardKey } from './progress'
import type { GameDef } from './types'

function Leaderboard({ game }: { game: GameDef }) {
  const [boardId, setBoardId] = useState(game.boards[0].id)
  const board = game.boards.find((b) => b.id === boardId) ?? game.boards[0]
  const remembered = useSave(({ options }) => {
    const versusFriend = game.players === 2 && options[`${game.id}/opponent`] !== 'computer'
    const choices = Object.entries(options).filter(([key]) => key.startsWith(`${game.id}/`) && !(versusFriend && key === `${game.id}/difficulty`))
    return board.variants?.find((v) => choices.some(([, value]) => value === v.value))?.value
  })
  const [chosen, setChosen] = useState<string>()
  const variant = board.variants ? (chosen ?? remembered ?? board.initial ?? board.variants[0].value) : ''
  const entries = useSave((save) => save.boards[boardKey(game.id, board.id, variant)])

  return (
    <section className="panel__section">
      <h2>Best scores</h2>
      {game.boards.length > 1 && (
        <Segmented label="Leaderboard" value={board.id} onChange={setBoardId} options={game.boards.map((b) => ({ value: b.id, label: b.label }))} />
      )}
      {board.variants && <Segmented label="Mode" value={variant} onChange={setChosen} options={board.variants} />}
      {entries?.length ? (
        <ol className="ranks">
          {entries.map((entry) => (
            <li key={entry.at}>
              <strong>{formatValue(entry.value, board.unit)}</strong>
              {entry.who && <span>{entry.who}</span>}
              <time dateTime={new Date(entry.at).toISOString()}>{new Date(entry.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</time>
            </li>
          ))}
        </ol>
      ) : (
        <p className="panel__empty">Nothing here yet. Your top five will show up after a round.</p>
      )}
    </section>
  )
}

const related = (game: GameDef) => {
  const others = GAMES.filter((other) => other.id !== game.id)
  return [...others.filter((o) => o.categories[0] === game.categories[0]), ...others.filter((o) => o.categories[0] !== game.categories[0])].slice(0, 3)
}

export function GamePanel({ game }: { game: GameDef }) {
  return (
    <aside className="panel">
      <section className="panel__section">
        <h2>How to play</h2>
        <ul className="panel__how">{game.how.map((line) => <li key={line}>{line}</li>)}</ul>
        {game.keys && <p className="panel__keys"><strong>Keyboard:</strong> {game.keys}</p>}
      </section>
      {game.boards.length > 0 && <Leaderboard game={game} />}
      <section className="panel__section">
        <h2>Play next</h2>
        <div className="panel__next">{related(game).map((other) => <GameTile key={other.id} game={other} compact />)}</div>
      </section>
    </aside>
  )
}
