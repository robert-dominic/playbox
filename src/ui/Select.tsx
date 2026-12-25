import clsx from 'clsx'
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { play } from '../lib/sound'
import type { Option } from '../platform/types'
import { Icon } from './Icon'

interface SelectProps {
  label: string
  options: readonly Option[]
  value: string
  onChange: (value: string) => void
}

/** A dropdown in the app's own style. Follows the ARIA select-only combobox pattern. */
export function Select({ label, options, value, onChange }: SelectProps) {
  const id = useId()
  const listRef = useRef<HTMLUListElement>(null)
  const selected = Math.max(0, options.findIndex((option) => option.value === value))
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(selected)

  useEffect(() => {
    if (open) listRef.current?.children[active]?.scrollIntoView({ block: 'nearest' })
  }, [open, active])

  const show = () => {
    setActive(selected)
    setOpen(true)
  }
  const choose = (index: number) => {
    setOpen(false)
    if (index === selected) return
    play('tap')
    onChange(options[index].value)
  }

  const onKeyDown = (event: KeyboardEvent) => {
    const { key } = event
    if (event.ctrlKey || event.metaKey || event.altKey) return
    if (key === 'Tab') return setOpen(false)
    if (!open) {
      if (!['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(key)) return
      show()
    } else if (key === 'ArrowDown') setActive(Math.min(active + 1, options.length - 1))
    else if (key === 'ArrowUp') setActive(Math.max(active - 1, 0))
    else if (key === 'Home') setActive(0)
    else if (key === 'End') setActive(options.length - 1)
    else if (key === 'Enter' || key === ' ') choose(active)
    else if (key === 'Escape') setOpen(false)
    else if (key.length === 1) {
      // Jump to the next option starting with that letter, wrapping around.
      const order = options.map((_, i) => (active + 1 + i) % options.length)
      const match = order.find((i) => options[i].label.toLowerCase().startsWith(key.toLowerCase()))
      if (match !== undefined) setActive(match)
    }
    // The game underneath listens for keys too, and these weren't meant for it.
    event.preventDefault()
    event.stopPropagation()
  }

  return (
    <div className="select">
      <span id={`${id}-label`}>{label}</span>
      <div className="select__box">
        <div className="select__trigger" role="combobox" tabIndex={0} aria-haspopup="listbox" aria-expanded={open}
          aria-controls={`${id}-list`} aria-labelledby={`${id}-label`}
          aria-activedescendant={open ? `${id}-${active}` : undefined}
          onClick={() => (open ? setOpen(false) : show())} onKeyDown={onKeyDown} onBlur={() => setOpen(false)}>
          {options[selected].label}
          <Icon name="chevron" size={18} />
        </div>
        <ul ref={listRef} id={`${id}-list`} className="select__list" role="listbox" aria-labelledby={`${id}-label`} hidden={!open}
          onMouseDown={(event) => event.preventDefault()}>
          {options.map((option, index) => (
            <li key={option.value} id={`${id}-${index}`} role="option" aria-selected={index === selected}
              className={clsx(index === active && 'is-active')}
              onPointerMove={() => setActive(index)} onClick={() => choose(index)}>
              {option.label}
              {index === selected && <Icon name="check" size={18} />}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
