import type { OffsetOverflowError } from '@otfjs/buffer'

import type {
  Class1Record,
  ClassDef,
  ClassRangeRecord,
  Coverage,
  Extension,
  ExtensionLookup,
  ExtensionPos,
  MarkBasePosFormat1,
  PairPos,
  PairPosFormat1,
  PairPosFormat2,
  RangeRecord,
  RawGposTable,
  RawLookup,
  ValueFormat,
  ValueRecord,
} from '../tables/gpos.gen.js'

/**
 * Changes `table` so the offsets `error` lists can fit, the way font
 * compilers do: a lookup they're in moves behind an extension lookup, so
 * each of its subtables is laid out on its own, and a subtable already
 * behind one is split in two. Pair positioning subtables are split by
 * first glyph or first class, and mark-to-base ones by mark class. Returns
 * a new table, sharing what didn't change, or null if nothing can be
 * changed.
 */
export function resolveGposOverflow(
  table: RawGposTable,
  error: OffsetOverflowError,
): RawGposTable | null {
  const { lookupList } = table
  if (!lookupList) return null
  const { lookups } = lookupList
  const indices = new Map<unknown, number>(lookups.map((l, i) => [l, i]))

  // How far offsets outside extension subtables reach past what fits
  let excess = 0
  const split = new Map<number, Set<ExtensionPos>>()
  for (const { path, target, offset, size } of error.overflows) {
    const keys = [...path, target]
    const at = keys.findIndex((key) => indices.has(key))
    if (at < 0) continue
    const index = indices.get(keys[at])!
    if (at + 2 < keys.length && lookups[index].lookupType === 9) {
      // Inside an extension subtable: its own offsets don't fit
      const stubs = split.get(index) ?? new Set()
      stubs.add(keys[at + 1] as ExtensionPos)
      split.set(index, stubs)
    } else {
      excess = Math.max(excess, offset - (2 ** (size * 8) - 1))
    }
  }

  // Moving a lookup behind an extension lookup moves its subtables, and what
  // they point to, out of the way of the rest. The largest go first, until
  // they make up the excess, so as few as possible take the extra bytes
  const promote = new Set<number>()
  if (excess > 0) {
    const candidates = lookups
      .map((lookup, index) => ({ index, size: error.sizeOf(lookup) ?? 0 }))
      .filter(({ index }) => lookups[index].lookupType !== 9)
      .sort((a, b) => b.size - a.size)
    let moved = 0
    for (const { index, size } of candidates) {
      if (moved >= excess) break
      promote.add(index)
      moved += size
    }
  }

  let changed = false
  const next = lookups.map((lookup, index): RawLookup => {
    if (promote.has(index) && lookup.lookupType !== 9) {
      changed = true
      return promoteLookup(lookup)
    }
    const stubs = split.get(index)
    if (!stubs || lookup.lookupType !== 9) return lookup
    const subtables = lookup.subtables.flatMap((stub) => {
      const halves =
        stubs.has(stub) ? splitExtension(stub.extension) : undefined
      if (!halves) return [stub]
      changed = true
      return halves.map((extension): ExtensionPos => ({
        posFormat: 1,
        extension,
      }))
    })
    return { ...lookup, subtables }
  })
  if (!changed) return null
  return { ...table, lookupList: { ...lookupList, lookups: next } }
}

/** `lookup` as an extension lookup, wrapping each of its subtables. */
function promoteLookup(
  lookup: Exclude<RawLookup, ExtensionLookup>,
): ExtensionLookup {
  const { lookupType, lookupFlag, subtables, markFilteringSet } = lookup
  const promoted: ExtensionLookup = {
    lookupType: 9,
    lookupFlag,
    subtables: subtables.map((subtable) => ({
      posFormat: 1,
      extension: { extensionLookupType: lookupType, subtable } as Extension,
    })),
  }
  if (markFilteringSet !== undefined) {
    promoted.markFilteringSet = markFilteringSet
  }
  return promoted
}

/** The halves of an extension's subtable, unless it can't be split. */
function splitExtension(extension: Extension): Extension[] | undefined {
  switch (extension.extensionLookupType) {
    case 2: {
      const halves = splitPairPos(extension.subtable)
      return halves?.map((subtable) => ({ extensionLookupType: 2, subtable }))
    }
    case 4: {
      const halves = splitMarkBasePos(extension.subtable)
      return halves?.map((subtable) => ({ extensionLookupType: 4, subtable }))
    }
    default:
      return undefined
  }
}

