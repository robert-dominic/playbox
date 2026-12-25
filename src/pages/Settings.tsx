import { useState } from 'react'
import { isInstalled, useInstall } from '../lib/install'
import { applyPreferences } from '../lib/motion'
import { play } from '../lib/sound'
import { resetSave, setSettings, useSave, type Save } from '../lib/store'
import { Button, Segmented } from '../ui/controls'
import { Dialog } from '../ui/Dialog'
import { showToast } from '../ui/toast'

export function Settings() {
  const settings = useSave((save) => save.settings)
  const [confirming, setConfirming] = useState(false)
  const install = useInstall()

  const change = (patch: Partial<Save['settings']>) => {
    setSettings(patch)
    applyPreferences()
  }

  return (
    <div className="narrow">
      <h1>Settings</h1>
      <ul className="settings">
        <li>
          <div><h2>Theme</h2><p>Follow your device, or pick one.</p></div>
          <Segmented label="Theme" value={settings.theme} onChange={(theme) => change({ theme: theme as Save['settings']['theme'] })}
            options={[{ value: 'system', label: 'Device' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]} />
        </li>
        <li>
          <div><h2>Sound</h2><p>Small effects for moves, wins and misses.</p></div>
          <Segmented label="Sound" value={settings.sound ? 'on' : 'off'} options={[{ value: 'off', label: 'Off' }, { value: 'on', label: 'On' }]}
            onChange={(value) => {
              change({ sound: value === 'on' })
              play('good')
            }} />
        </li>
        <li>
          <div><h2>Motion</h2><p>Reduced turns off movement, confetti and page transitions. Your device setting always counts.</p></div>
          <Segmented label="Motion" value={settings.motion} onChange={(motion) => change({ motion: motion as Save['settings']['motion'] })}
            options={[{ value: 'system', label: 'Device' }, { value: 'reduced', label: 'Reduced' }]} />
        </li>
        <li>
          <div>
            <h2>Install</h2>
            <p>{isInstalled() ? 'Playbox is installed. Every game works offline.' : install ? 'Add Playbox to your device and play offline.' : 'Use “Install app” or “Add to Home Screen” in your browser’s menu.'}</p>
          </div>
          {install && <Button variant="solid" icon="download" onClick={install}>Install</Button>}
        </li>
        <li>
          <div><h2>Your data</h2><p>Scores, streaks and badges are stored only in this browser.</p></div>
          <Button icon="trash" onClick={() => setConfirming(true)}>Reset everything</Button>
        </li>
      </ul>
      {confirming && (
        <Dialog label="Reset everything" onClose={() => setConfirming(false)}>
          <h2>Reset everything?</h2>
          <p>This deletes your profile, scores, streaks and badges. It can’t be undone.</p>
          <div className="result__actions">
            <Button variant="solid" onClick={() => {
              resetSave()
              applyPreferences()
              setConfirming(false)
              showToast({ title: 'Playbox has been reset' })
            }}>Delete my data</Button>
            <Button onClick={() => setConfirming(false)} autoFocus>Keep it</Button>
          </div>
        </Dialog>
      )}
    </div>
  )
}
