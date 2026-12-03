// https://learn.microsoft.com/en-us/typography/opentype/spec/cmap
// cSpell:ignore segs

import type { TableReader } from '../table-reader.js'
import type { TableWriter } from '../table-writer.js'
import { lowerBound } from '../utils/binary-search.js'
import {
  type CmapSubtable,
  type CmapSubtable4,
  type CmapSubtable12,
  type CmapTable,
  readCmapTable,
  type SequentialMapGroup,
  writeCmapTable,
} from './cmap.gen.js'

export {
  type CmapSubtable,
  type CmapSubtable0,
  type CmapSubtable2,
  type CmapSubtable4,
  type CmapSubtable6,
  type CmapSubtable8,
  type CmapSubtable10,
  type CmapSubtable12,
  type CmapSubtable13,
  type CmapSubtable14,
  type CmapTable,
  type ConstantMapGroup,
  type EncodingRecord,
  readCmapTable,
  type SequentialMapGroup,
  type UnicodeRange,
  type UVSMapping,
  type VariationSelectorRecord,
  writeCmapTable,
} from './cmap.gen.js'

/**
 * The glyph a subtable maps `codePoint` to, or 0 (`.notdef`) if it doesn't
 * map it. Only formats 4 and 12 are looked up so far; others map nothing.
 */
export function lookupCmapSubtable(
  subtable: CmapSubtable,
  codePoint: number,
): number {
  switch (subtable.format) {
    case 4:
      return lookupSubtable4(subtable, codePoint)
    case 12:
      return lookupSubtable12(subtable, codePoint)
    default:
      return 0
  }
}

export const CmapTag = 'cmap'

export const CmapTableReader: TableReader<CmapTable> = {
  tag: CmapTag,
  read: readCmapTable,
}

/**
 * Subtables shared by several encoding records, or identical ones, are
 * written once, as fonts usually do for (0, 3) and (3, 1).
 */
export const CmapTableWriter: TableWriter<CmapTable> = {
  tag: CmapTag,
  write: writeCmapTable,
}

function lookupSubtable4(s: CmapSubtable4, codePoint: number): number {
  if (codePoint > 0xffff) return 0

  const i = lowerBound(s.endCodes, codePoint, (end) => end)
  if (i === s.endCodes.length || s.startCodes[i] > codePoint) return 0

  if (s.idRangeOffsets[i] === 0) {
    return (codePoint + s.idDeltas[i]) & 0xffff
  }

  // idRangeOffset is a byte offset from its own entry in idRangeOffsets into
  // glyphIdArray, which immediately follows it.
  const glyphArrayIndex =
    s.idRangeOffsets[i] / 2 +
    (codePoint - s.startCodes[i]) +
    i -
    s.endCodes.length
  const glyphId = s.glyphIdArray[glyphArrayIndex] ?? 0
  if (glyphId === 0) return 0
  return (glyphId + s.idDeltas[i]) & 0xffff
}

function lookupSubtable12(s: CmapSubtable12, codePoint: number): number {
  const i = lowerBound(s.groups, codePoint, (g) => g.endCharCode)
  const group = s.groups[i] as SequentialMapGroup | undefined
  if (!group || group.startCharCode > codePoint) return 0
  return group.startGlyphId + (codePoint - group.startCharCode)
}
