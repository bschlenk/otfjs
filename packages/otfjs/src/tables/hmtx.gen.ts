// This file is auto-generated from src/tables/schema/hmtx.ts.
// Run `pnpm generate` to regenerate. Do not edit manually.
import { type Reader, Writer } from '@otfjs/buffer'

export interface LongHorMetric {
  /** Advance width, in font design units */
  advanceWidth: number
  /** Glyph left side bearing, in font design units */
  leftSideBearing: number
}

export function readLongHorMetric(r: Reader): LongHorMetric {
  const advanceWidth = r.u16()
  const leftSideBearing = r.i16()

  return {
    advanceWidth,
    leftSideBearing,
  }
}

export function writeLongHorMetric(w: Writer, d: LongHorMetric): void {
  w.u16(d.advanceWidth)
  w.i16(d.leftSideBearing)
}

export interface HmtxTable {
  longHorMetrics: LongHorMetric[]
  leftSideBearings: number[]
}

export function readHmtxTable(
  r: Reader,
  numberOfHMetrics: number,
  numGlyphs: number,
): HmtxTable {
  const longHorMetrics = r.array(numberOfHMetrics, readLongHorMetric)
  const leftSideBearings = r.array(numGlyphs - numberOfHMetrics, (r) => r.i16())

  return {
    longHorMetrics,
    leftSideBearings,
  }
}

export function writeHmtxTable(d: HmtxTable): Uint8Array {
  const w = new Writer(
    d.longHorMetrics.length * 4 + d.leftSideBearings.length * 2,
  )

  for (const item of d.longHorMetrics) {
    writeLongHorMetric(w, item)
  }
  for (const item of d.leftSideBearings) {
    w.i16(item)
  }

  return w.toBuffer()
}
