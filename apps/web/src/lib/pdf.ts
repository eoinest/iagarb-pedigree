import type { Pedigree } from '@pedigree/iagarb'

let template: Promise<ArrayBuffer> | null = null

export async function downloadPedigreePdf(pedigree: Pedigree) {
  template ??= fetch('/iagarb-template.pdf').then((r) => {
    if (!r.ok) throw new Error('Template missing')
    return r.arrayBuffer()
  })
  const { renderPedigreePdf } = await import('@pedigree/iagarb')
  const bytes = await renderPedigreePdf(pedigree, await template)
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/pdf' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `${pedigree.rabbit.name || 'pedigree'} – IAGARB.pdf`.replace(/[\\/:*?"<>|]/g, '')
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
