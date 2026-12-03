// This file is auto-generated from src/tables/schema/fpgm.ts.
// Run `pnpm generate` to regenerate. Do not edit manually.
import { type Reader } from '@otfjs/buffer'

/** Instructions, run once when the font is first used */
export type FpgmTable = Uint8Array

export function readFpgmTable(r_: Reader): FpgmTable {
  return r_.u8Array()
}

export function writeFpgmTable(d_: FpgmTable): Uint8Array {
  return d_
}
