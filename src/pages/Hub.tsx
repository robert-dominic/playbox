import { useEffect, useMemo, useRef } from 'react'
import { dayKey, dayNumber, keyFromNumber } from '../lib/date'
import { useKeptState } from '../lib/hooks'
import { useInstall } from '../lib/install'
import { useSave } from '../lib/store'
import { Cover } from '../platform/Cover'
import { challengeFor, currentStreak, featuredFor } from '../platform/daily'
import { GameTile } from '../platform/GameTile'
import { GAMES, getGame } from '../platform/games'
import { CATEGORIES, type Category, type GameDef, type GameId } from '../platform/types'
import { Button } from '../ui/controls'
import { Icon } from '../ui/Icon'

type Filter = Category | 'all'

const searchText = new Map(
  GAMES.map((game) => {
    const labels = CATEGORIES.filter((c) => game.categories.includes(c.id)).map((c) => c.label)
    return [game.id, [game.title, game.tagline, game.tags, ...labels].join(' ').toLowerCase()] as const
  }),
)

function matches(game: GameDef, query: string, filter: Filter) {
  if (filter !== 'all' && !game.categories.includes(filter)) return false
  const text = searchText.get(game.id) ?? ''
  return query.toLowerCase().split(/\s+/).every((word) => text.includes(word))
}

function Shelf({ title, ids }: { title: string; ids: readonly GameId[] }) {
  if (!ids.length) return null
  return (
    <section className="shelf" aria-label={title}>
      <h2>{title}</h2>
      <div className="shelf__row">{ids.map((id) => <GameTile key={id} game={getGame(id)} compact />)}</div>
    </section>
  )
}

function Featured({ game }: { game: GameDef }) {
  return (
    <a className="featured" href={`#/play/${game.id}`} data-game={game.id} style={{ '--accent': game.accent, '--on-accent': game.ink } as React.CSSProperties}>
      <Cover id={game.id} />
      <span className="featured__text">
        <span className="featured__label">Game of the day</span>
        <strong>{game.title}</strong>
        <span>{game.tagline}</span>
        <span className="featured__cta"><Icon name="play" size={18} filled /> Play</span>
      </span>
    </a>
  )
}

function DailyCard({ today }: { today: string }) {
  const done = useSave((save) => save.daily)
  const challenge = challengeFor(today)
  const game = getGame(challenge.game)
  const complete = today in done
  const streak = currentStreak(done, today)
  const week = Array.from({ length: 7 }, (_, i) => keyFromNumber(dayNumber(today) - 6 + i))
  return (
    <a className="daily-card" href={complete ? '#/daily' : '#/challenge'}>
      <span className="daily-card__head">
        <Cover id={game.id} />
        <span>
          <span className="daily-card__label">Daily challenge</span>
          <strong>{game.title}</strong>
        </span>
      </span>
      <span className="daily-card__goal">{complete ? 'Done for today. A new one arrives at midnight.' : challenge.goal}</span>
      <span className="daily-card__week">
        <span className="dots" aria-hidden="true">
          {week.map((key) => <i key={key} className={key in done ? 'is-done' : key === today ? 'is-today' : ''} />)}
        </span>
        <span>{streak ? `${streak}-day streak` : 'Start a streak'}</span>
      </span>
    </a>
  )
}

export function Hub() {
  const [query, setQuery] = useKeptState('hub/query', '')
  const [filter, setFilter] = useKeptState<Filter>('hub/filter', 'all')
  const recent = useSave((save) => save.recent)
  const favourites = useSave((save) => save.favourites)
  const install = useInstall()
  const today = dayKey()
  const trimmed = query.trim()
  const results = useMemo(() => GAMES.filter((game) => matches(game, trimmed, filter)), [trimmed, filter])

  // Coming back with a filter on, its chip may be off the side of the row.
  const chips = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const row = chips.current
    const chip = row?.querySelector('[aria-pressed="true"]')
    if (row && chip) row.scrollLeft += chip.getBoundingClientRect().right - row.getBoundingClientRect().right + 16
  }, [])

  return (
    <>
      <h1 className="sr-only">Playbox games</h1>
      <div className="search">
        <Icon name="search" />
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={`Search ${GAMES.length} games`} aria-label="Search games" />
      </div>

      {!trimmed && (
        <>
          <div className="hero">
            <Featured game={featuredFor(today)} />
            <DailyCard today={today} />
          </div>
          <Shelf title="Recently played" ids={recent} />
          <Shelf title="Favourites" ids={favourites} />
        </>
      )}

      <section aria-label="Library">
        <div className="library__head">
          <h2>{trimmed ? `Results for “${trimmed}”` : 'All games'}</h2>
          {install && !trimmed && <Button icon="download" onClick={install}>Install Playbox</Button>}
        </div>
        <div ref={chips} className="chips" role="group" aria-label="Filter by category">
          {[{ id: 'all' as const, label: 'All' }, ...CATEGORIES].map((category) => (
            <button key={category.id} type="button" aria-pressed={filter === category.id} onClick={() => setFilter(category.id)}>
              {category.label}
            </button>
          ))}
        </div>
        <p className="sr-only" role="status">{results.length} games shown</p>
        {results.length ? (
          <div className="library">{results.map((game) => <GameTile key={game.id} game={game} />)}</div>
        ) : (
          <div className="empty">
            <p>No game matches that. Try a shorter word or another category.</p>
            <Button onClick={() => { setQuery(''); setFilter('all') }}>Show all games</Button>
          </div>
        )}
      </section>
    </>
  )
}
