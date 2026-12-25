import { useRegisterSW } from 'virtual:pwa-register/react'
import { Button } from './controls'

const HOUR = 3_600_000

export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (registration) setInterval(() => navigator.onLine && void registration.update(), HOUR)
    },
  })
  if (!needRefresh) return null
  return (
    <div className="update" role="alert">
      <p><strong>A new version of Playbox is ready.</strong> Your scores stay put.</p>
      <Button variant="solid" onClick={() => void updateServiceWorker(true)}>Update now</Button>
      <Button onClick={() => setNeedRefresh(false)}>Later</Button>
    </div>
  )
}
