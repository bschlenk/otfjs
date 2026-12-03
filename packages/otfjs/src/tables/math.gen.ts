// This file is auto-generated from src/tables/schema/math.ts.
// Run `pnpm generate` to regenerate. Do not edit manually.
import { type Reader, Writer } from '@otfjs/buffer'

export interface MathTable {
  /** Offset to MathConstants table, from the beginning of MATH table */
  mathConstantsOffset: number
  /** Offset to MathGlyphInfo table, from the beginning of MATH table */
  mathGlyphInfoOffset: number
  /** Offset to MathVariants table, from the beginning of MATH table */
  mathVariantsOffset: number
}

export function readMathTable(r_: Reader): MathTable {
  if (r_.u16() !== 1) throw new Error('majorVersion: expected 1')
  if (r_.u16() !== 0) throw new Error('minorVersion: expected 0')
  const mathConstantsOffset = r_.u16()
  const mathGlyphInfoOffset = r_.u16()
  const mathVariantsOffset = r_.u16()

  return {
    mathConstantsOffset,
    mathGlyphInfoOffset,
    mathVariantsOffset,
  }
}

export function writeMathTable(d_: MathTable): Uint8Array {
  const w_ = new Writer(10)

  w_.u16(1)
  w_.u16(0)
  w_.u16(d_.mathConstantsOffset)
  w_.u16(d_.mathGlyphInfoOffset)
  w_.u16(d_.mathVariantsOffset)

  return w_.toBuffer()
}
