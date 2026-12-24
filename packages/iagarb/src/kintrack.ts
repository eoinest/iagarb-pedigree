import { parseCsv } from './csv'
import { POINT_KEYS, type Points, type Rabbit } from './types'

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ')

/**
 * KinTrack exports repeat some headers ("Breeder" appears up to three times, "Colour" and
 * "color" both exist). For a given set of header aliases, return the first non-empty value.
 */
function makeGetter(header: string[]) {
  const index = new Map<string, number[]>()
  header.forEach((h, i) => {
    const k = norm(h)
    index.set(k, [...(index.get(k) ?? []), i])
  })
  return (row: string[], ...aliases: string[]) => {
    for (const a of aliases) {
      for (const i of index.get(norm(a)) ?? []) {
        const v = row[i]?.trim()
        if (v && v !== '...') return v
      }
    }
    return ''
  }
}

const POINT_HEADERS: Record<keyof Points, string> = {
  w: 'Points W',
  b: 'Points B',
  d: 'Points D',
  e: 'Points E',
  t: 'Points T',
  f: 'Points F',
  c: 'Points C',
  total: 'Total',
}

export function parseKinTrackCsv(text: string): Rabbit[] {
  const [header, ...rows] = parseCsv(text)
  if (!header) return []
  const get = makeGetter(header)

  if (!header.some((h) => norm(h) === 'name')) {
    throw new Error('Not a KinTrack export: missing "Name" column')
  }

  return rows
    .map((row, i): Rabbit => {
      const sex = norm(get(row, 'Sex', 'gender'))
      const points = Object.fromEntries(
        POINT_KEYS.map((k) => [k, get(row, POINT_HEADERS[k])]),
      ) as Points
      return {
        id: get(row, 'Id') || `row-${i + 1}`,
        name: get(row, 'Name'),
        callName: get(row, 'Call Name'),
        color: get(row, 'Colour', 'color'),
        breed: get(row, 'Breed'),
        sex:
          sex.startsWith('m') || sex === 'buck'
            ? 'male'
            : sex.startsWith('f') || sex === 'doe'
              ? 'female'
              : '',
        dob: get(row, 'Dob', 'date of birth'),
        tattoo: get(row, 'Registration', 'Microchip'),
        breeder: get(row, 'Breeder'),
        owner: get(row, 'Owner'),
        address: get(row, 'address'),
        sireId: get(row, 'Fatherid'),
        damId: get(row, 'Motherid'),
        sireName: get(row, 'Father'),
        damName: get(row, 'Mother'),
        gwAw: get(row, 'GW/AW'),
        points,
      }
    })
    .filter((r) => r.name)
}
