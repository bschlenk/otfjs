// This file is auto-generated from src/tables/schema/fpgm.ts.
// Run `pnpm generate` to regenerate. Do not edit manually.
import { type Reader, Writer } from '@otfjs/buffer'

/** Instructions, run once when the font is first used */
export type FpgmTable = Uint8Array

export function readFpgmTable(r: Reader): FpgmTable {
  return r.u8Array(r.length - r.offset)
}

export function writeFpgmTable(d: FpgmTable): Uint8Array {
  const w = new Writer(d.length)
  w.buffer(d)
  return w.toBuffer()
}
