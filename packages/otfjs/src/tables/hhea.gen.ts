// This file is auto-generated from src/tables/schema/hhea.ts.
// Run `pnpm generate` to regenerate. Do not edit manually.
import { type Reader, Writer } from '@otfjs/buffer'

export interface HheaTable {
  /** Typically set to 0x00010000 */
  version: number
  /** Typographic ascent (ascender) */
  ascent: number
  /** Typographic descent (descender) */
  descent: number
  /** Typographic line gap */
  lineGap: number
  /** Maximum advance width value in `hmtx` table */
  advanceWidthMax: number
  /** Minimum left sidebearing for glyphs with contours */
  minLeftSideBearing: number
  /** Minimum right sidebearing; min(aw - (lsb + xMax - xMin)) */
  minRightSideBearing: number
  /** max(lsb + (xMax - xMin)) */
  xMaxExtent: number
  /** Slope of cursor (rise/run); 1 for vertical */
  caretSlopeRise: number
  /** 0 for vertical */
  caretSlopeRun: number
  /** Shift for slanted highlight; 0 for non-slanted fonts */
  caretOffset: number
  /** 0 for current format */
  metricDataFormat: number
  /** Number of hMetric entries in `hmtx` table */
  numberOfHMetrics: number
}

export function readHheaTable(r_: Reader): HheaTable {
  const version = r_.u32()
  const ascent = r_.i16()
  const descent = r_.i16()
  const lineGap = r_.i16()
  const advanceWidthMax = r_.u16()
  const minLeftSideBearing = r_.i16()
  const minRightSideBearing = r_.i16()
  const xMaxExtent = r_.i16()
  const caretSlopeRise = r_.i16()
  const caretSlopeRun = r_.i16()
  const caretOffset = r_.i16()
  r_.skip(8)
  const metricDataFormat = r_.i16()
  const numberOfHMetrics = r_.u16()

  return {
    version,
    ascent,
    descent,
    lineGap,
    advanceWidthMax,
    minLeftSideBearing,
    minRightSideBearing,
    xMaxExtent,
    caretSlopeRise,
    caretSlopeRun,
    caretOffset,
    metricDataFormat,
    numberOfHMetrics,
  }
}

export function writeHheaTable(d_: HheaTable): Uint8Array {
  const w_ = new Writer(36)

  w_.u32(d_.version)
  w_.i16(d_.ascent)
  w_.i16(d_.descent)
  w_.i16(d_.lineGap)
  w_.u16(d_.advanceWidthMax)
  w_.i16(d_.minLeftSideBearing)
  w_.i16(d_.minRightSideBearing)
  w_.i16(d_.xMaxExtent)
  w_.i16(d_.caretSlopeRise)
  w_.i16(d_.caretSlopeRun)
  w_.i16(d_.caretOffset)
  w_.skip(8)
  w_.i16(d_.metricDataFormat)
  w_.u16(d_.numberOfHMetrics)

  return w_.toBuffer()
}
