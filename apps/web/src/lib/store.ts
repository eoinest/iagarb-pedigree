import { buildPedigree, parseKinTrackCsv, type Pedigree, type Rabbit } from '@pedigree/iagarb'
import { useCallback, useMemo, useState } from 'react'

const CSV_KEY = 'iagarb:csv'
const SELECTED_KEY = 'iagarb:selected'
const editKey = (id: string) => `iagarb:edit:${id}`

interface Herd {
  /** Changes on every load so per-rabbit state remounts. */
  version: number
  fileName: string
  csv: string
  rabbits: Rabbit[]
}

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

function write(key: string, value: unknown) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // storage full or disabled: edits just won't persist
  }
}

function clearEdits() {
  for (const key of Object.keys(localStorage))
    if (key.startsWith('iagarb:edit:')) localStorage.removeItem(key)
}

function initialHerd(): { herd: Herd | null; selectedId: string | null } {
  const saved = read<{ fileName: string; csv: string }>(CSV_KEY)
  if (!saved) return { herd: null, selectedId: null }
  try {
    const rabbits = parseKinTrackCsv(saved.csv)
    const sel = read<string>(SELECTED_KEY)
    return {
      herd: { ...saved, rabbits, version: 0 },
      selectedId: sel && rabbits.some((r) => r.id === sel) ? sel : (rabbits[0]?.id ?? null),
    }
  } catch {
    write(CSV_KEY, null)
    return { herd: null, selectedId: null }
  }
}

/** Client-only: the route renders with ssr: false, so localStorage is available. */
export function useHerd() {
  const [initial] = useState(initialHerd)
  const [herd, setHerd] = useState<Herd | null>(initial.herd)
  const [error, setError] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(initial.selectedId)

  const load = useCallback(async (file: File) => {
    setError(null)
    try {
      const csv = await file.text()
      const rabbits = parseKinTrackCsv(csv)
      if (!rabbits.length) throw new Error('No rabbits found in this file')
      clearEdits()
      write(CSV_KEY, { fileName: file.name, csv })
      setHerd((h) => ({ version: (h?.version ?? 0) + 1, fileName: file.name, csv, rabbits }))
      setSelectedId(rabbits[0]!.id)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not read file')
    }
  }, [])

  const select = useCallback((id: string) => {
    setSelectedId(id)
    write(SELECTED_KEY, id)
  }, [])

  const clear = useCallback(() => {
    clearEdits()
    write(CSV_KEY, null)
    write(SELECTED_KEY, null)
    setHerd(null)
    setSelectedId(null)
  }, [])

  return { herd, error, setError, selectedId, select, load, clear }
}

/** The pedigree for one rabbit: CSV-derived base plus any persisted edits. */
export function usePedigree(rabbits: Rabbit[], id: string) {
  const base = useMemo(() => buildPedigree(rabbits, id), [rabbits, id])
  // Callers remount per rabbit (key), so reading stored edits once is enough.
  const [value, setValue] = useState<Pedigree>(() => read<Pedigree>(editKey(id)) ?? base)

  const update = useCallback(
    (next: Pedigree) => {
      setValue(next)
      write(editKey(id), next)
    },
    [id],
  )

  const reset = useCallback(() => {
    write(editKey(id), null)
    setValue(base)
  }, [base, id])

  const dirty = useMemo(() => JSON.stringify(value) !== JSON.stringify(base), [value, base])

  return { base, value, update, reset, dirty }
}
