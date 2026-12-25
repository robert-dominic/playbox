import { createContext, use, useCallback, useState } from 'react'
import { updateSave, useSave } from '../lib/store'
import { boardKey } from './progress'
import type { Challenge } from './daily'
import type { GameDef, GameResult } from './types'

export interface GameContextValue {
  game: GameDef
  /** Today's challenge when the round is being played as the daily. */
  challenge: Challenge | null
  /** Drives everything random in the round, so a daily is identical for everyone. */
  seed: number
  finish: (result: GameResult) => void
  /** Remounts the game with a new seed. */
  restart: () => void
  /** Values that outlive a restart but not the visit, such as a running score. */
  session: Map<string, unknown>
}

export const GameContext = createContext<GameContextValue | null>(null)

export function useGame(): GameContextValue {
  const value = use(GameContext)
  if (!value) throw new Error('useGame must be used inside a game')
  return value
}

/** A remembered per-game choice. Changing it starts a new round. */
export function useOption(name: string, fallback: string) {
  const { game, challenge, restart } = useGame()
  const key = `${game.id}/${name}`
  const saved = useSave((save) => save.options[key])
  const locked = challenge !== null
  const value = challenge?.options?.[name] ?? (locked ? fallback : (saved ?? fallback))
  const set = useCallback(
    (next: string) => {
      updateSave(({ options }) => ({ options: { ...options, [key]: next } }))
      restart()
    },
    [key, restart],
  )
  return { value, set, locked }
}

/** Who the other side is. Games for two offer the choice; solo games always face the computer. */
export function useOpponent() {
  const { game } = useGame()
  const { value: opponent } = useOption('opponent', 'friend')
  const { value: level } = useOption('difficulty', 'medium')
  return { computer: game.players === 1 || opponent === 'computer', level }
}

export function useSession<T>(key: string, initial: T): [T, (next: T) => void] {
  const { session } = useGame()
  const [value, setValue] = useState<T>(() => (session.has(key) ? (session.get(key) as T) : initial))
  const set = useCallback(
    (next: T) => {
      session.set(key, next)
      setValue(next)
    },
    [key, session],
  )
  return [value, set]
}

export function useBest(board: string, variant?: string): number | undefined {
  const { game } = useGame()
  return useSave((save) => save.boards[boardKey(game.id, board, variant)]?.[0]?.value)
}
