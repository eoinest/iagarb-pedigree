import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib'
import { POINT_KEYS, type Pedigree } from './types'

/**
 * Coordinates (PDF points, origin bottom-left) for the IAGARB 2016 blank pedigree,
 * a 1056 x 816 landscape page. Baselines match the template's printed labels.
 */
const RABBIT_ROW_1 = 565.3
const RABBIT_ROW_2 = 541.3
const ANCESTOR_BASELINES = [
  471.0, 454.7, 438.1, 421.8, 405.4, 389.0, 372.3, 356.0, 339.5, 323.0, 306.9, 290.4, 273.9, 257.6,
]
const COL = {
  name: { x: 157, w: 236 },
  tattoo: { cx: 453, w: 112 },
  breeder: { cx: 558.5, w: 104 },
  gwAw: { cx: 668, w: 100 },
}
const POINT_CX = [737.5, 773.1, 808.6, 844.1, 879.6, 915.1, 950.7, 990.2]
const POINT_W = 33
const JUDGING_BASELINES = [198.9, 182.4, 165.9, 149.6, 133.1, 116.6, 100.3, 83.6]
const WOOL_CX = [754, 828, 902, 975]

interface Ctx {
  page: PDFPage
  font: PDFFont
}

const BASE_SIZE = 10

function fit(font: PDFFont, text: string, maxWidth: number, size = BASE_SIZE) {
  let s = size
  while (s > 5 && font.widthOfTextAtSize(text, s) > maxWidth) s -= 0.25
  return s
}

function left({ page, font }: Ctx, text: string, x: number, y: number, maxWidth: number) {
  const t = text.trim()
  if (!t) return
  page.drawText(t, { x, y, font, size: fit(font, t, maxWidth), color: rgb(0, 0, 0.35) })
}

function center(ctx: Ctx, text: string, cx: number, y: number, maxWidth: number) {
  const t = text.trim()
  if (!t) return
  const size = fit(ctx.font, t, maxWidth)
  const w = ctx.font.widthOfTextAtSize(t, size)
  ctx.page.drawText(t, { x: cx - w / 2, y, font: ctx.font, size, color: rgb(0, 0, 0.35) })
}

function wrap(font: PDFFont, text: string, size: number, width: number): string[] {
  const lines: string[] = []
  for (const para of text.split(/\r?\n/)) {
    let line = ''
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word
      if (font.widthOfTextAtSize(next, size) > width && line) {
        lines.push(line)
        line = word
      } else line = next
    }
    lines.push(line)
  }
  return lines
}

/** Fill the IAGARB blank pedigree template with `pedigree`. Returns PDF bytes. */
export async function renderPedigreePdf(
  pedigree: Pedigree,
  template: ArrayBuffer | Uint8Array,
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(template)
  const page = doc.getPage(0)
  const font = await doc.embedFont(StandardFonts.Helvetica)
  const bold = await doc.embedFont(StandardFonts.HelveticaBold)
  const ctx: Ctx = { page, font }
  const r = pedigree.rabbit

  center(ctx, pedigree.secretary, 813.5, 642 + 15, 190)

  left({ page, font: bold }, r.name, 119, RABBIT_ROW_1, 218)
  left(ctx, r.color, 386, RABBIT_ROW_1, 146)
  left(ctx, r.tattoo, 594, RABBIT_ROW_1, 116)
  left(ctx, r.gender, 765, RABBIT_ROW_1, 47)
  left(ctx, r.dob, 900, RABBIT_ROW_1, 104)
  left(ctx, r.breeder, 130, RABBIT_ROW_2, 180)
  left(ctx, r.address, 372, RABBIT_ROW_2, 384)
  left(ctx, r.signature, 824, RABBIT_ROW_2, 180)

  pedigree.ancestors.forEach((a, i) => {
    const y = ANCESTOR_BASELINES[i]
    if (y === undefined) return
    left(ctx, a.name, COL.name.x, y, COL.name.w)
    center(ctx, a.tattoo, COL.tattoo.cx, y, COL.tattoo.w)
    center(ctx, a.breeder, COL.breeder.cx, y, COL.breeder.w)
    center(ctx, a.gwAw, COL.gwAw.cx, y, COL.gwAw.w)
    POINT_KEYS.forEach((k, j) => center(ctx, a.points[k], POINT_CX[j]!, y, POINT_W))
  })

  const j = pedigree.judging
  const [y0, y1, y2, y3, y4, y5, y6, y7] = JUDGING_BASELINES as [
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
  ]
  left(ctx, j.evaluationDate, 170, y0, 190)
  left(ctx, j.ageAtJudging, 203, y1, 156)
  left(ctx, j.shearingDate, 210, y2, 150)
  left(ctx, j.judge, 165, y3, 195)
  left(ctx, j.location, 191, y4, 169)
  const commentSize = 9
  const commentLines = wrap(font, j.comments, commentSize, 212)
  commentLines.slice(0, 3).forEach((line, i) => {
    left(ctx, line, i === 0 ? 140 : 79, [y5, y6, y7][i]!, i === 0 ? 214 : 275)
  })

  POINT_KEYS.forEach((k, i) => center(ctx, pedigree.results[k], 547, JUDGING_BASELINES[i]!, 56))

  const w = pedigree.wool
  left(ctx, w.crimp, 631, y0, 138)
  left(ctx, w.crimpDistribution, 881, y0, 122)
  left(ctx, w.colorSaturation, 686, y1, 318)
  w.gw.forEach((v, i) => center(ctx, v, WOOL_CX[i]!, 149.4, 66))
  w.aw.forEach((v, i) => center(ctx, v, WOOL_CX[i]!, 133.0, 66))
  center(ctx, w.weightAfterShearing, 803, y6, 62)
  left(ctx, w.performance, 769, y7, 234)

  doc.setTitle(`IAGARB Pedigree – ${r.name}`)
  doc.setProducer('iagarb-pedigree')
  return doc.save()
}
