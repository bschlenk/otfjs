// This file is auto-generated from src/tables/schema/prep.ts.
// Run `pnpm generate` to regenerate. Do not edit manually.
import { type Reader, Writer } from '@otfjs/buffer'

/** Instructions, run whenever the point size or transformation changes */
export type PrepTable = Uint8Array

export function readPrepTable(r: Reader): PrepTable {
  return r.u8Array(r.length - r.offset)
}

export function writePrepTable(d: PrepTable): Uint8Array {
  const w = new Writer(d.length)
  w.buffer(d)
  return w.toBuffer()
}
