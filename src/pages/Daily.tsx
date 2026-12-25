import { useEffect, useState } from 'react'
import { dayKey, dayNumber, keyFromNumber, msUntilTomorrow } from '../lib/date'
import { useSave } from '../lib/store'
import { Cover } from '../platform/Cover'
import { challengeFor, currentStreak, longestStreak } from '../platform/daily'
import { getGame } from '../platform/games'
import { Hud, Stat } from '../ui/controls'
import { Icon } from '../ui/Icon'

const WEEKS = 5

function Countdown() {
  const [ms, setMs] = useState(msUntilTomorrow)
  useEffect(() => {
    const id = setInterval(() => setMs(msUntilTomorrow()), 1000)
    return () => clearInterval(id)
  }, [])
  const total = Math.floor(ms / 1000)
  const pad = (n: number) => String(n).padStart(2, '0')
  return <>{pad(Math.floor(total / 3600))}:{pad(Math.floor(total / 60) % 60)}:{pad(total % 60)}</>
}

export function DailyPage() {
  const done = useSave((save) => save.daily)
  const today = dayKey()
  const challenge = challengeFor(today)
  const game = getGame(challenge.game)
  const complete = today in done

  const number = dayNumber(today)
  const weekday = new Date(number * 86_400_000).getUTCDay()
  const first = number - weekday - (WEEKS - 1) * 7
  const days = Array.from({ length: WEEKS * 7 }, (_, i) => keyFromNumber(first + i))

  return (
    <div className="narrow">
      <h1>Daily challenge</h1>
      <section className="today" style={{ '--accent': game.accent, '--on-accent': game.ink } as React.CSSProperties}>
        <Cover id={game.id} />
        <div className="today__text">
          <h2>{game.title}</h2>
          <p>{challenge.goal}</p>
          {complete ? (
            <p className="today__done"><Icon name="check" size={20} /> Complete</p>
          ) : (
            <a className="btn btn--accent" href="#/challenge"><Icon name="play" size={18} filled /> Play today’s challenge</a>
          )}
        </div>
      </section>
      <Hud>
        <Stat label="Current streak" value={currentStreak(done, today)} />
        <Stat label="Longest streak" value={longestStreak(done)} />
        <Stat label="Completed" value={Object.keys(done).length} />
        <Stat label="Next one in" value={<Countdown />} />
      </Hud>
      <section>
        <h2>Last five weeks</h2>
        <ol className="calendar">
          {days.map((key) => {
            const date = new Date(`${key}T12:00:00`)
            const label = `${date.toLocaleDateString(undefined, { month: 'long', day: 'numeric' })}: ${key in done ? `completed ${getGame(done[key]).title}` : 'not completed'}`
            return (
              <li key={key} className={key in done ? 'is-done' : key === today ? 'is-today' : dayNumber(key) > number ? 'is-future' : ''}>
                {key in done && <Cover id={done[key]} />}
                <span aria-hidden="true">{date.getDate()}</span>
                <span className="sr-only">{label}</span>
              </li>
            )
          })}
        </ol>
      </section>
    </div>
  )
}
