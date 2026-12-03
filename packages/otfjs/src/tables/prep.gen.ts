// This file is auto-generated from src/tables/schema/prep.ts.
// Run `pnpm generate` to regenerate. Do not edit manually.
import { type Reader } from '@otfjs/buffer'

/** Instructions, run whenever the point size or transformation changes */
export type PrepTable = Uint8Array

export function readPrepTable(r: Reader): PrepTable {
  return r.u8Array()
}

export function writePrepTable(d: PrepTable): Uint8Array {
  return d
}
