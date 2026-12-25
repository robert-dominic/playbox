import { formatValue } from '../lib/format'
import { useSave } from '../lib/store'
import { Icon } from '../ui/Icon'
import { Cover } from './Cover'
import { boardKey } from './progress'
import type { GameDef } from './types'

function useSubtitle(game: GameDef): string {
  const board = game.boards[0]
  const best = useSave((save) => {
    if (!board) return undefined
    const variants = board.variants?.map((v) => v.value) ?? ['']
    const values = variants.flatMap((v) => save.boards[boardKey(game.id, board.id, v)]?.[0]?.value ?? [])
    if (!values.length) return undefined
    return board.better === 'high' ? Math.max(...values) : Math.min(...values)
  })
  if (best !== undefined && board) return `Best: ${formatValue(best, board.unit)}`
  return game.players === 2 ? '1 or 2 players' : game.categories.includes('creative') ? 'Make something' : 'Not played yet'
}

export function GameTile({ game, compact = false }: { game: GameDef; compact?: boolean }) {
  const subtitle = useSubtitle(game)
  const isFavourite = useSave((save) => save.favourites.includes(game.id))
  return (
    <a className="tile" href={`#/play/${game.id}`} data-game={game.id}>
      <span className="tile__box" style={{ '--accent': game.accent } as React.CSSProperties}>
        <Cover id={game.id} />
        {isFavourite && <span className="tile__fav"><Icon name="heart" size={14} filled /></span>}
      </span>
      <span className="tile__title">{game.title}</span>
      {!compact && <span className="tile__sub">{subtitle}</span>}
    </a>
  )
}
