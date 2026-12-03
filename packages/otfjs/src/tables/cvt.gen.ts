// This file is auto-generated from src/tables/schema/cvt.ts.
// Run `pnpm generate` to regenerate. Do not edit manually.
import { type Reader, Writer } from '@otfjs/buffer'

/** Values referenced by instructions, in font units */
export type CvtTable = number[]

export function readCvtTable(r: Reader): CvtTable {
  return r.array(Math.floor(r.remaining / 2), (r) => r.i16())
}

export function writeCvtTable(d: CvtTable): Uint8Array {
  const w = new Writer(d.length * 2)
  w.array('i16', d)
  return w.toBuffer()
}
