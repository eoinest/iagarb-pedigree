import { useEffect, useRef, useState } from 'react'
import { Help as HelpIcon } from '~/lib/icons'

export const EXPORT_STEPS: string[] = [
  'Open your herd in Kintraks',
  'Show All Records',
  'Export → text / CSV',
  'Drop the .csv here',
]

export function Help({ className = '' }: { className?: string }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={ref} className={className || 'relative'}>
      <button
        type="button"
        aria-label="How to export a CSV from Kintraks"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="grid size-9 place-items-center rounded-full text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-900 aria-expanded:bg-neutral-100 aria-expanded:text-neutral-900"
      >
        <HelpIcon width={18} height={18} />
      </button>
      {open && (
        <div className="absolute top-11 right-0 z-30 w-72 origin-top-right animate-[pop_.12s_ease-out] rounded-2xl border border-neutral-200 bg-white p-5 shadow-xl shadow-neutral-900/5">
          <div className="mb-3 text-xs font-medium tracking-wide text-neutral-400 uppercase">
            Kintraks → CSV
          </div>
          <ol className="space-y-2.5 text-sm text-neutral-700">
            {EXPORT_STEPS.map((step, i) => (
              <li key={step} className="flex gap-3">
                <span className="grid size-5 shrink-0 place-items-center rounded-full bg-neutral-900 text-[11px] font-medium text-white">
                  {i + 1}
                </span>
                <span className="leading-5">{step}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  )
}
