import type { ComponentType } from 'react'

export const CATEGORIES = [
  { id: 'word', label: 'Word' },
  { id: 'dice', label: 'Dice and Chance' },
  { id: 'board', label: 'Board and Strategy' },
  { id: 'arcade', label: 'Arcade' },
  { id: 'puzzle', label: 'Puzzle' },
  { id: 'multiplayer', label: 'Multiplayer' },
  { id: 'creative', label: 'Creative' },
] as const

export type Category = (typeof CATEGORIES)[number]['id']

export type GameId =
  | 'assembly' | 'wordbox' | 'tenzies' | 'tictactoe' | 'connect4' | 'rps' | 'memory' | 'snake' | '2048'
  | 'minesweeper' | 'sudoku' | 'hangman' | 'reaction' | 'aim' | 'simon' | 'breakout' | 'flappy' | 'quiz'
  | 'tictactoe-duo' | 'connect4-duo' | 'rps-duo' | 'dots' | 'battleship' | 'chess' | 'meme' | 'draw'

export type Unit = 'points' | 'time' | 'ms' | 'move' | 'roll' | 'win' | 'shot' | 'box' | 'level'

export interface Option {
  value: string
  label: string
}

export interface BoardDef {
  id: string
  label: string
  unit: Unit
  better: 'high' | 'low'
  /** Separate tables, e.g. one per difficulty. */
  variants?: readonly Option[]
  /** Table to show first, when it isn't the first one. */
  initial?: string
}

export interface GameDef {
  id: GameId
  title: string
  tagline: string
  categories: readonly Category[]
  accent: string
  /** Text colour that is readable on the accent. */
  ink: string
  /** Games for two can also be played against the computer. */
  players: 1 | 2
  boards: readonly BoardDef[]
  how: readonly string[]
  keys?: string
  /** Extra search terms. */
  tags?: string
  component: ComponentType
}

export type Medal = 'bronze' | 'silver' | 'gold'

export interface Score {
  board: string
  value: number
  variant?: string
  who?: string
}

export interface GameResult {
  /** `done` is for rounds without a solo winner: pass and play, or a saved creation. */
  outcome: 'win' | 'lose' | 'draw' | 'done'
  headline: string
  detail?: string
  scores?: readonly Score[]
  medal?: Medal | null
  perfect?: boolean
  /** One-off accomplishments that unlock achievements. */
  feats?: readonly Feat[]
  /** Milliseconds to let the board finish its own animation before the result appears. */
  delay?: number
  /** Record the round without showing the result dialog. */
  silent?: boolean
  share?: string
}

export type Feat = 'tile-2048' | 'unbeaten' | 'quick-draw' | 'minesweeper-hard' | 'sudoku-hard' | 'checkmate'
