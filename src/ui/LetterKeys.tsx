import clsx from 'clsx'
import { useKeys } from '../lib/hooks'
import { Icon } from './Icon'

export type LetterState = 'correct' | 'present' | 'wrong'

const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm']

interface LetterKeysProps {
  states: Partial<Record<string, LetterState>>
  onLetter: (letter: string) => void
  onEnter?: () => void
  onDelete?: () => void
  /** Letters already used can't be pressed again. */
  once?: boolean
  disabled?: boolean
}

/** On-screen keyboard that also listens to the real one. */
export function LetterKeys({ states, onLetter, onEnter, onDelete, once, disabled }: LetterKeysProps) {
  const isUsed = (letter: string) => Boolean(once && states[letter])

  useKeys((key, event) => {
    if (disabled) return
    if (/^[a-z]$/.test(key)) {
      if (!isUsed(key)) onLetter(key)
    } else if (key === 'Enter' && onEnter) {
      event.preventDefault()
      onEnter()
    } else if (key === 'Backspace') onDelete?.()
  })

  return (
    <div className="keys" role="group" aria-label="Keyboard">
      {ROWS.map((row, i) => (
        <div key={row} className="keys__row">
          {i === 2 && onEnter && <button type="button" className="key key--wide" disabled={disabled} onClick={onEnter}>Enter</button>}
          {[...row].map((letter) => (
            <button key={letter} type="button" className={clsx('key', states[letter] && `is-${states[letter]}`)}
              disabled={disabled || isUsed(letter)} onClick={() => onLetter(letter)}
              aria-label={states[letter] ? `${letter}, ${states[letter]}` : letter}>
              {letter}
            </button>
          ))}
          {i === 2 && onDelete && (
            <button type="button" className="key key--wide" disabled={disabled} onClick={onDelete} aria-label="Delete"><Icon name="backspace" /></button>
          )}
        </div>
      ))}
    </div>
  )
}
