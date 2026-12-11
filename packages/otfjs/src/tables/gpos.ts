// https://learn.microsoft.com/en-us/typography/opentype/spec/gpos

import { OffsetOverflowError } from '@otfjs/buffer'

import { resolveGposOverflow } from '../layout/gpos-overflow.js'
import type { TableReader } from '../table-reader.js'
import type { TableWriter } from '../table-writer.js'
import {
  type GposTable,
  readGposTable,
  writeGposTable as writeGposTableAsGiven,
} from './gpos.gen.js'

export type * from '../layout/feature-params.js'
export * from './gpos.gen.js'

export const GposTag = 'GPOS'

export const GposTableReader: TableReader<GposTable> = {
  tag: GposTag,
  read: readGposTable,
}

export const GposTableWriter: TableWriter<GposTable> = {
  tag: GposTag,
  write: writeGposTable,
}

/**
 * Writes `table`. If its 16-bit offsets can't reach what they point to,
 * however it's laid out, lookups are moved behind extension lookups, and
 * subtables already behind them are split, until they can, as font
 * compilers do. The table read back then has those extension lookups;
 * `unwrapExtensionLookups` undoes them. `table` isn't changed.
 */
export function writeGposTable(table: GposTable): Uint8Array {
  for (let current = table; ;) {
    try {
      return writeGposTableAsGiven(current)
    } catch (e) {
      if (!(e instanceof OffsetOverflowError)) throw e
      const next = resolveGposOverflow(current, e)
      if (!next) throw e
      current = next
    }
  }
}
