import { describe, expect, it } from 'vitest'
import { keyStates, score, shareGrid } from './logic'

describe('wordbox', () => {
  it('handles repeated letters', () => {
    expect(score('allay', 'llama')).toEqual(['present', 'correct', 'present', 'present', 'wrong'])
    expect(score('speed', 'abide')).toEqual(['wrong', 'wrong', 'present', 'wrong', 'present'])
    expect(keyStates(['speed'], 'abide').e).toBe('present')
  })
  it('builds a share grid', () => {
    expect(shareGrid('Wordbox', ['crane'], 'crane')).toBe('Wordbox 1/6\n\n🟩🟩🟩🟩🟩')
  })
})
