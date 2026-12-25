import { lazy } from 'react'
import type { BoardDef, GameDef, GameId, Option } from './types'

const STREAK: BoardDef = { id: 'streak', label: 'Longest streak', unit: 'win', better: 'high' }

const options = (...labels: string[]): Option[] => labels.map((label) => ({ value: label.toLowerCase(), label }))
export const LEVELS = options('Easy', 'Medium', 'Hard')
export const TICTACTOE_LEVELS = options('Easy', 'Medium', 'Unbeatable')
/** Rounds between friends are kept apart from rounds against the computer. */
const withFriends = (computer: readonly Option[]): Option[] => [{ value: '', label: 'Friends' }, ...computer]

const DARK = '#15171f'
const WHITE = '#ffffff'

const TicTacToe = lazy(() => import('../games/tictactoe/TicTacToe'))
const Connect4 = lazy(() => import('../games/connect4/Connect4'))

export const GAMES: readonly GameDef[] = [
  {
    id: 'assembly', title: 'Assembly Endgame', tagline: 'Guess the word before Assembly is all that’s left',
    categories: ['word'], accent: '#6a57f5', ink: WHITE, players: 1, tags: 'programming languages letters guess',
    boards: [
      { id: 'saved', label: 'Languages saved', unit: 'points', better: 'high', variants: LEVELS },
      { id: 'time', label: 'Fastest win', unit: 'time', better: 'low', variants: LEVELS },
      STREAK,
    ],
    how: ['Guess the hidden word one letter at a time.', 'Every wrong letter wipes out a programming language.', 'Finish the word before only Assembly remains. Harder levels start with fewer languages.'],
    keys: 'Type letters to guess',
    component: lazy(() => import('../games/assembly/Assembly')),
  },
  {
    id: 'wordbox', title: 'Wordbox', tagline: 'Six tries at one five-letter word',
    categories: ['word', 'puzzle'], accent: '#35c46f', ink: DARK, players: 1, tags: 'wordle daily five letter',
    boards: [
      { id: 'guesses', label: 'Fewest guesses', unit: 'move', better: 'low', variants: [{ value: 'daily', label: 'Daily' }, { value: 'free', label: 'Free play' }] },
      STREAK,
    ],
    how: ['Type any five-letter word and press Enter.', 'Green is the right letter in the right place. Yellow is in the word, but elsewhere.', 'The daily word is the same all day. Free play never runs out.'],
    keys: 'Type, Enter to submit, Backspace to delete',
    component: lazy(() => import('../games/wordbox/Wordbox')),
  },
  {
    id: 'tenzies', title: 'Tenzies', tagline: 'Roll ten dice until they all match',
    categories: ['dice'], accent: '#4aa8ff', ink: DARK, players: 1, tags: 'dice roll luck',
    boards: [
      { id: 'time', label: 'Best time', unit: 'time', better: 'low' },
      { id: 'rolls', label: 'Fewest rolls', unit: 'roll', better: 'low' },
      STREAK,
    ],
    how: ['Tap dice to hold them, then roll the rest.', 'Win by holding ten of the same number.', 'Blitz gives you 45 seconds. Classic lets you take your time.'],
    keys: 'Space to roll, Tab and Enter to hold',
    component: lazy(() => import('../games/tenzies/Tenzies')),
  },
  {
    id: 'tictactoe', title: 'Tic Tac Toe', tagline: 'Three in a row against the computer',
    categories: ['board'], accent: '#ff6a4d', ink: DARK, players: 1, tags: 'noughts crosses xo ai',
    boards: [{ ...STREAK }],
    how: ['Line up three marks in any direction.', 'You and the computer take turns going first.', 'Unbeatable never makes a mistake, so a draw there is worth bragging about.'],
    keys: 'Arrow keys to move, Enter to place',
    component: TicTacToe,
  },
  {
    id: 'connect4', title: 'Connect Four', tagline: 'Drop discs and out-think the computer',
    categories: ['board'], accent: '#2f6bff', ink: WHITE, players: 1, tags: 'four in a row ai',
    boards: [{ id: 'moves', label: 'Quickest win', unit: 'move', better: 'low', variants: LEVELS, initial: 'medium' }, STREAK],
    how: ['Drop a disc into any column.', 'Connect four across, down or diagonally.', 'Hard looks several moves ahead. Watch your diagonals.'],
    keys: '1 to 7 to drop a disc',
    component: Connect4,
  },
  {
    id: 'rps', title: 'Rock Paper Scissors', tagline: 'First to five against the computer',
    categories: ['dice'], accent: '#ffcb2e', ink: DARK, players: 1, tags: 'roshambo hands chance',
    boards: [{ id: 'margin', label: 'Biggest match win', unit: 'points', better: 'high' }, STREAK],
    how: ['Rock beats scissors, scissors beats paper, paper beats rock.', 'Tied throws don’t count.', 'First to five points takes the match.'],
    keys: 'R, P or S',
    component: lazy(() => import('../games/rps/Rps')),
  },
  {
    id: 'memory', title: 'Memory Match', tagline: 'Find every pair of Playbox lids',
    categories: ['puzzle'], accent: '#ff6fae', ink: DARK, players: 1, tags: 'pairs cards concentration',
    boards: [
      { id: 'moves', label: 'Fewest moves', unit: 'move', better: 'low', variants: LEVELS },
      { id: 'time', label: 'Fastest time', unit: 'time', better: 'low', variants: LEVELS },
      STREAK,
    ],
    how: ['Turn over two cards per move.', 'Matching pairs stay face up.', 'Clear the table before you run out of moves.'],
    keys: 'Arrow keys to move, Enter to flip',
    component: lazy(() => import('../games/memory/Memory')),
  },
  {
    id: 'snake', title: 'Snake', tagline: 'Eat, grow, and don’t bite yourself',
    categories: ['arcade'], accent: '#a6d63a', ink: DARK, players: 1, tags: 'retro nokia',
    boards: [{ id: 'score', label: 'High score', unit: 'points', better: 'high', variants: options('Slow', 'Normal', 'Fast'), initial: 'normal' }, STREAK],
    how: ['Steer into the fruit to grow.', 'Hitting a wall or your own tail ends the run.', 'Medals at 10, 20 and 35. Any medal counts as a win.'],
    keys: 'Arrows or WASD to steer, P to pause',
    component: lazy(() => import('../games/snake/Snake')),
  },
  {
    id: '2048', title: '2048', tagline: 'Slide, merge, and keep doubling',
    categories: ['puzzle'], accent: '#ff9d2e', ink: DARK, players: 1, tags: 'numbers tiles merge',
    boards: [
      { id: 'score', label: 'High score', unit: 'points', better: 'high' },
      { id: 'tile', label: 'Best tile', unit: 'points', better: 'high' },
      STREAK,
    ],
    how: ['Swipe to slide every tile at once.', 'Equal tiles merge and double.', 'Reach 2048 to win. You can bank the win or push on.'],
    keys: 'Arrows or WASD to slide',
    component: lazy(() => import('../games/twenty48/Twenty48')),
  },
  {
    id: 'minesweeper', title: 'Minesweeper', tagline: 'Clear the field, trust the numbers',
    categories: ['puzzle'], accent: '#93a9c6', ink: DARK, players: 1, tags: 'mines flags bombs',
    boards: [{ id: 'time', label: 'Fastest clear', unit: 'time', better: 'low', variants: LEVELS }, STREAK],
    how: ['A number tells you how many mines touch that square.', 'Press and hold, right-click, or switch to flag mode to mark a mine.', 'Tap a satisfied number to open its neighbours. Your first tap is always safe.'],
    keys: 'Arrows to move, Enter to open, F to flag',
    component: lazy(() => import('../games/minesweeper/Minesweeper')),
  },
  {
    id: 'sudoku', title: 'Sudoku', tagline: 'A new puzzle every time, one solution each',
    categories: ['puzzle'], accent: '#19b8a6', ink: DARK, players: 1, tags: 'numbers logic grid',
    boards: [{ id: 'time', label: 'Fastest solve', unit: 'time', better: 'low', variants: LEVELS }, STREAK],
    how: ['Fill every row, column and box with 1 to 9.', 'Use notes to pencil in candidates.', 'Three mistakes and the puzzle is lost.'],
    keys: 'Arrows to move, 1 to 9 to fill, N for notes, Backspace to erase',
    component: lazy(() => import('../games/sudoku/Sudoku')),
  },
  {
    id: 'hangman', title: 'Hangman', tagline: 'Six wrong letters is one too many',
    categories: ['word'], accent: '#d3a676', ink: DARK, players: 1, tags: 'letters guess words',
    boards: [{ id: 'lives', label: 'Most lives left', unit: 'points', better: 'high' }, STREAK],
    how: ['Pick a category and guess the word letter by letter.', 'Each miss adds a stroke to the drawing.', 'Solve it before the sixth stroke.'],
    keys: 'Type letters to guess',
    component: lazy(() => import('../games/hangman/Hangman')),
  },
  {
    id: 'reaction', title: 'Reaction Time', tagline: 'How fast can you tap when it turns green?',
    categories: ['arcade'], accent: '#ff5f57', ink: DARK, players: 1, tags: 'reflex speed test',
    boards: [
      { id: 'average', label: 'Best average', unit: 'ms', better: 'low' },
      { id: 'single', label: 'Fastest tap', unit: 'ms', better: 'low' },
      STREAK,
    ],
    how: ['Wait for green, then tap as fast as you can.', 'Tap early and that try starts over.', 'Your rank comes from the average of five tries. Under 350 ms counts as a win.'],
    keys: 'Space or Enter to tap',
    component: lazy(() => import('../games/reaction/Reaction')),
  },
  {
    id: 'aim', title: 'Aim Trainer', tagline: 'Thirty seconds, as many targets as you can',
    categories: ['arcade'], accent: '#ff4f7b', ink: DARK, players: 1, tags: 'click targets mouse accuracy',
    boards: [{ id: 'score', label: 'High score', unit: 'points', better: 'high', variants: [{ value: 'normal', label: 'Normal' }, { value: 'tiny', label: 'Tiny' }] }, STREAK],
    how: ['Hit each target as it appears.', 'A miss costs you one point.', 'Medals at 20, 32 and 45. Any medal counts as a win.'],
    component: lazy(() => import('../games/aim/Aim')),
  },
  {
    id: 'simon', title: 'Simon Says', tagline: 'Watch the lights, repeat the pattern',
    categories: ['puzzle', 'arcade'], accent: '#b07bff', ink: DARK, players: 1, tags: 'memory sequence lights sound',
    boards: [{ id: 'level', label: 'Highest level', unit: 'level', better: 'high' }, STREAK],
    how: ['Watch the pads light up, then repeat the order.', 'Each level adds one more step and plays a little faster.', 'Medals at 6, 10 and 15 levels. Any medal counts as a win.'],
    keys: '1 to 4 for the pads',
    component: lazy(() => import('../games/simon/Simon')),
  },
  {
    id: 'breakout', title: 'Brick Breaker', tagline: 'Four walls of bricks, three lives',
    categories: ['arcade'], accent: '#1cb9dd', ink: DARK, players: 1, tags: 'breakout paddle ball arkanoid',
    boards: [{ id: 'score', label: 'High score', unit: 'points', better: 'high' }, STREAK],
    how: ['Drag to move the paddle and keep the ball up.', 'The edge of the paddle sends the ball off at a sharper angle.', 'Catch falling capsules for a wider paddle. Clear four levels to win.'],
    keys: 'Left and right to move, Space to launch, P to pause',
    component: lazy(() => import('../games/breakout/Breakout')),
  },
  {
    id: 'flappy', title: 'Flappy Box', tagline: 'One tap keeps the box in the air',
    categories: ['arcade'], accent: '#6fd3ff', ink: DARK, players: 1, tags: 'flappy bird one tap fly',
    boards: [{ id: 'score', label: 'High score', unit: 'points', better: 'high' }, STREAK],
    how: ['Tap to flap. Let go to fall.', 'Slip through the gaps without touching anything.', 'Medals at 5, 15 and 30. Any medal counts as a win.'],
    keys: 'Space or Up to flap',
    component: lazy(() => import('../games/flappy/Flappy')),
  },
  {
    id: 'quiz', title: 'Quiz Box', tagline: 'Ten questions, fifteen seconds each',
    categories: ['word', 'puzzle'], accent: '#ffd95c', ink: DARK, players: 1, tags: 'trivia questions knowledge',
    boards: [{ id: 'score', label: 'High score', unit: 'points', better: 'high' }, STREAK],
    how: ['Pick a category and answer ten questions.', 'Faster answers earn more points.', 'Get six right to win.'],
    keys: '1 to 4 to answer',
    component: lazy(() => import('../games/quiz/Quiz')),
  },
  {
    id: 'tictactoe-duo', title: 'Tic Tac Toe Duo', tagline: 'X against O, with a friend or the computer',
    categories: ['multiplayer', 'board'], accent: '#ff8d76', ink: DARK, players: 2, tags: 'two player noughts crosses computer ai',
    boards: [{ id: 'time', label: 'Fastest win', unit: 'time', better: 'low', variants: withFriends(TICTACTOE_LEVELS) }],
    how: ['Take turns on one device, or switch to Vs computer.', 'Three in a row wins the round.', 'The starting player swaps every round.'],
    keys: 'Arrow keys to move, Enter to place',
    component: TicTacToe,
  },
  {
    id: 'connect4-duo', title: 'Connect Four Duo', tagline: 'One rack of discs, a friend or the computer',
    categories: ['multiplayer', 'board'], accent: '#7ea2ff', ink: DARK, players: 2, tags: 'two player four in a row computer ai',
    boards: [{ id: 'moves', label: 'Quickest win', unit: 'move', better: 'low', variants: withFriends(LEVELS) }],
    how: ['Take turns dropping discs, or switch to Vs computer.', 'Four in a line wins the round.', 'The starting player swaps every round.'],
    keys: '1 to 7 to drop a disc',
    component: Connect4,
  },
  {
    id: 'rps-duo', title: 'Rock Paper Scissors Duo', tagline: 'Hidden picks, one big reveal',
    categories: ['multiplayer', 'dice'], accent: '#ffb020', ink: DARK, players: 2, tags: 'two player roshambo computer ai',
    boards: [{ id: 'margin', label: 'Biggest match win', unit: 'points', better: 'high', variants: withFriends([{ value: 'computer', label: 'Computer' }]) }],
    how: ['Each player has their own side of the screen. Pick in any order while the other looks away.', 'Picks stay hidden until both are locked in.', 'First to three takes the match, or first to five against the computer.'],
    keys: 'Player 1 uses A, S, D. Player 2 uses J, K, L',
    component: lazy(() => import('../games/rps/RpsDuo')),
  },
  {
    id: 'dots', title: 'Dots and Boxes', tagline: 'Close a box, claim it, go again',
    categories: ['multiplayer', 'board'], accent: '#4ed6b0', ink: DARK, players: 2, tags: 'two player lines squares computer ai',
    boards: [{ id: 'boxes', label: 'Most boxes', unit: 'box', better: 'high', variants: [{ value: '3', label: '3 × 3' }, { value: '4', label: '4 × 4' }, { value: '5', label: '5 × 5' }], initial: '4' }],
    how: ['Take turns drawing a line between two dots, against a friend or the computer.', 'Close the fourth side of a box to claim it and move again.', 'Most boxes at the end wins.'],
    keys: 'Tab to a line, Enter to draw it',
    component: lazy(() => import('../games/dots/Dots')),
  },
  {
    id: 'battleship', title: 'Battleship', tagline: 'Hide your fleet, hunt theirs',
    categories: ['multiplayer', 'board'], accent: '#2f6fa8', ink: WHITE, players: 2, tags: 'two player ships sink sea computer ai',
    boards: [{ id: 'shots', label: 'Fewest shots to win', unit: 'shot', better: 'low', variants: withFriends(LEVELS) }],
    how: ['Place five ships. With a friend, pass the device so they can place theirs.', 'Call shots at the hidden grid. A hit gives you another shot.', 'Sink all five ships to win.'],
    keys: 'Arrow keys to aim, Enter to fire, R to rotate',
    component: lazy(() => import('../games/battleship/Battleship')),
  },
  {
    id: 'chess', title: 'Chess', tagline: 'The full rules, with a friend or the computer',
    categories: ['multiplayer', 'board'], accent: '#a3bf6b', ink: DARK, players: 2, tags: 'two player checkmate king queen clock computer ai',
    boards: [{ id: 'moves', label: 'Quickest checkmate', unit: 'move', better: 'low', variants: withFriends(LEVELS) }],
    how: ['Tap a piece to see where it can go, then tap a square.', 'Castling, en passant, promotion and every draw rule are built in.', 'Choose a clock before the first move, or play untimed.'],
    keys: 'Arrow keys to move, Enter to select',
    component: lazy(() => import('../games/chess/Chess')),
  },
  {
    id: 'meme', title: 'Meme Generator', tagline: 'Your picture, your punchline',
    categories: ['creative'], accent: '#ff7bd0', ink: DARK, players: 1, tags: 'image caption text funny',
    boards: [],
    how: ['Pick a picture or upload your own.', 'Write a top and bottom line, then style them.', 'Download the result. Uploads never leave your device.'],
    component: lazy(() => import('../games/meme/Meme')),
  },
  {
    id: 'draw', title: 'Drawing Canvas', tagline: 'A blank page and a box of pens',
    categories: ['creative'], accent: '#ffb08f', ink: DARK, players: 1, tags: 'paint sketch art brush',
    boards: [],
    how: ['Pick a colour and a brush, then draw.', 'Undo and redo as much as you like.', 'Download your drawing as a PNG.'],
    keys: 'Z to undo, Y to redo',
    component: lazy(() => import('../games/draw/Draw')),
  },
]

const byId = new Map<string, GameDef>(GAMES.map((game) => [game.id, game]))

export const findGame = (id: string | undefined): GameDef | undefined => byId.get(id ?? '')
export const getGame = (id: GameId): GameDef => byId.get(id)!
