import clsx from 'clsx'

interface WordSlotsProps {
  word: string
  guessed: ReadonlySet<string>
  /** Show the letters that were never found. */
  reveal: boolean
}

export function WordSlots({ word, guessed, reveal }: WordSlotsProps) {
  const spoken = [...word].map((letter) => (guessed.has(letter) || reveal ? letter : 'blank')).join(' ')
  return (
    <div className="slots" role="img" aria-label={`Word: ${spoken}`} style={{ '--count': word.length } as React.CSSProperties}>
      {[...word].map((letter, i) => {
        const found = guessed.has(letter)
        return (
          <span key={i} className={clsx('slot', found && 'is-found', reveal && !found && 'is-missed')}>
            {(found || reveal) && <b>{letter}</b>}
          </span>
        )
      })}
    </div>
  )
}
