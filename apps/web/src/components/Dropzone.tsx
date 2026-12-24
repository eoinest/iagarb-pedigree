import { useEffect, useRef, useState } from 'react'
import { Upload } from '~/lib/icons'

export function useFilePicker(onFile: (f: File) => void) {
  const input = useRef<HTMLInputElement>(null)
  const el = (
    <input
      ref={input}
      type="file"
      accept=".csv,text/csv"
      hidden
      onChange={(e) => {
        const f = e.target.files?.[0]
        if (f) onFile(f)
        e.target.value = ''
      }}
    />
  )
  return { open: () => input.current?.click(), input: el }
}

export function Dropzone({ onFile }: { onFile: (f: File) => void }) {
  const [over, setOver] = useState(false)
  const picker = useFilePicker(onFile)

  return (
    <button
      type="button"
      onClick={picker.open}
      onDragOver={(e) => {
        e.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setOver(false)
        const f = e.dataTransfer.files[0]
        if (f) onFile(f)
      }}
      data-over={over || undefined}
      className="group flex aspect-[4/3] w-full max-w-xl flex-col items-center justify-center gap-5 rounded-[2rem] border-2 border-dashed border-neutral-200 transition duration-200 hover:border-neutral-400 hover:bg-neutral-50 focus-visible:border-neutral-900 focus-visible:outline-none data-over:scale-[1.01] data-over:border-neutral-900 data-over:bg-neutral-50"
    >
      {picker.input}
      <span className="grid size-16 place-items-center rounded-2xl bg-neutral-900 text-white transition duration-200 group-hover:-translate-y-0.5 group-data-over:-translate-y-1">
        <Upload width={26} height={26} />
      </span>
      <span className="font-mono text-lg text-neutral-900">.csv</span>
    </button>
  )
}

/** Full-window drop target shown while dragging a file over the workspace. */
export function WindowDrop({ onFile }: { onFile: (f: File) => void }) {
  const [over, setOver] = useState(false)
  useEffect(() => {
    const show = (e: DragEvent) => e.dataTransfer?.types.includes('Files') && setOver(true)
    window.addEventListener('dragenter', show)
    return () => window.removeEventListener('dragenter', show)
  }, [])
  return (
    <div
      className="fixed inset-0 z-40"
      style={{ pointerEvents: over ? 'auto' : 'none' }}
      onDragOver={(e) => e.preventDefault()}
      onDragLeave={(e) => e.relatedTarget === null && setOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setOver(false)
        const f = e.dataTransfer.files[0]
        if (f) onFile(f)
      }}
    >
      {over && (
        <div className="grid size-full place-items-center bg-white/80 backdrop-blur-sm">
          <div className="grid size-24 place-items-center rounded-3xl bg-neutral-900 text-white">
            <Upload width={36} height={36} />
          </div>
        </div>
      )}
    </div>
  )
}
