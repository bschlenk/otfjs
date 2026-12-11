import type { ExtensionLookup, GposTable, Lookup } from '../tables/gpos.js'

/**
 * `table` with each extension lookup replaced by a lookup of the type it
 * wraps, holding its subtables directly. Extension lookups only exist to
 * reach subtables past 16-bit offsets, so this is the table as a font's
 * author wrote it, and compares equal to one written before the writer
 * moved lookups behind extension lookups. Shares everything it doesn't
 * replace with `table`.
 */
export function unwrapExtensionLookups(table: GposTable): GposTable {
  const { lookupList } = table
  if (!lookupList?.lookups.some((lookup) => lookup.lookupType === 9)) {
    return table
  }
  const lookups = lookupList.lookups.map((lookup) =>
    lookup.lookupType === 9 ? unwrap(lookup) : lookup,
  )
  return { ...table, lookupList: { ...lookupList, lookups } }
}

/** `lookup` as the type its subtables are, which must all be the same. */
function unwrap(lookup: ExtensionLookup): Lookup {
  const { lookupFlag, subtables, markFilteringSet } = lookup
  const types = new Set(subtables.map((s) => s.extension.extensionLookupType))
  if (types.size > 1) {
    throw new Error('Extension lookup has subtables of more than one type')
  }
  // An empty extension lookup has no type to unwrap to
  if (types.size === 0) return lookup

  const unwrapped = {
    lookupType: subtables[0].extension.extensionLookupType,
    lookupFlag,
    subtables: subtables.map((s) => s.extension.subtable),
  } as Lookup
  if (markFilteringSet !== undefined) {
    unwrapped.markFilteringSet = markFilteringSet
  }
  return unwrapped
}
