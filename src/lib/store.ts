import { useSyncExternalStore } from 'react'
import type { Feat, GameId } from '../platform/types'

export interface GameStats {
  plays: number
  wins: number
  streak: number
  bestStreak: number
  streakStart: number
}

export interface Entry {
  value: number
  at: number
  who?: string
}

export interface Save {
  profile: { name: string; avatar: number }
  settings: { theme: 'system' | 'light' | 'dark'; sound: boolean; motion: 'system' | 'reduced' }
  favourites: GameId[]
  recent: GameId[]
  stats: Partial<Record<GameId, GameStats>>
  /** Keyed `game/board/variant`. */
  boards: Record<string, Entry[]>
  perfects: number
  feats: Feat[]
  achievements: Record<string, number>
  /** Completed daily challenges keyed by calendar day. */
  daily: Record<string, GameId>
  /** Remembered per-game choices such as difficulty, keyed `game/option`. */
  options: Record<string, string>
}

const KEY = 'playbox'

const fresh = (): Save => ({
  profile: { name: 'Player One', avatar: 0 },
  settings: { theme: 'system', sound: false, motion: 'system' },
  favourites: [],
  recent: [],
  stats: {},
  boards: {},
  perfects: 0,
  feats: [],
  achievements: {},
  daily: {},
  options: {},
})

function read(): Save {
  const base = fresh()
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Save>
    return {
      ...base,
      ...saved,
      profile: { ...base.profile, ...saved.profile },
      settings: { ...base.settings, ...saved.settings },
    }
  } catch {
    return base
  }
}

let state = read()
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((listener) => listener())

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

window.addEventListener('storage', (event) => {
  if (event.key === KEY) {
    state = read()
    emit()
  }
})

export const getSave = () => state

export function updateSave(change: (current: Save) => Partial<Save>) {
  state = { ...state, ...change(state) }
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    // Storage can be full or blocked in private windows. Play continues in memory.
  }
  emit()
}

export const resetSave = () => updateSave(fresh)

/** Subscribe to a slice of the save. The selector must return a stable reference. */
export function useSave<T>(select: (save: Save) => T): T {
  return useSyncExternalStore(subscribe, () => select(state))
}

export function toggleFavourite(id: GameId) {
  updateSave(({ favourites }) => ({
    favourites: favourites.includes(id) ? favourites.filter((f) => f !== id) : [id, ...favourites],
  }))
}

export function markRecent(id: GameId) {
  updateSave(({ recent }) => ({ recent: [id, ...recent.filter((r) => r !== id)].slice(0, 8) }))
}

export const setSettings = (patch: Partial<Save['settings']>) =>
  updateSave(({ settings }) => ({ settings: { ...settings, ...patch } }))

export const setProfile = (patch: Partial<Save['profile']>) =>
  updateSave(({ profile }) => ({ profile: { ...profile, ...patch } }))
