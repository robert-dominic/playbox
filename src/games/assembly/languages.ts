export interface Language {
  name: string
  background: string
  color: string
}

/** Lost from left to right. Assembly is always last. */
export const LANGUAGES: readonly Language[] = [
  { name: 'HTML', background: '#e2680f', color: '#15171f' },
  { name: 'CSS', background: '#328af1', color: '#15171f' },
  { name: 'JavaScript', background: '#f4eb13', color: '#15171f' },
  { name: 'React', background: '#2ed3e9', color: '#15171f' },
  { name: 'TypeScript', background: '#4aa3dd', color: '#15171f' },
  { name: 'Node.js', background: '#7fbb58', color: '#15171f' },
  { name: 'Python', background: '#ffd742', color: '#15171f' },
  { name: 'Ruby', background: '#c22626', color: '#ffffff' },
  { name: 'Assembly', background: '#2d519f', color: '#ffffff' },
]

const FAREWELLS = [
  'Farewell, *', 'Adios, *', 'R.I.P., *', 'We’ll miss you, *', 'Oh no, not *!', '* bites the dust', 'Gone but not forgotten, *',
  'The end of * as we know it', 'Off into the sunset, *', '*, it’s been real', '*, your watch has ended', '* has left the building',
]

export const farewell = (language: string, turn: number) => FAREWELLS[turn % FAREWELLS.length].replace('*', language)
