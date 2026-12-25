import clsx from 'clsx'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { play } from '../lib/sound'
import { useGame, useOpponent, useOption } from '../platform/context'
import type { Option } from '../platform/types'
import { Icon, type IconName } from './Icon'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'accent' | 'solid' | 'plain'
  icon?: IconName
  wide?: boolean
}

export function Button({ variant = 'plain', icon, wide, className, children, ...rest }: ButtonProps) {
  return (
    <button type="button" className={clsx('btn', `btn--${variant}`, wide && 'btn--wide', className)} {...rest}>
      {icon && <Icon name={icon} size={20} />}
      {children}
    </button>
  )
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: IconName
  label: string
  filled?: boolean
}

export function IconButton({ icon, label, filled, className, ...rest }: IconButtonProps) {
  return (
    <button type="button" className={clsx('icon-btn', className)} aria-label={label} title={label} {...rest}>
      <Icon name={icon} filled={filled} />
    </button>
  )
}

interface SegmentedProps {
  label: string
  options: readonly Option[]
  value: string
  onChange: (value: string) => void
}

export function Segmented({ label, options, value, onChange }: SegmentedProps) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map((option) => (
        <button key={option.value} type="button" aria-pressed={option.value === value}
          onClick={() => {
            if (option.value === value) return
            play('tap')
            onChange(option.value)
          }}>
          {option.label}
        </button>
      ))}
    </div>
  )
}

/** A remembered game choice. Dailies fix the choice, so it shows as plain text. */
export function OptionPicker({ name, label, options, fallback }: { name: string; label: string; options: readonly Option[]; fallback: string }) {
  const { value, set, locked } = useOption(name, fallback)
  if (locked) return null
  if (options.length > 4) {
    return (
      <label className="select">
        <span>{label}</span>
        <select value={value} onChange={(event) => set(event.target.value)}>
          {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      </label>
    )
  }
  return <Segmented label={label} options={options} value={value} onChange={set} />
}

const OPPONENTS: readonly Option[] = [{ value: 'friend', label: 'Two players' }, { value: 'computer', label: 'Vs computer' }]

/** Friend or computer in games for two, then how good the computer is if the game has levels. */
export function OpponentPicker({ levels }: { levels?: readonly Option[] }) {
  const { game } = useGame()
  const { computer } = useOpponent()
  return (
    <>
      {game.players === 2 && <OptionPicker name="opponent" label="Opponent" options={OPPONENTS} fallback="friend" />}
      {computer && levels && <OptionPicker name="difficulty" label="Difficulty" options={levels} fallback="medium" />}
    </>
  )
}

export function Hud({ children }: { children: ReactNode }) {
  return <dl className="hud">{children}</dl>
}

export function Stat({ label, value, alert }: { label: string; value: ReactNode; alert?: boolean }) {
  return (
    <div className={clsx('stat', alert && 'stat--alert')}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}

/** Whose turn it is, plus the running score between two sides. */
export function Versus({ names, scores, active, colors }: { names: [string, string]; scores: [number, number]; active: 0 | 1 | null; colors: [string, string] }) {
  return (
    <div className="versus">
      {[0, 1].map((side) => (
        <div key={side} className={clsx('versus__side', active === side && 'is-active', active !== null && active !== side && 'is-waiting')} style={{ '--side': colors[side] } as React.CSSProperties}>
          <span className="versus__chip" />
          <span className="versus__name">
            {names[side]}
            {active !== null && <small>{active !== side ? 'Waiting' : names[side] === 'Computer' ? 'Thinking' : 'Your turn'}</small>}
          </span>
          <strong>{scores[side]}</strong>
        </div>
      ))}
    </div>
  )
}

/** Announced to screen readers and shown under the board. */
export function Status({ children }: { children: ReactNode }) {
  return <p className="status" role="status">{children}</p>
}
