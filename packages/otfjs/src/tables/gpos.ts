// https://learn.microsoft.com/en-us/typography/opentype/spec/gpos
//
// The table mirrors the spec, including extension lookups, whose subtables
// hold the real ones behind 32-bit offsets.

import type { TableReader } from '../table-reader.js'
import type { TableWriter } from '../table-writer.js'
import { type GposTable, readGposTable, writeGposTable } from './gpos.gen.js'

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
