import { useEffect, useRef } from 'react'
import { Badge } from './Badge'
import { dismissToast, useToasts } from './toast'

export function Toasts() {
  const toasts = useToasts()
  const ref = useRef<HTMLDivElement>(null)
  const newest = toasts.at(-1)?.id

  // As a popover it sits in the top layer. Reopening it lifts new toasts above any open dialog.
  useEffect(() => {
    if (ref.current?.matches(':popover-open')) ref.current.hidePopover()
    ref.current?.showPopover()
  }, [newest])

  return (
    <div ref={ref} popover="manual" className="toasts" role="status" aria-live="polite">
      {toasts.map((toast) => (
        <button key={toast.id} type="button" className="toast" onClick={() => dismissToast(toast.id)}>
          {toast.badge && <Badge {...toast.badge} size={40} />}
          <span>
            <strong>{toast.title}</strong>
            {toast.body && <small>{toast.body}</small>}
          </span>
        </button>
      ))}
    </div>
  )
}
