import { useEffect, useState, type MouseEvent } from 'react'
import { flushSync } from 'react-dom'
import { isReducedMotion } from './motion'

export interface Route {
  page: string
  id?: string
}

/** Hash routes work on any static host, in any subfolder, and offline. */
function parse(): Route {
  const [page = '', id] = location.hash.replace(/^#\/?/, '').split('/')
  return { page: page || 'hub', id }
}

const pathOf = (route: Route) => `${route.page}/${route.id ?? ''}`
const isGame = (route: Route) => route.page === 'play' || route.page === 'challenge'

/** The game tile someone left a page through, and how far down the screen it was. */
interface Doorway {
  game: string
  section: string | null
  top: number
}

const sectionOf = (link: Element) => link.closest('section')?.getAttribute('aria-label') ?? null
const findDoorway = ({ game, section }: Doorway) =>
  [...document.querySelectorAll<HTMLElement>(`a[data-game="${game}"]`)].find((link) => sectionOf(link) === section)

const scrollPositions = new Map<string, number>()
const doorways = new Map<string, Doorway>()

let clicked: { doorway: Doorway; cover: HTMLElement | null } | null = null
document.addEventListener(
  'click',
  (event) => {
    const link = event.target instanceof Element ? event.target.closest<HTMLElement>('a[data-game]') : null
    clicked = link && {
      doorway: { game: link.dataset.game!, section: sectionOf(link), top: link.getBoundingClientRect().top },
      cover: link.querySelector<HTMLElement>('.cover'),
    }
  },
  true,
)

/** How many Playbox pages sit behind this one in the browser's history. */
const depth = () => (history.state as { depth?: number } | null)?.depth
const setDepth = (value: number) => history.replaceState({ depth: value }, '')

/** For back links: returns to the page someone came from, or follows the link if there isn't one. */
export function goBack(event: MouseEvent) {
  if (!depth() || event.ctrlKey || event.metaKey || event.shiftKey) return
  event.preventDefault()
  history.back()
}

/** Puts the page back where it was, with the tile that was tapped in the same spot. */
function restorePosition(route: Route): HTMLElement | undefined {
  const path = pathOf(route)
  window.scrollTo(0, isGame(route) ? 0 : (scrollPositions.get(path) ?? 0))
  const doorway = isGame(route) ? undefined : doorways.get(path)
  const link = doorway && findDoorway(doorway)
  if (link) {
    // Shelves above may have grown since, "Recently played" above all.
    window.scrollBy(0, link.getBoundingClientRect().top - doorway.top)
    link.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
  return link
}

/**
 * Tracks the current route. Where supported, the tapped box lid morphs into the
 * game header, and back onto the shelf again on the way out.
 */
export function useRoute(): Route {
  const [route, setRoute] = useState(parse)

  useEffect(() => {
    let current = parse()
    let currentDepth = depth() ?? 0
    setDepth(currentDepth)
    const previousRestoration = history.scrollRestoration
    history.scrollRestoration = 'manual'

    const rememberScroll = () => scrollPositions.set(pathOf(current), window.scrollY)

    const onChange = () => {
      const previous = current
      const next = parse()
      const through = clicked
      clicked = null
      current = next
      // Only a new entry has no depth yet. Going back or forward finds the old one.
      currentDepth = depth() ?? currentDepth + 1
      setDepth(currentDepth)
      if (through) doorways.set(pathOf(previous), through.doorway)
      else doorways.delete(pathOf(previous))

      let returnedTo: HTMLElement | undefined
      const swap = () => {
        flushSync(() => setRoute(next))
        returnedTo = restorePosition(next)
        const target = returnedTo ?? document.getElementById('main')
        target?.focus({ preventScroll: true })
      }

      if (!document.startViewTransition || isReducedMotion()) return swap()

      let shared: HTMLElement | null = null
      if (isGame(next) && !isGame(previous)) {
        shared = through?.cover ?? null
        shared?.style.setProperty('view-transition-name', 'cover')
      }
      const transition = document.startViewTransition(() => {
        shared?.style.removeProperty('view-transition-name')
        swap()
        if (isGame(previous) && !isGame(next)) {
          shared = returnedTo?.querySelector<HTMLElement>('.cover') ?? null
          shared?.style.setProperty('view-transition-name', 'cover')
        }
      })
      // A newer navigation can skip this one, which is fine.
      transition.ready.catch(() => undefined)
      void transition.finished.finally(() => shared?.style.removeProperty('view-transition-name'))
    }

    window.addEventListener('hashchange', onChange)
    window.addEventListener('scroll', rememberScroll, { passive: true })
    return () => {
      history.scrollRestoration = previousRestoration
      window.removeEventListener('hashchange', onChange)
      window.removeEventListener('scroll', rememberScroll)
    }
  }, [])

  return route
}
