import { useEffect, useState } from 'react'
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

const scrollPositions = new Map<string, number>()
const pathOf = (route: Route) => `${route.page}/${route.id ?? ''}`

let clickedCover: HTMLElement | null = null
document.addEventListener(
  'click',
  (event) => {
    const link = event.target instanceof Element ? event.target.closest('a[data-game]') : null
    clickedCover = link?.querySelector<HTMLElement>('.cover') ?? null
  },
  true,
)

const coverOf = (id: string) => document.querySelector<HTMLElement>(`a[data-game="${id}"] .cover`)

/**
 * Tracks the current route. Where supported, the tapped box lid morphs into the
 * game header, and back onto the shelf again on the way out.
 */
export function useRoute(): Route {
  const [route, setRoute] = useState(parse)

  useEffect(() => {
    let current = parse()
    const previousRestoration = history.scrollRestoration
    history.scrollRestoration = 'manual'

    const rememberScroll = () => scrollPositions.set(pathOf(current), window.scrollY)

    const onChange = () => {
      const previous = current
      const next = parse()
      current = next
      const swap = () => {
        flushSync(() => setRoute(next))
        window.scrollTo(0, next.page === 'play' ? 0 : (scrollPositions.get(pathOf(next)) ?? 0))
        document.getElementById('main')?.focus({ preventScroll: true })
      }

      if (!document.startViewTransition || isReducedMotion()) return swap()

      let shared: HTMLElement | null = null
      if (next.page === 'play' && previous.page !== 'play') {
        shared = clickedCover
        shared?.style.setProperty('view-transition-name', 'cover')
      }
      const transition = document.startViewTransition(() => {
        shared?.style.removeProperty('view-transition-name')
        swap()
        if (previous.page === 'play' && next.page !== 'play' && previous.id) {
          shared = coverOf(previous.id)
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
