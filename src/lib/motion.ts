import { getSave } from './store'

const systemReduced = matchMedia('(prefers-reduced-motion: reduce)')
const systemDark = matchMedia('(prefers-color-scheme: dark)')

export const isReducedMotion = () => systemReduced.matches || getSave().settings.motion === 'reduced'

/** Mirrors theme and motion preferences onto <html>, where the stylesheets read them. */
export function applyPreferences() {
  const { theme } = getSave().settings
  const dark = theme === 'dark' || (theme === 'system' && systemDark.matches)
  const root = document.documentElement
  root.dataset.theme = dark ? 'dark' : 'light'
  root.dataset.motion = isReducedMotion() ? 'reduced' : 'full'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#15171f' : '#e8ebf1')
}

export function watchPreferences() {
  applyPreferences()
  systemReduced.addEventListener('change', applyPreferences)
  systemDark.addEventListener('change', applyPreferences)
}
