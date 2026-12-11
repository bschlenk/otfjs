// https://learn.microsoft.com/en-us/typography/opentype/spec/gpos

import { OffsetOverflowError, type Reader } from '@otfjs/buffer'

import { resolveGposOverflow } from '../layout/gpos-overflow.js'
import type { TableReader } from '../table-reader.js'
import type { TableWriter } from '../table-writer.js'
import {
  type ExtensionLookup,
  type RawGposTable,
  type RawGposTable10,
  type RawGposTable11,
  type RawLookup,
  readRawGposTable,
  writeRawGposTable,
} from './gpos.gen.js'

export type * from '../layout/feature-params.js'
export * from './gpos.gen.js'

/**
 * A lookup. Extension lookups, which only exist to reach subtables past
 * 16-bit offsets, are unwrapped into the lookups they hold.
 */
export type Lookup = Exclude<RawLookup, ExtensionLookup>

export interface LookupList {
  lookups: Lookup[]
}

export interface GposTable10 extends Omit<RawGposTable10, 'lookupList'> {
  lookupList: LookupList | null
}

export interface GposTable11 extends Omit<RawGposTable11, 'lookupList'> {
  lookupList: LookupList | null
}

/**
 * The GPOS table, as the spec lays it out, except that extension lookups
 * are unwrapped: whether a lookup needs one depends on how the table is
 * laid out, which the writer decides. `RawGposTable` keeps them.
 */
export type GposTable = GposTable10 | GposTable11

export const GposTag = 'GPOS'

export const GposTableReader: TableReader<GposTable> = {
  tag: GposTag,
  read: readGposTable,
}

export const GposTableWriter: TableWriter<GposTable> = {
  tag: GposTag,
  write: writeGposTable,
}

/** Reads a GPOS table, unwrapping its extension lookups. */
export function readGposTable(view: Reader): GposTable {
  const raw = readRawGposTable(view)
  if (!raw.lookupList) return { ...raw, lookupList: null }
  const lookups = raw.lookupList.lookups.map(unwrapLookup)
  return { ...raw, lookupList: { ...raw.lookupList, lookups } }
}

/**
 * Writes `table`. If its 16-bit offsets can't reach what they point to,
 * however it's laid out, lookups are moved behind extension lookups, and
 * subtables behind those are split, until they can, as font compilers do.
 * `table` isn't changed, and reads back the same.
 */
export function writeGposTable(table: GposTable | RawGposTable): Uint8Array {
  for (let current: RawGposTable = table; ;) {
    try {
      return writeRawGposTable(current)
    } catch (e) {
      if (!(e instanceof OffsetOverflowError)) throw e
      const next = resolveGposOverflow(current, e)
      if (!next) throw e
      current = next
    }
  }
}

/**
 * `lookup`, or if it's an extension lookup, a lookup of the type it wraps,
 * holding its subtables. One with no subtables, which has no type, becomes
 * an empty single adjustment lookup, which does the same: nothing.
 */
function unwrapLookup(lookup: RawLookup): Lookup {
  if (lookup.lookupType !== 9) return lookup
  const { lookupFlag, subtables, markFilteringSet } = lookup
  const types = new Set(subtables.map((s) => s.extension.extensionLookupType))
  if (types.size > 1) {
    throw new Error('Extension lookup has subtables of more than one type')
  }

  const unwrapped = {
    lookupType: subtables[0]?.extension.extensionLookupType ?? 1,
    lookupFlag,
    subtables: subtables.map((s) => s.extension.subtable),
  } as Lookup
  if (markFilteringSet !== undefined) {
    unwrapped.markFilteringSet = markFilteringSet
  }
  return unwrapped
}
