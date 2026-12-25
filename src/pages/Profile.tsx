import { setProfile, useSave } from '../lib/store'
import { play } from '../lib/sound'
import { ACHIEVEMENTS } from '../platform/achievements'
import { currentStreak } from '../platform/daily'
import { GameTile } from '../platform/GameTile'
import { GAMES } from '../platform/games'
import { Avatar } from '../ui/Avatar'
import { AVATARS } from '../ui/avatarArt'
import { Badge } from '../ui/Badge'
import { Hud, Stat } from '../ui/controls'

export function Profile() {
  const save = useSave((current) => current)
  const all = Object.values(save.stats)
  const plays = all.reduce((n, s) => n + s.plays, 0)
  const wins = all.reduce((n, s) => n + s.wins, 0)
  const bestStreak = Math.max(0, ...all.map((s) => s.bestStreak))
  const mostPlayed = GAMES.filter((g) => save.stats[g.id]?.plays)
    .sort((a, b) => save.stats[b.id]!.plays - save.stats[a.id]!.plays)
    .slice(0, 4)

  return (
    <div className="narrow">
      <h1 className="sr-only">Profile</h1>
      <section className="me">
        <Avatar index={save.profile.avatar} size={104} />
        <label>
          <span>Player name</span>
          <input value={save.profile.name} maxLength={20} onChange={(event) => setProfile({ name: event.target.value })}
            onBlur={(event) => !event.target.value.trim() && setProfile({ name: 'Player One' })} />
        </label>
      </section>
      <fieldset className="avatars">
        <legend>Avatar</legend>
        {AVATARS.map((avatar, i) => (
          <label key={avatar.name}>
            <input type="radio" name="avatar" className="sr-only" checked={save.profile.avatar === i}
              onChange={() => {
                play('pop')
                setProfile({ avatar: i })
              }} />
            <Avatar index={i} size={56} />
            <span className="sr-only">{avatar.name}</span>
          </label>
        ))}
      </fieldset>

      <Hud>
        <Stat label="Rounds played" value={plays} />
        <Stat label="Wins" value={wins} />
        <Stat label="Best win streak" value={bestStreak} />
        <Stat label="Daily streak" value={currentStreak(save.daily)} />
      </Hud>

      {mostPlayed.length > 0 && (
        <section>
          <h2>Most played</h2>
          <div className="shelf__row">{mostPlayed.map((game) => <GameTile key={game.id} game={game} />)}</div>
        </section>
      )}

      <section>
        <h2>Achievements <small>{Object.keys(save.achievements).length} of {ACHIEVEMENTS.length}</small></h2>
        <ul className="achievements">
          {ACHIEVEMENTS.map((achievement) => {
            const earned = achievement.id in save.achievements
            const [current, target] = achievement.progress(save)
            return (
              <li key={achievement.id} className={earned ? 'is-earned' : ''}>
                <Badge glyph={achievement.glyph} color={achievement.color} locked={!earned} />
                <div>
                  <strong>{achievement.title}</strong>
                  <p>{achievement.description}</p>
                  {earned ? <small>Unlocked {new Date(save.achievements[achievement.id]).toLocaleDateString()}</small> : target > 1 && (
                    <div className="meter">
                      <span><i style={{ transform: `scaleX(${Math.min(1, current / target)})` }} /></span>
                      <small>{Math.min(current, target)} / {target}</small>
                    </div>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
