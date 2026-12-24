import type { Rabbit } from '@pedigree/iagarb'
import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { Dropzone, WindowDrop, useFilePicker } from '~/components/Dropzone'
import { Help } from '~/components/Help'
import { RabbitPicker } from '~/components/RabbitPicker'
import { Sheet } from '~/components/Sheet'
import { Download, Undo, Upload, X } from '~/lib/icons'
import { downloadPedigreePdf } from '~/lib/pdf'
import { useHerd, usePedigree } from '~/lib/store'

export const Route = createFileRoute('/')({ ssr: false, component: Home })

function Home() {
  const herd = useHerd()

  return (
    <>
      {herd.herd && herd.selectedId ? (
        <Workspace
          key={`${herd.herd.version}:${herd.selectedId}`}
          rabbits={herd.herd.rabbits}
          selectedId={herd.selectedId}
          onSelect={herd.select}
          onFile={herd.load}
          onClear={herd.clear}
        />
      ) : (
        <main className="relative grid min-h-dvh place-items-center p-6">
          <Help className="absolute top-5 right-5 z-10" />
          <Dropzone onFile={herd.load} />
        </main>
      )}
      {herd.error && <Toast message={herd.error} onClose={() => herd.setError(null)} />}
    </>
  )
}

function Workspace({
  rabbits,
  selectedId,
  onSelect,
  onFile,
  onClear,
}: {
  rabbits: Rabbit[]
  selectedId: string
  onSelect: (id: string) => void
  onFile: (f: File) => void
  onClear: () => void
}) {
  const ped = usePedigree(rabbits, selectedId)
  const picker = useFilePicker(onFile)
  const [busy, setBusy] = useState(false)

  const exportPdf = async () => {
    setBusy(true)
    try {
      await downloadPedigreePdf(ped.value)
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 's') {
        e.preventDefault()
        void exportPdf()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <div className="min-h-dvh">
      <WindowDrop onFile={onFile} />
      {picker.input}
      <header className="sticky top-0 z-20 border-b border-neutral-100 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4 md:px-6">
          <RabbitPicker rabbits={rabbits} value={selectedId} onChange={onSelect} />
          <div className="ml-auto flex items-center gap-1">
            {ped.dirty && (
              <IconButton label="Revert edits" onClick={ped.reset}>
                <Undo />
              </IconButton>
            )}
            <IconButton label="Load another CSV" onClick={picker.open}>
              <Upload />
            </IconButton>
            <IconButton label="Close CSV" onClick={onClear}>
              <X />
            </IconButton>
            <Help />
            <button
              type="button"
              onClick={exportPdf}
              disabled={busy}
              className="ml-2 flex h-10 items-center gap-2 rounded-full bg-neutral-900 pr-5 pl-4 text-sm font-medium text-white transition hover:bg-neutral-700 active:scale-[0.97] disabled:opacity-60"
            >
              <Download />
              PDF
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-10 md:px-6 md:py-14">
        <Sheet value={ped.value} base={ped.base} rabbits={rabbits} onChange={ped.update} />
      </main>
    </div>
  )
}

function IconButton({
  label,
  onClick,
  children,
}: {
  label: string
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="grid size-9 place-items-center rounded-full text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-900"
    >
      {children}
    </button>
  )
}

function Toast({ message, onClose }: { message: string; onClose: () => void }) {
  useEffect(() => {
    const t = setTimeout(onClose, 4000)
    return () => clearTimeout(t)
  }, [onClose])
  return (
    <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-neutral-900 px-5 py-2.5 text-sm text-white shadow-lg">
      {message}
    </div>
  )
}
