import { useEffect } from 'react'
import { useRoute } from './lib/router'
import { useSave } from './lib/store'
import { GamePage } from './platform/GamePage'
import { challengeFor } from './platform/daily'
import { dayKey } from './lib/date'
import { findGame } from './platform/games'
import { DailyPage } from './pages/Daily'
import { Hub } from './pages/Hub'
import { Missing } from './pages/Missing'
import { Profile } from './pages/Profile'
import { Settings } from './pages/Settings'
import { Avatar } from './ui/Avatar'
import { Icon, type IconName } from './ui/Icon'
import { Logo } from './ui/Logo'
import { Toasts } from './ui/Toasts'
import { UpdatePrompt } from './ui/UpdatePrompt'

const TABS: readonly { page: string; label: string; icon: IconName }[] = [
  { page: 'hub', label: 'Games', icon: 'home' },
  { page: 'daily', label: 'Daily', icon: 'calendar' },
  { page: 'profile', label: 'Profile', icon: 'user' },
  { page: 'settings', label: 'Settings', icon: 'sliders' },
]

const PAGES = { hub: Hub, daily: DailyPage, profile: Profile, settings: Settings } as const

const isPage = (page: string): page is keyof typeof PAGES => page in PAGES

export default function App() {
  const route = useRoute()
  const avatar = useSave((save) => save.profile.avatar)
  const playing = route.page === 'play' ? findGame(route.id) : route.page === 'challenge' ? findGame(challengeFor(dayKey()).game) : undefined

  const title = playing?.title ?? TABS.find((tab) => tab.page === route.page && tab.page !== 'hub')?.label
  useEffect(() => {
    document.title = title ? `${title} · Playbox` : 'Playbox'
  }, [title])

  if (playing) {
    return (
      <>
        <GamePage key={`${route.page}/${playing.id}`} game={playing} daily={route.page === 'challenge'} />
        <Toasts />
        <UpdatePrompt />
      </>
    )
  }

  const Page = isPage(route.page) ? PAGES[route.page] : Missing
  return (
    <>
      <a className="skip" href="#main" onClick={(event) => {
        event.preventDefault()
        document.getElementById('main')?.focus()
      }}>Skip to content</a>
      <header className="top">
        <a href="#/" className="top__logo" aria-label="Playbox home"><Logo /></a>
        <nav className="tabs" aria-label="Main">
          {TABS.map((tab) => (
            <a key={tab.page} href={tab.page === 'hub' ? '#/' : `#/${tab.page}`} aria-current={route.page === tab.page ? 'page' : undefined}>
              {tab.page === 'profile' ? <Avatar index={avatar} size={24} /> : <Icon name={tab.icon} />}
              <span>{tab.label}</span>
            </a>
          ))}
        </nav>
      </header>
      <main id="main" tabIndex={-1} className="page"><Page /></main>
      <Toasts />
      <UpdatePrompt />
    </>
  )
}
