import { OffsetOverflowError, Reader } from '@otfjs/buffer'
import { describe, expect, it } from 'vitest'

import { unwrapExtensionLookups } from '../fns/unwrap-extension-lookups.js'
import {
  type ClassDef,
  type Coverage,
  type GposTable,
  type Lookup,
  LookupFlag,
  type MarkBaseLookup,
  type PairLookup,
  type PairPosFormat1,
  readGposTable,
  ValueFormat,
  writeGposTable,
} from '../tables/gpos.js'

describe('writing GPOS tables too big for 16-bit offsets', () => {
  it('moves lookups behind extension lookups', () => {
    // Two subtables of about 40,000 bytes each, which a lookup's offsets
    // can't both reach along with what they point to
    const table = tableWith({
      lookupType: 2,
      lookupFlag: new LookupFlag(),
      subtables: [pairs(0, 400), pairs(1000, 400)],
    })
    const back = readGposTable(new Reader(writeGposTable(table)))

    const [lookup] = back.lookupList!.lookups
    expect(lookup.lookupType).toBe(9)
    expect(lookup.subtables).toHaveLength(2)
    expect(unwrapExtensionLookups(back)).toEqual(table)
    // The table written isn't changed
    expect(table.lookupList!.lookups[0].lookupType).toBe(2)
  })

  it('splits pair subtables by first glyph', () => {
    const lookup: PairLookup = {
      lookupType: 2,
      lookupFlag: new LookupFlag(),
      subtables: [pairs(0, 800)],
    }
    const back = readGposTable(new Reader(writeGposTable(tableWith(lookup))))

    const unwrapped = unwrapExtensionLookups(back).lookupList!.lookups[0]
    expect(unwrapped.subtables.length).toBeGreaterThan(1)
    expect(kerning(unwrapped as PairLookup)).toEqual(kerning(lookup))
  })

  it('splits pair subtables by first class', () => {
    // 200 classes of first glyphs by 200 of second ones, 80,000 bytes
    const count = 200
    const glyphs = Array.from({ length: count }, (_, g) => g)
    const lookup: PairLookup = {
      lookupType: 2,
      lookupFlag: new LookupFlag(),
      subtables: [
        {
          posFormat: 2,
          coverage: { coverageFormat: 1, glyphArray: glyphs },
          valueFormat1: new ValueFormat(0x4),
          valueFormat2: new ValueFormat(0),
          classDef1: { classFormat: 1, startGlyphId: 0, classValues: glyphs },
          classDef2: { classFormat: 1, startGlyphId: 0, classValues: glyphs },
          class2Count: count,
          class1Records: glyphs.map((c1) => ({
            class2Records: glyphs.map((c2) => ({
              valueRecord1: { xAdvance: c1 * 100 + c2 },
              valueRecord2: {},
            })),
          })),
        },
      ],
    }
    const back = readGposTable(new Reader(writeGposTable(tableWith(lookup))))

    const unwrapped = unwrapExtensionLookups(back).lookupList!
      .lookups[0] as PairLookup
    expect(unwrapped.subtables.length).toBeGreaterThan(1)
    for (const first of glyphs) {
      for (const second of glyphs) {
        expect(classKerning(unwrapped, first, second)).toBe(
          first * 100 + second,
        )
      }
    }
  })

  it('splits mark-to-base subtables by mark class', () => {
    // 1,000 bases with an anchor for each of 40 mark classes, 80,000 bytes
    // of offsets to them
    const classes = 40
    const anchors = Array.from({ length: classes }, (_, c) => ({
      anchorFormat: 1 as const,
      xCoordinate: c,
      yCoordinate: 0,
    }))
    const lookup: MarkBaseLookup = {
      lookupType: 4,
      lookupFlag: new LookupFlag(),
      subtables: [
        {
          posFormat: 1,
          markCoverage: {
            coverageFormat: 1,
            glyphArray: anchors.map((_, c) => 1000 + c),
          },
          baseCoverage: {
            coverageFormat: 2,
            rangeRecords: [
              { startGlyphId: 0, endGlyphId: 999, startCoverageIndex: 0 },
            ],
          },
          markClassCount: classes,
          markArray: {
            markRecords: anchors.map((markAnchor, markClass) => ({
              markClass,
              markAnchor,
            })),
          },
          baseArray: {
            records: Array.from({ length: 1000 }, () => ({ anchors })),
          },
        },
      ],
    }
    const back = readGposTable(new Reader(writeGposTable(tableWith(lookup))))

    const unwrapped = unwrapExtensionLookups(back).lookupList!
      .lookups[0] as MarkBaseLookup
    expect(unwrapped.subtables.length).toBeGreaterThan(1)
    for (let c = 0; c < classes; ++c) {
      for (const base of [0, 500, 999]) {
        expect(baseAnchor(unwrapped, 1000 + c, base)).toEqual(anchors[c])
      }
    }
  })

  it('throws if splitting is not enough', () => {
    // One value record for each of 33,000 glyphs, too far for the offset to
    // the coverage after them, which can't be split
    const glyphs = Array.from({ length: 33_000 }, (_, g) => g)
    const table = tableWith({
      lookupType: 1,
      lookupFlag: new LookupFlag(),
      subtables: [
        {
          posFormat: 2,
          coverage: { coverageFormat: 1, glyphArray: glyphs },
          valueFormat: new ValueFormat(0x4),
          valueRecords: glyphs.map((g) => ({ xAdvance: g % 100 })),
        },
      ],
    })
    expect(() => writeGposTable(table)).toThrow(OffsetOverflowError)
  })
})

