import type { Rabbit } from '@pedigree/iagarb'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Chevron, Search } from '~/lib/icons'

const sexGlyph = (s: Rabbit['sex']) => (s === 'male' ? '♂' : s === 'female' ? '♀' : '·')

export function RabbitPicker({
  rabbits,
  value,
  onChange,
}: {
  rabbits: Rabbit[]
  value: string
  onChange: (id: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const ref = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const current = rabbits.find((r) => r.id === value)

  const results = useMemo(() => {
    const needle = q.trim().toLowerCase()
    if (!needle) return rabbits
    return rabbits.filter((r) =>
      [r.name, r.callName, r.tattoo, r.color].some((f) => f.toLowerCase().includes(needle)),
    )
  }, [q, rabbits])

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  useEffect(() => {
    list.current?.children[active]?.scrollIntoView({ block: 'nearest' })
  }, [active])

  const choose = (r: Rabbit | undefined) => {
    if (!r) return
    onChange(r.id)
    setOpen(false)
  }

  return (
    <div ref={ref} className="relative min-w-0">
      <button
        type="button"
        onClick={() => {
          setQ('')
          setActive(
            Math.max(
              0,
              rabbits.findIndex((r) => r.id === value),
            ),
          )
          setOpen((o) => !o)
        }}
        className="group flex max-w-full items-center gap-2 rounded-xl px-3 py-2 text-left transition hover:bg-neutral-100"
      >
        <span className="text-neutral-400">{current && sexGlyph(current.sex)}</span>
        <span className="truncate text-lg font-semibold tracking-tight">{current?.name}</span>
        <Chevron className="shrink-0 text-neutral-400 transition group-hover:text-neutral-900" />
      </button>

      {open && (
        <div className="absolute top-12 left-0 z-30 w-[22rem] max-w-[calc(100vw-2rem)] animate-[pop_.12s_ease-out] overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-xl shadow-neutral-900/5">
          <label className="flex items-center gap-2 border-b border-neutral-100 px-4">
            <Search className="text-neutral-400" />
            <input
              autoFocus
              value={q}
              onChange={(e) => {
                setQ(e.target.value)
                setActive(0)
              }}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown') setActive((a) => Math.min(a + 1, results.length - 1))
                else if (e.key === 'ArrowUp') setActive((a) => Math.max(a - 1, 0))
                else if (e.key === 'Enter') choose(results[active])
                else if (e.key === 'Escape') setOpen(false)
                else return
                e.preventDefault()
              }}
              className="h-11 w-full bg-transparent text-sm outline-none placeholder:text-neutral-400"
              placeholder="Search"
            />
          </label>
          <ul ref={list} className="max-h-80 overflow-y-auto p-1.5">
            {results.map((r, i) => (
              <li key={r.id}>
                <button
                  type="button"
                  onMouseEnter={() => setActive(i)}
                  onClick={() => choose(r)}
                  data-active={i === active || undefined}
                  data-current={r.id === value || undefined}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm data-active:bg-neutral-100 data-current:font-semibold"
                >
                  <span className="w-3 text-neutral-400">{sexGlyph(r.sex)}</span>
                  <span className="flex-1 truncate">{r.name}</span>
                  <span className="font-mono text-xs text-neutral-400">{r.tattoo}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
