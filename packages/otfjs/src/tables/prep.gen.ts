// This file is auto-generated from src/tables/schema/prep.ts.
// Run `pnpm generate` to regenerate. Do not edit manually.
import { type Reader } from '@otfjs/buffer'

/** Instructions, run whenever the point size or transformation changes */
export type PrepTable = Uint8Array

export function readPrepTable(r_: Reader): PrepTable {
  return r_.u8Array()
}

export function writePrepTable(d_: PrepTable): Uint8Array {
  return d_
}
