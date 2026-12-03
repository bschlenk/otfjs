// This file is auto-generated from src/tables/schema/cvt.ts.
// Run `pnpm generate` to regenerate. Do not edit manually.
import { type Reader, Writer } from '@otfjs/buffer'

/** Values referenced by instructions, in font units */
export type CvtTable = number[]

export function readCvtTable(r_: Reader): CvtTable {
  return r_.array(Math.floor(r_.remaining / 2), (r_) => r_.i16())
}

export function writeCvtTable(d_: CvtTable): Uint8Array {
  const w_ = new Writer(d_.length * 2)
  w_.array('i16', d_)
  return w_.toBuffer()
}
