import {
  ANCESTOR_SLOTS,
  emptyAncestor,
  emptyPoints,
  type Ancestor,
  type Pedigree,
  type Rabbit,
} from './types'

/** "2026-07-16" -> "07/16/2026"; anything else passes through. */
export function formatDate(value: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value)
  return m ? `${m[2]}/${m[3]}/${m[1]}` : value
}

export function formatGender(sex: Rabbit['sex']): string {
  return sex === 'male' ? 'Buck' : sex === 'female' ? 'Doe' : ''
}

export function createLookup(rabbits: Rabbit[]) {
  const byId = new Map(rabbits.map((r) => [r.id, r]))
  const byName = new Map(rabbits.map((r) => [r.name.trim().toLowerCase(), r]))
  return {
    byId,
    find(id: string, name: string): Rabbit | undefined {
      return (id && byId.get(id)) || (name ? byName.get(name.trim().toLowerCase()) : undefined)
    },
  }
}

function toAncestor(r: Rabbit | undefined, fallbackName = ''): Ancestor {
  if (!r) return { ...emptyAncestor(), name: fallbackName }
  return {
    name: r.name,
    tattoo: r.tattoo,
    breeder: r.breeder,
    gwAw: r.gwAw,
    points: { ...r.points },
  }
}

type Lookup = ReturnType<typeof createLookup>

/**
 * Walk sire/dam links from `root`, which sits at slot `prefix` ('' = the subject).
 * Returns every slot key under that prefix ("S", "SD", "DDS"...).
 */
function resolveSlots(lookup: Lookup, root: Rabbit, prefix = '') {
  const resolved = new Map<string, { rabbit?: Rabbit; name: string }>([
    [prefix, { rabbit: root, name: root.name }],
  ])
  for (const { key } of ANCESTOR_SLOTS) {
    if (key.length <= prefix.length || !key.startsWith(prefix)) continue
    const parent = resolved.get(key.slice(0, -1))?.rabbit
    const isSire = key.endsWith('S')
    const id = parent ? (isSire ? parent.sireId : parent.damId) : ''
    const name = parent ? (isSire ? parent.sireName : parent.damName) : ''
    resolved.set(key, { rabbit: lookup.find(id, name), name })
  }
  return resolved
}

/**
 * Put `rabbitId` in ancestor slot `index` and refill every slot above it from the herd.
 * Returns a new pedigree; the input is not modified.
 */
export function setAncestor(
  pedigree: Pedigree,
  rabbits: Rabbit[],
  index: number,
  rabbitId: string,
): Pedigree {
  const lookup = createLookup(rabbits)
  const root = lookup.byId.get(rabbitId)
  const slot = ANCESTOR_SLOTS[index]
  if (!root || !slot) return pedigree
  const resolved = resolveSlots(lookup, root, slot.key)
  return {
    ...pedigree,
    ancestors: pedigree.ancestors.map((a, i) => {
      const r = resolved.get(ANCESTOR_SLOTS[i]!.key)
      return r ? toAncestor(r.rabbit, r.name) : a
    }),
  }
}

/** Build a three-generation IAGARB pedigree for `rabbitId` from a KinTrack herd. */
export function buildPedigree(rabbits: Rabbit[], rabbitId: string): Pedigree {
  const lookup = createLookup(rabbits)
  const subject = lookup.byId.get(rabbitId)
  if (!subject) throw new Error(`Rabbit ${rabbitId} not found`)

  const resolved = resolveSlots(lookup, subject)

  return {
    secretary: '',
    rabbit: {
      name: subject.name,
      color: subject.color,
      tattoo: subject.tattoo,
      gender: formatGender(subject.sex),
      dob: formatDate(subject.dob),
      breeder: subject.breeder,
      address: subject.address,
      signature: '',
    },
    ancestors: ANCESTOR_SLOTS.map(({ key }) => {
      const slot = resolved.get(key)
      return toAncestor(slot?.rabbit, slot?.name)
    }),
    judging: {
      evaluationDate: '',
      ageAtJudging: '',
      shearingDate: '',
      judge: '',
      location: '',
      comments: '',
    },
    results: { ...emptyPoints(), ...subject.points },
    wool: {
      crimp: '',
      crimpDistribution: '',
      colorSaturation: '',
      gw: ['', '', '', ''],
      aw: ['', '', '', ''],
      weightAfterShearing: '',
      performance: subject.gwAw,
    },
  }
}
