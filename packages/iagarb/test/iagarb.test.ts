import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  ANCESTOR_SLOTS,
  buildPedigree,
  parseCsv,
  parseKinTrackCsv,
  renderPedigreePdf,
  setAncestor,
} from '../src'

const csv = readFileSync(new URL('./fixture.csv', import.meta.url), 'utf8')
const template = readFileSync(
  new URL('../../../apps/web/public/iagarb-template.pdf', import.meta.url),
)

describe('parseCsv', () => {
  it('handles quotes, escaped quotes, CRLF and BOM', () => {
    expect(parseCsv('\uFEFFa,"b ""x"", y"\r\n1,2\r\n')).toEqual([
      ['a', 'b "x", y'],
      ['1', '2'],
    ])
  })
})

describe('parseKinTrackCsv', () => {
  const rabbits = parseKinTrackCsv(csv)
  it('reads every animal', () => expect(rabbits).toHaveLength(6))
  it('takes the first non-empty duplicate "Breeder" column and skips "..."', () => {
    expect(rabbits[0]?.breeder).toBe('Test Breeder')
  })
  it('maps fields', () => {
    expect(rabbits[0]).toMatchObject({
      tattoo: 'AB1 1.1.1',
      sex: 'male',
      sireId: '2',
      damId: '3',
      points: { w: '9', total: '88' },
    })
  })
  it('rejects non-KinTrack files', () => {
    expect(() => parseKinTrackCsv('foo,bar\n1,2')).toThrow()
  })
})

describe('buildPedigree', () => {
  const p = buildPedigree(parseKinTrackCsv(csv), '1')
  const at = (key: string) => p.ancestors[ANCESTOR_SLOTS.findIndex((s) => s.key === key)]

  it('fills the subject', () => {
    expect(p.rabbit).toMatchObject({ name: 'Meadow Kit', gender: 'Buck', dob: '07/16/2026' })
  })
  it('walks three generations by id', () => {
    expect(at('S')?.name).toBe('Meadow Oak')
    expect(at('D')?.name).toBe('Meadow Fern')
    expect(at('SS')?.name).toBe('Meadow Elm')
    expect(at('SD')?.name).toBe('Hill Juno')
    expect(at('DS')?.name).toBe('Meadow Oak')
    expect(at('DD')?.name).toBe('Meadow Ivy')
    expect(at('DSD')?.name).toBe('Hill Juno')
    expect(at('DDS')?.name).toBe('Meadow Elm')
    expect(at('S')?.gwAw).toBe('1.2/1.1')
  })
  it('keeps names of animals not in the herd', () => {
    expect(at('SDS')?.name).toBe('Unlisted Sire')
    expect(at('SDS')?.tattoo).toBe('')
  })
})

describe('renderPedigreePdf', () => {
  it('produces a one-page PDF', async () => {
    const p = buildPedigree(parseKinTrackCsv(csv), '1')
    p.judging.comments = 'A long comment '.repeat(30)
    const bytes = await renderPedigreePdf(p, template)
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe('%PDF-')
  })
})

describe('setAncestor', () => {
  it('replaces a slot and cascades its lineage', () => {
    const rabbits = parseKinTrackCsv(csv)
    const p = buildPedigree(rabbits, '1')
    const next = setAncestor(p, rabbits, 1, '5') // Dam -> Hill Juno
    expect(next.ancestors[1]?.name).toBe('Hill Juno')
    expect(next.ancestors[4]?.name).toBe('Unlisted Sire') // D. Sire
    expect(next.ancestors[5]?.name).toBe('') // D. Dam
    expect(next.ancestors[0]?.name).toBe('Meadow Oak') // sire side untouched
    expect(p.ancestors[1]?.name).toBe('Meadow Fern') // input not mutated
  })
})