function splitPairPos(subtable: PairPos): PairPos[] | null {
  switch (subtable.posFormat) {
    case 1:
      return splitPairPosFormat1(subtable)
    case 2:
      return splitPairPosFormat2(subtable)
  }
}

/** Splits pairs by first glyph, into halves with about as many pairs. */
function splitPairPosFormat1(
  subtable: PairPosFormat1,
): PairPosFormat1[] | null {
  const { coverage, pairSets } = subtable
  if (pairSets.length < 2) return null
  const glyphs = coverageGlyphs(coverage)

  const total = pairSets.reduce((n, set) => n + set.pairValueRecords.length, 0)
  let at = 0
  for (let pairs = 0; at < pairSets.length - 1; ++at) {
    pairs += pairSets[at].pairValueRecords.length
    if (pairs * 2 >= total) break
  }
  at = Math.max(at, 1)

  return [
    {
      ...subtable,
      coverage: createCoverage(glyphs.slice(0, at)),
      pairSets: pairSets.slice(0, at),
    },
    {
      ...subtable,
      coverage: createCoverage(glyphs.slice(at)),
      pairSets: pairSets.slice(at),
    },
  ]
}

/**
 * Splits pairs by first class, into halves with about as many classes.
 * The second half's classes are renumbered from 1, and its class 0, which
 * none of its glyphs are in, adjusts nothing.
 */
function splitPairPosFormat2(
  subtable: PairPosFormat2,
): PairPosFormat2[] | null {
  const { coverage, classDef1, class1Records } = subtable
  const count = class1Records.length
  if (count < 2) return null
  const at = count >> 1

  const classOf = classDefClasses(classDef1)
  const first: number[] = []
  const second: number[] = []
  for (const glyph of coverageGlyphs(coverage)) {
    const c = classOf.get(glyph) ?? 0
    if (c < at) first.push(glyph)
    else if (c < count) second.push(glyph)
  }
  if (first.length === 0 || second.length === 0) return null

  const zero: Class1Record = {
    class2Records: Array.from({ length: subtable.class2Count }, () => ({
      valueRecord1: zeroValueRecord(subtable.valueFormat1),
      valueRecord2: zeroValueRecord(subtable.valueFormat2),
    })),
  }
  return [
    {
      ...subtable,
      coverage: createCoverage(first),
      classDef1: createClassDef(first, (g) => classOf.get(g) ?? 0),
      class1Records: class1Records.slice(0, at),
    },
    {
      ...subtable,
      coverage: createCoverage(second),
      classDef1: createClassDef(second, (g) => classOf.get(g)! - at + 1),
      class1Records: [zero, ...class1Records.slice(at)],
    },
  ]
}

/**
 * Splits marks by class, into halves with about as many classes, each
 * with the bases that have an anchor for one of its classes.
 */
function splitMarkBasePos(
  subtable: MarkBasePosFormat1,
): MarkBasePosFormat1[] | null {
  const { markClassCount, markCoverage, markArray, baseCoverage, baseArray } =
    subtable
  if (markClassCount < 2) return null
  const at = markClassCount >> 1
  const marks = coverageGlyphs(markCoverage)
  const bases = coverageGlyphs(baseCoverage)

  const half = (from: number, to: number): MarkBasePosFormat1 => {
    const markGlyphs: number[] = []
    const markRecords: MarkBasePosFormat1['markArray']['markRecords'] = []
    markArray.markRecords.forEach((record, i) => {
      if (record.markClass < from || record.markClass >= to) return
      markGlyphs.push(marks[i])
      markRecords.push({ ...record, markClass: record.markClass - from })
    })
    const baseGlyphs: number[] = []
    const records: MarkBasePosFormat1['baseArray']['records'] = []
    baseArray.records.forEach((record, i) => {
      const anchors = record.anchors.slice(from, to)
      if (anchors.every((anchor) => anchor === null)) return
      baseGlyphs.push(bases[i])
      records.push({ anchors })
    })
    return {
      posFormat: 1,
      markCoverage: createCoverage(markGlyphs),
      baseCoverage: createCoverage(baseGlyphs),
      markClassCount: to - from,
      markArray: { markRecords },
      baseArray: { records },
    }
  }

  return [half(0, at), half(at, markClassCount)]
}

