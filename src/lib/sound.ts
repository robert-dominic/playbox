import { getSave } from './store'

type Note = [frequency: number, start: number, length: number]
type Wave = OscillatorType

const EFFECTS = {
  tap: ['triangle', 0.12, [[420, 0, 0.05]]],
  place: ['sine', 0.22, [[220, 0, 0.09], [330, 0.02, 0.07]]],
  flip: ['triangle', 0.12, [[520, 0, 0.04], [700, 0.03, 0.05]]],
  good: ['sine', 0.18, [[660, 0, 0.09], [880, 0.07, 0.12]]],
  bad: ['square', 0.05, [[180, 0, 0.12], [140, 0.08, 0.16]]],
  pop: ['sine', 0.2, [[740, 0, 0.05]]],
  boom: ['sawtooth', 0.1, [[90, 0, 0.3], [60, 0.05, 0.35]]],
  win: ['triangle', 0.18, [[523, 0, 0.14], [659, 0.11, 0.14], [784, 0.22, 0.14], [1047, 0.33, 0.32]]],
  lose: ['triangle', 0.15, [[392, 0, 0.18], [330, 0.16, 0.18], [262, 0.32, 0.35]]],
  unlock: ['sine', 0.16, [[784, 0, 0.1], [988, 0.09, 0.1], [1319, 0.18, 0.3]]],
} satisfies Record<string, [Wave, number, Note[]]>

export type Effect = keyof typeof EFFECTS

let context: AudioContext | null = null

function playNotes(wave: Wave, volume: number, notes: Note[]) {
  if (!getSave().settings.sound) return
  context ??= new AudioContext()
  if (context.state === 'suspended') void context.resume()
  for (const [frequency, start, length] of notes) {
    const at = context.currentTime + start
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.type = wave
    oscillator.frequency.value = frequency
    gain.gain.setValueAtTime(volume, at)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length)
    oscillator.connect(gain).connect(context.destination)
    oscillator.start(at)
    oscillator.stop(at + length)
  }
}

export function play(effect: Effect) {
  const [wave, volume, notes] = EFFECTS[effect] as [Wave, number, Note[]]
  playNotes(wave, volume, notes)
}

export const playTone = (frequency: number, seconds: number) => playNotes('triangle', 0.2, [[frequency, 0, seconds]])
