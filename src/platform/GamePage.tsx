import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { dayKey } from '../lib/date'
import { useTimeouts } from '../lib/hooks'
import { randomSeed } from '../lib/rng'
import { goBack } from '../lib/router'
import { play } from '../lib/sound'
import { markRecent, toggleFavourite, useSave } from '../lib/store'
import { Confetti } from '../ui/Confetti'
import { Button, IconButton } from '../ui/controls'
import { Icon } from '../ui/Icon'
import { showToast } from '../ui/toast'
import { GameContext, type GameContextValue } from './context'
import { Cover } from './Cover'
import { challengeFor, challengeSeed, meetsChallenge } from './daily'
import { GamePanel } from './GamePanel'
import { recordResult, type Recorded } from './progress'
import { ResultDialog } from './ResultDialog'
import type { GameDef, GameResult } from './types'

interface Finished {
  result: GameResult
  recorded: Recorded
}

const PARTY = ['#ffd23f', '#ff5f57', '#35c46f', '#2f6bff', '#ff6fae']

/** The frame every game runs in: header, round lifecycle, results, scores and help. */
export function GamePage({ game, daily }: { game: GameDef; daily: boolean }) {
  const [day] = useState(() => dayKey())
  const challenge = daily ? challengeFor(day) : null
  const [round, setRound] = useState(() => ({ id: 0, seed: daily ? challengeSeed(day, 0) : randomSeed() }))
  const [finished, setFinished] = useState<Finished | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [session] = useState(() => new Map<string, unknown>())
  const isFavourite = useSave((save) => save.favourites).includes(game.id)
  const finishedRound = useRef(-1)
  const currentRound = useRef(0)
  const later = useTimeouts()

  useEffect(() => markRecent(game.id), [game.id])

  const restart = useCallback(() => {
    const id = ++currentRound.current
    setFinished(null)
    setDialogOpen(false)
    setRound({ id, seed: daily ? challengeSeed(day, id) : randomSeed() })
  }, [daily, day])

  const finish = useCallback(
    (result: GameResult) => {
      const id = currentRound.current
      if (!result.silent && finishedRound.current === id) return
      finishedRound.current = id

      const met = challenge !== null && meetsChallenge(challenge, result)
      const recorded = recordResult(game, result, met ? day : null)
      later(() => {
        recorded.unlocked.forEach((a) => showToast({ title: a.title, body: a.description, badge: a }))
        if (recorded.unlocked.length) play('unlock')
      }, (result.delay ?? 700) + 500)
      if (result.silent) return

      later(() => {
        if (currentRound.current !== id) return
        setFinished({ result, recorded })
        setDialogOpen(true)
        play(result.outcome === 'lose' ? 'lose' : 'win')
      }, result.delay ?? 700)
    },
    [challenge, day, game, later],
  )

  const context = useMemo<GameContextValue>(
    () => ({ game, challenge, seed: round.seed, finish, restart, session }),
    [game, challenge, round.seed, finish, restart, session],
  )

  const Component = game.component
  const celebrate = finished && (finished.result.outcome === 'win' || finished.result.outcome === 'done')

  return (
    <main id="main" tabIndex={-1} className="play" style={{ '--accent': game.accent, '--on-accent': game.ink } as CSSProperties}>
      <header className="play__bar">
        <a href={daily ? '#/daily' : '#/'} className="icon-btn" aria-label="Back" onClick={goBack}><Icon name="back" /></a>
        <Cover id={game.id} className="play__cover" />
        <div className="play__title">
          <h1>{game.title}</h1>
          <p>{challenge ? `Daily challenge: ${challenge.goal}` : game.tagline}</p>
        </div>
        <IconButton icon="heart" filled={isFavourite} aria-pressed={isFavourite} className={isFavourite ? 'is-favourite' : ''}
          label={isFavourite ? 'Remove from favourites' : 'Add to favourites'}
          onClick={() => {
            play('pop')
            toggleFavourite(game.id)
          }} />
        {game.boards.length > 0 && <IconButton icon="restart" label="Restart" onClick={restart} />}
      </header>

      <div className="play__layout">
        <section className="play__game" aria-label={`${game.title} game`}>
          <GameContext value={context}>
            <Suspense fallback={<div className="play__loading" role="status">Opening the box…</div>}>
              <Component key={round.id} />
            </Suspense>
          </GameContext>
          {finished && !dialogOpen && (
            <Button variant="accent" icon="restart" onClick={restart} className="play__again">Play again</Button>
          )}
        </section>
        <GamePanel game={game} />
      </div>

      {finished && dialogOpen && (
        <ResultDialog game={game} result={finished.result} recorded={finished.recorded} daily={daily}
          onAgain={restart} onClose={() => setDialogOpen(false)} />
      )}
      {/* After the dialog, so it opens on top of it. */}
      {celebrate && <Confetti key={round.id} colors={PARTY} />}
    </main>
  )
}