function tableWith(lookup: Lookup): GposTable {
  return {
    version: 0x00010000,
    scriptList: { scriptRecords: [] },
    featureList: { featureRecords: [] },
    lookupList: { lookups: [lookup] },
  }
}

/**
 * Pairs of each of `count` first glyphs from `first` with 25 second
 * glyphs, about 100 bytes for each first glyph.
 */
function pairs(first: number, count: number): PairPosFormat1 {
  const firsts = Array.from({ length: count }, (_, i) => first + i)
  return {
    posFormat: 1,
    coverage: { coverageFormat: 1, glyphArray: firsts },
    valueFormat1: new ValueFormat(0x4),
    valueFormat2: new ValueFormat(0),
    pairSets: firsts.map((glyph) => ({
      pairValueRecords: Array.from({ length: 25 }, (_, second) => ({
        secondGlyph: second,
        valueRecord1: { xAdvance: glyph - second },
        valueRecord2: {},
      })),
    })),
  }
}

/** Each pair's adjustment, as the first subtable covering it gives it. */
function kerning(lookup: PairLookup): Map<string, number | undefined> {
  const result = new Map<string, number | undefined>()
  for (const subtable of lookup.subtables) {
    if (subtable.posFormat !== 1) throw new Error('expected format 1')
    const firsts = coverageGlyphs(subtable.coverage)
    subtable.pairSets.forEach((set, i) => {
      for (const { secondGlyph, valueRecord1 } of set.pairValueRecords) {
        const key = `${firsts[i]},${secondGlyph}`
        if (!result.has(key)) result.set(key, valueRecord1.xAdvance)
      }
    })
  }
  return result
}

/** The adjustment of a pair, from the first class subtable covering it. */
function classKerning(lookup: PairLookup, first: number, second: number) {
  for (const subtable of lookup.subtables) {
    if (subtable.posFormat !== 2) throw new Error('expected format 2')
    if (!coverageGlyphs(subtable.coverage).includes(first)) continue
    const c1 = classOf(subtable.classDef1, first)
    const c2 = classOf(subtable.classDef2, second)
    return subtable.class1Records[c1].class2Records[c2].valueRecord1.xAdvance
  }
  return undefined
}

/** The anchor `mark` attaches to `base` by. */
function baseAnchor(lookup: MarkBaseLookup, mark: number, base: number) {
  for (const subtable of lookup.subtables) {
    const m = coverageGlyphs(subtable.markCoverage).indexOf(mark)
    if (m < 0) continue
    const b = coverageGlyphs(subtable.baseCoverage).indexOf(base)
    const { markClass } = subtable.markArray.markRecords[m]
    return subtable.baseArray.records[b].anchors[markClass]
  }
  return undefined
}

function coverageGlyphs(coverage: Coverage): number[] {
  if (coverage.coverageFormat === 1) return coverage.glyphArray
  return coverage.rangeRecords.flatMap(({ startGlyphId, endGlyphId }) =>
    Array.from(
      { length: endGlyphId - startGlyphId + 1 },
      (_, i) => startGlyphId + i,
    ),
  )
}

function classOf(classDef: ClassDef, glyph: number): number {
  if (classDef.classFormat === 1) {
    return classDef.classValues[glyph - classDef.startGlyphId] ?? 0
  }
  const range = classDef.classRangeRecords.find(
    (r) => r.startGlyphId <= glyph && glyph <= r.endGlyphId,
  )
  return range?.classValue ?? 0
}
