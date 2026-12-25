# Playbox

26 mini games in one box. Playbox is a fast, installable web app for quick games, on your own, against the computer, or with a friend on the same device. There are no accounts, ads or servers. Everything runs in the browser and works offline.

**[Play it now](https://theplaybox.vercel.app/)**

![The Playbox hub](public/screenshots/hub-wide.png)

| Hub | Game | Two players | Result |
| --- | --- | --- | --- |
| ![Hub on a phone](public/screenshots/hub-mobile.png) | ![Sudoku on a phone](public/screenshots/game-mobile.png) | ![Rock Paper Scissors for two on a phone](public/screenshots/duo-mobile.png) | ![A finished round](public/screenshots/result-mobile.png) |

## Games

| Category | Games |
| --- | --- |
| Word | Assembly Endgame, Wordbox (daily five-letter word), Hangman, Quiz Box |
| Dice and Chance | Tenzies, Rock Paper Scissors |
| Board and Strategy | Tic Tac Toe (easy, medium, unbeatable), Connect Four (easy, medium, hard) |
| Arcade | Snake, Reaction Time, Aim Trainer, Brick Breaker, Flappy Box |
| Puzzle | Memory Match, 2048, Minesweeper, Sudoku, Simon Says |
| Multiplayer, with a friend or the computer | Tic Tac Toe Duo, Connect Four Duo, Rock Paper Scissors Duo, Dots and Boxes, Battleship, Chess |
| Creative | Meme Generator, Drawing Canvas |

### Playing together

Every multiplayer game has a **Two players** and a **Vs computer** mode, and scores for the two are kept apart. The computer has three levels in every one except Rock Paper Scissors, which is pure chance.

Two players share one screen. The active player is always highlighted, and the device only needs to change hands behind a cover screen once: while each side hides its fleet in Battleship.

Chess has full legal-move validation, including castling, en passant, promotion, stalemate, threefold repetition, the fifty-move rule and insufficient material, with optional clocks. You can play the computer as white or black.

## Features

- **Hub:** search, category filters, a game of the day, recently played and favourites.
- **Daily challenge:** one seeded challenge a day, the same for everyone, rotating through 14 games with streaks and a calendar.
- **Computer opponents:** alpha-beta search for Chess and Connect Four, perfect play for Tic Tac Toe, solved endgames for Dots and Boxes, and probability maps for Battleship. All of it runs on the device.
- **Leaderboards:** your top five per game, split by difficulty where it matters.
- **Profile:** name, avatar, totals, streaks and 22 achievements.
- **Works offline:** every game is cached on the first visit. Updates ask before they reload.
- **Settings:** light, dark or device theme, sound effects (off by default) and reduced motion.
- **Accessible:** full keyboard play for most games, visible focus, screen reader labels and live announcements.

All progress is saved in this browser's local storage. Clearing site data erases it.

## Tech stack

React 19, TypeScript, Vite, `vite-plugin-pwa` (Workbox) and Vitest. Styling is plain CSS with custom properties. Arcade games draw to canvas, sound is synthesised with Web Audio, and all artwork is inline SVG. The only other runtime dependencies are `clsx` and two self-hosted fonts.

## Run locally

Needs Node 20.19 or newer.

```bash
git clone https://github.com/robert-dominic/assembly-endgame-ts.git
cd assembly-endgame-ts
npm install
npm run dev       # development server
npm test          # unit tests
npm run lint
npm run build     # type-check and build to dist/
npm run preview   # serve the build, including the service worker
```

The service worker only runs in the production build, so use `npm run build && npm run preview` to try installing or playing offline.

## Project structure

```
src/
  lib/        storage, router, sound, timers, seeded random numbers
  platform/   game registry, shared game shell, daily, achievements, leaderboards, cover art
  pages/      hub, daily, profile, settings
  ui/         buttons, dialogs, keyboard grid, on-screen keyboard, canvas stage
  games/      one folder per game: interface, rules in logic.ts and tests beside them
  styles/     design tokens, platform and game styles
public/       app icons and screenshots
```

To add a game, create a component that calls `finish()` from `useGame()` when a round ends, then add its id to `platform/types.ts`, an entry to `platform/games.ts` and a cover to `platform/Cover.tsx`. A game for two also gets its opponent choice from `useOpponent()` and `<OpponentPicker>`. Restarting, results, scores, stats and favourites come from the shell.

## Deployment

`npm run build` produces a static site in `dist/` that runs on Netlify, Vercel, Cloudflare Pages, GitHub Pages or any file host.

- The canonical and social preview tags in `index.html` hold the live address. Update them if you host it elsewhere.
- Asset paths are relative and routes use the URL hash, so subfolders work and no rewrite rules are needed.
- Installing and offline play need HTTPS (`localhost` is exempt).
- Serve `sw.js` and `index.html` with `Cache-Control: no-cache` so updates arrive promptly. Files in `assets/` are hashed and can be cached forever.

## Credits

Wordbox's guess list is derived from the [SCOWL](http://wordlist.aspell.net/) word lists. Fonts are Unbounded and Onest, both under the SIL Open Font License.

## License

[MIT](LICENSE) © Robert Dominic