/** A value record with every field `valueFormat` has, adjusting nothing. */
function zeroValueRecord(valueFormat: ValueFormat): ValueRecord {
  const record: ValueRecord = {}
  if (valueFormat.xPlacement) record.xPlacement = 0
  if (valueFormat.yPlacement) record.yPlacement = 0
  if (valueFormat.xAdvance) record.xAdvance = 0
  if (valueFormat.yAdvance) record.yAdvance = 0
  if (valueFormat.xPlaDevice) record.xPlaDevice = null
  if (valueFormat.yPlaDevice) record.yPlaDevice = null
  if (valueFormat.xAdvDevice) record.xAdvDevice = null
  if (valueFormat.yAdvDevice) record.yAdvDevice = null
  return record
}

/** The glyphs `coverage` lists, in coverage index order. */
function coverageGlyphs(coverage: Coverage): number[] {
  switch (coverage.coverageFormat) {
    case 1:
      return coverage.glyphArray
    case 2: {
      const glyphs: number[] = []
      for (const { startGlyphId, endGlyphId } of coverage.rangeRecords) {
        for (let g = startGlyphId; g <= endGlyphId; ++g) glyphs.push(g)
      }
      return glyphs
    }
  }
}

/** A coverage of `glyphs`, which are sorted, in the smaller format. */
function createCoverage(glyphs: number[]): Coverage {
  const rangeRecords: RangeRecord[] = []
  glyphs.forEach((glyph, i) => {
    const last = rangeRecords.at(-1)
    if (last?.endGlyphId === glyph - 1) {
      last.endGlyphId = glyph
    } else {
      rangeRecords.push({
        startGlyphId: glyph,
        endGlyphId: glyph,
        startCoverageIndex: i,
      })
    }
  })
  // Format 1 takes 2 bytes a glyph, and format 2 6 bytes a range
  return rangeRecords.length * 6 < glyphs.length * 2 ?
      { coverageFormat: 2, rangeRecords }
    : { coverageFormat: 1, glyphArray: glyphs }
}

/** Each glyph's class, for those `classDef` lists. */
function classDefClasses(classDef: ClassDef): Map<number, number> {
  const classes = new Map<number, number>()
  switch (classDef.classFormat) {
    case 1:
      classDef.classValues.forEach((c, i) => {
        classes.set(classDef.startGlyphId + i, c)
      })
      return classes
    case 2:
      for (const range of classDef.classRangeRecords) {
        for (let g = range.startGlyphId; g <= range.endGlyphId; ++g) {
          classes.set(g, range.classValue)
        }
      }
      return classes
  }
}

/**
 * A class definition giving `glyphs`, which are sorted, the class
 * `classOf` returns, in the smaller format. Glyphs in class 0 are left out.
 */
function createClassDef(
  glyphs: number[],
  classOf: (glyph: number) => number,
): ClassDef {
  const listed = glyphs.filter((g) => classOf(g) !== 0)
  if (listed.length === 0) {
    return { classFormat: 2, classRangeRecords: [] }
  }

  const classRangeRecords: ClassRangeRecord[] = []
  for (const glyph of listed) {
    const classValue = classOf(glyph)
    const last = classRangeRecords.at(-1)
    if (last?.endGlyphId === glyph - 1 && last.classValue === classValue) {
      last.endGlyphId = glyph
    } else {
      classRangeRecords.push({
        startGlyphId: glyph,
        endGlyphId: glyph,
        classValue,
      })
    }
  }

  const startGlyphId = listed[0]
  const span = listed[listed.length - 1] - startGlyphId + 1
  // Format 1 takes 2 bytes a glyph and 2 more for its start, and format 2
  // 6 bytes a range
  if (span * 2 + 2 <= classRangeRecords.length * 6) {
    const classValues = new Array<number>(span).fill(0)
    for (const glyph of listed) {
      classValues[glyph - startGlyphId] = classOf(glyph)
    }
    return { classFormat: 1, startGlyphId, classValues }
  }
  return { classFormat: 2, classRangeRecords }
}
