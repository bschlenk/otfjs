// This file is auto-generated from src/tables/schema/hmtx.ts.
// Run `pnpm generate` to regenerate. Do not edit manually.
import { type Reader, Writer } from '@otfjs/buffer'

export interface HmtxTable {
  longHorMetrics: LongHorMetric[]
  leftSideBearings: number[]
}

export function readHmtxTable(
  r_: Reader,
  numberOfHMetrics: number,
  numGlyphs: number,
): HmtxTable {
  const longHorMetrics = r_.array(numberOfHMetrics, readLongHorMetric)
  const leftSideBearings = r_.array(numGlyphs - numberOfHMetrics, (r_) =>
    r_.i16(),
  )

  return {
    longHorMetrics,
    leftSideBearings,
  }
}

export function writeHmtxTable(d_: HmtxTable): Uint8Array {
  const w_ = new Writer(
    d_.longHorMetrics.length * 4 + d_.leftSideBearings.length * 2,
  )

  for (const item of d_.longHorMetrics) {
    writeLongHorMetric(w_, item)
  }
  w_.array('i16', d_.leftSideBearings)

  return w_.toBuffer()
}

export interface LongHorMetric {
  /** Advance width, in font design units */
  advanceWidth: number
  /** Glyph left side bearing, in font design units */
  leftSideBearing: number
}

export function readLongHorMetric(r_: Reader): LongHorMetric {
  const advanceWidth = r_.u16()
  const leftSideBearing = r_.i16()

  return {
    advanceWidth,
    leftSideBearing,
  }
}

export function writeLongHorMetric(w_: Writer, d_: LongHorMetric): void {
  w_.u16(d_.advanceWidth)
  w_.i16(d_.leftSideBearing)
}
