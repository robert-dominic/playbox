import type { ReactNode } from 'react'
import { Button } from './controls'

/** Covers the screen between players while there is a secret to protect. */
export function HandOver({ to, color, children, onReady }: { to: string; color: string; children: ReactNode; onReady: () => void }) {
  return (
    <div className="handover">
      <span className="handover__chip" style={{ background: color }} />
      <p className="handover__title">Pass to {to}</p>
      <p>{children}</p>
      <Button variant="accent" onClick={onReady} autoFocus>I’m {to}</Button>
    </div>
  )
}
