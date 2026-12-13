import { Reader, Writer } from '@otfjs/buffer'
import { describe, expect, it } from 'vitest'

import {
  type Anchor,
  type Coverage,
  type GposTable,
  GposTableWriter,
  type Lookup,
  LookupFlag,
  type PairPosFormat1,
  type RawGposTable,
  type RawLookup,
  readGposTable,
  readRawGposTable,
  ValueFormat,
  writeGposTable,
  writeRawGposTable,
} from './gpos.js'

describe('GPOS', () => {
  it('reads pair kerning, with device offsets from the pair set', () => {
    // A PairPos format 1 subtable, by hand: glyph 1 followed by glyph 2
    // moves glyph 1's advance by -50, with a Device table for it
    const w = new Writer()
    w.u16(1) // posFormat
    w.u16(20) // coverage
    w.u16(0x44) // valueFormat1: xAdvance, xAdvDevice
    w.u16(0) // valueFormat2
    w.u16(1) // pairSetCount
    w.u16(12) // pairSets[0]
    // PairSet, at 12
    w.u16(1) // pairValueCount
    w.u16(2) // secondGlyph
    w.i16(-50) // xAdvance
    w.u16(14) // xAdvDevice, from the start of the pair set
    // Coverage, at 20
    w.u16(1) // coverageFormat
    w.u16(1) // glyphCount
    w.u16(1)
    // Device, at 26: sizes 12 to 13, 2 bits each
    w.u16(12)
    w.u16(13)
    w.u16(1)
    w.u16(0b01_11_0000_0000_0000) // +1, -1

    const pairPos = readSubtable(w, 2) as PairPosFormat1
    expect(pairPos.coverage).toEqual({ coverageFormat: 1, glyphArray: [1] })
    expect(pairPos.valueFormat1.value).toBe(0x44)
    expect(pairPos.pairSets[0].pairValueRecords).toEqual([
      {
        secondGlyph: 2,
        valueRecord1: {
          xAdvance: -50,
          xAdvDevice: {
            startSize: 12,
            endSize: 13,
            deltaFormat: 1,
            deltaValues: new Uint8Array([0x70, 0x00]),
          },
        },
        valueRecord2: {},
      },
    ])
  })

  it('round-trips every lookup type', () => {
    const table = everyLookupTable()
    const bytes = writeRawGposTable(table)
    expect(readRawGposTable(new Reader(bytes))).toEqual(table)
  })

  it('unwraps extension lookups', () => {
    const raw = everyLookupTable()
    const table = readGposTable(new Reader(writeRawGposTable(raw)))

    const extension = raw.lookupList!.lookups[8]
    if (extension.lookupType !== 9) throw new Error('expected an extension')
    const { subtable } = extension.subtables[0].extension
    expect(table.lookupList!.lookups[8]).toEqual({
      lookupType: 2,
      lookupFlag: extension.lookupFlag,
      subtables: [subtable],
    })
    // Without them, it reads back the same
    expect(readGposTable(new Reader(GposTableWriter.write(table)))).toEqual(
      table,
    )
  })

  it('writes subtables shared by several offsets once', () => {
    const coverage: Coverage = { coverageFormat: 1, glyphArray: [1, 2, 3] }
    const single = (n: number): Lookup => ({
      lookupType: 1,
      lookupFlag: new LookupFlag(),
      subtables: [
        {
          posFormat: 1,
          coverage,
          valueFormat: new ValueFormat(0x4),
          valueRecord: { xAdvance: n },
        },
      ],
    })
    const sizeWith = (lookups: Lookup[]) =>
      GposTableWriter.write({ ...emptyTable(), lookupList: { lookups } }).length

    // Each lookup adds 8 bytes, its offset and subtable 10, and not the
    // 10-byte coverage
    expect(sizeWith([single(1), single(2)]) - sizeWith([single(1)])).toBe(18)
  })

  it('throws for value records not matching their format', () => {
    const table = everyLookupTable()
    const pair = table.lookupList!.lookups[1]
    if (pair.lookupType !== 2 || pair.subtables[0].posFormat !== 1) {
      throw new Error('expected a pair lookup')
    }
    pair.subtables[0].pairSets[0].pairValueRecords[0].valueRecord1 = {
      xAdvance: -20,
      xPlacement: 5,
    }
    expect(() => writeGposTable(table)).toThrow(
      'xPlacement is only written when valueFormat.xPlacement',
    )
  })

  it('throws for anchors not matching the mark class count', () => {
    const table = everyLookupTable()
    const markBase = table.lookupList!.lookups[3]
    if (markBase.lookupType !== 4) throw new Error('expected mark to base')
    markBase.subtables[0].baseArray.records[0].anchors.push(null)
    expect(() => writeGposTable(table)).toThrow(
      'anchors has 3 items, but markClassCount is 2',
    )
  })
})

/** Reads `w`'s bytes as the only subtable of a lookup of `lookupType`. */
function readSubtable(w: Writer, lookupType: number) {
  const subtable = w.toBuffer()
  const lookup = new Writer()
  lookup.u16(lookupType)
  lookup.u16(0) // lookupFlag
  lookup.u16(1) // subTableCount
  lookup.u16(8) // subtables[0]
  lookup.buffer(subtable)

  const t = new Writer()
  t.u32(0x00010000)
  t.u16(0) // scriptList
  t.u16(0) // featureList
  t.u16(10) // lookupList
  t.u16(1) // lookupCount
  t.u16(4) // lookups[0], from the lookup list
  t.buffer(lookup)

  const table = readGposTable(new Reader(t.toBuffer()))
  return table.lookupList!.lookups[0].subtables[0]
}

function emptyTable(): GposTable {
  return {
    version: 0x00010000,
    scriptList: { scriptRecords: [] },
    featureList: { featureRecords: [] },
    lookupList: { lookups: [] },
  }
}

/**
 * A table with a lookup of each type, every subtable format, feature
 * parameters, and feature variations.
 */
function everyLookupTable(): RawGposTable {
  const coverage: Coverage = { coverageFormat: 1, glyphArray: [1, 2] }
  const ranges: Coverage = {
    coverageFormat: 2,
    rangeRecords: [{ startGlyphId: 3, endGlyphId: 5, startCoverageIndex: 0 }],
  }
  const anchor: Anchor = { anchorFormat: 1, xCoordinate: 10, yCoordinate: 20 }
  const device = {
    startSize: 10,
    endSize: 12,
    deltaFormat: 2,
    deltaValues: new Uint8Array([0x12, 0x30]),
  }
  const variationIndex = {
    startSize: 0,
    endSize: 3,
    deltaFormat: 0x8000,
    deltaValues: new Uint8Array(),
  }
  const flags = new LookupFlag()
  const marks = {
    markRecords: [
      { markClass: 0, markAnchor: anchor },
      {
        markClass: 1,
        markAnchor: { ...anchor, anchorFormat: 2 as const, anchorPoint: 4 },
      },
    ],
  }
  const lookupRecords = [{ sequenceIndex: 0, lookupListIndex: 0 }]

  const lookups: RawLookup[] = [
    {
      lookupType: 1,
      lookupFlag: flags,
      subtables: [
        {
          posFormat: 1,
          coverage,
          valueFormat: new ValueFormat(0x11),
          valueRecord: { xPlacement: -5, xPlaDevice: variationIndex },
        },
        {
          posFormat: 2,
          coverage: ranges,
          valueFormat: new ValueFormat(0x4),
          valueRecords: [{ xAdvance: 1 }, { xAdvance: 2 }, { xAdvance: 3 }],
        },
      ],
    },
    {
      lookupType: 2,
      lookupFlag: flags,
      subtables: [
        {
          posFormat: 1,
          coverage,
          valueFormat1: new ValueFormat(0x4),
          valueFormat2: new ValueFormat(0x1),
          pairSets: [
            {
              pairValueRecords: [
                {
                  secondGlyph: 2,
                  valueRecord1: { xAdvance: -20 },
                  valueRecord2: { xPlacement: 3 },
                },
              ],
            },
            { pairValueRecords: [] },
          ],
        },
        {
          posFormat: 2,
          coverage,
          valueFormat1: new ValueFormat(0x44),
          valueFormat2: new ValueFormat(),
          classDef1: { classFormat: 1, startGlyphId: 1, classValues: [0, 1] },
          classDef2: {
            classFormat: 2,
            classRangeRecords: [
              { startGlyphId: 1, endGlyphId: 9, classValue: 1 },
            ],
          },
          class2Count: 2,
          class1Records: [
            {
              class2Records: [
                {
                  valueRecord1: { xAdvance: 0, xAdvDevice: null },
                  valueRecord2: {},
                },
                {
                  valueRecord1: { xAdvance: -7, xAdvDevice: device },
                  valueRecord2: {},
                },
              ],
            },
            {
              class2Records: [
                {
                  valueRecord1: { xAdvance: 0, xAdvDevice: null },
                  valueRecord2: {},
                },
                {
                  valueRecord1: { xAdvance: 4, xAdvDevice: null },
                  valueRecord2: {},
                },
              ],
            },
          ],
        },
      ],
    },
    {
      lookupType: 3,
      lookupFlag: new LookupFlag(0x1),
      subtables: [
        {
          posFormat: 1,
          coverage,
          entryExitRecords: [
            { entryAnchor: null, exitAnchor: anchor },
            {
              entryAnchor: {
                anchorFormat: 3,
                xCoordinate: 1,
                yCoordinate: 2,
                xDevice: device,
                yDevice: null,
              },
              exitAnchor: null,
            },
          ],
        },
      ],
    },
    {
      lookupType: 4,
      lookupFlag: flags,
      subtables: [
        {
          posFormat: 1,
          markCoverage: coverage,
          baseCoverage: ranges,
          markClassCount: 2,
          markArray: marks,
          baseArray: {
            records: [
              { anchors: [anchor, null] },
              { anchors: [anchor, anchor] },
              { anchors: [null, anchor] },
            ],
          },
        },
      ],
    },
    {
      lookupType: 5,
      lookupFlag: flags,
      subtables: [
        {
          posFormat: 1,
          markCoverage: coverage,
          ligatureCoverage: coverage,
          markClassCount: 2,
          markArray: marks,
          ligatureArray: {
            ligatureAttaches: [
              { componentRecords: [{ anchors: [anchor, null] }] },
              {
                componentRecords: [
                  { anchors: [null, null] },
                  { anchors: [anchor, anchor] },
                ],
              },
            ],
          },
        },
      ],
    },
    {
      lookupType: 6,
      lookupFlag: new LookupFlag(0x10),
      markFilteringSet: 3,
      subtables: [
        {
          posFormat: 1,
          mark1Coverage: coverage,
          mark2Coverage: coverage,
          markClassCount: 2,
          mark1Array: marks,
          mark2Array: { records: [{ anchors: [anchor, anchor] }] },
        },
      ],
    },
    {
      lookupType: 7,
      lookupFlag: flags,
      subtables: [
        {
          format: 1,
          coverage,
          seqRuleSets: [
            {
              seqRules: [
                { inputSequence: [2, 3], seqLookupRecords: lookupRecords },
              ],
            },
            null,
          ],
        },
        {
          format: 2,
          coverage,
          classDef: { classFormat: 1, startGlyphId: 1, classValues: [1, 2] },
          classSeqRuleSets: [
            null,
            { seqRules: [{ inputSequence: [], seqLookupRecords: [] }] },
          ],
        },
        {
          format: 3,
          coverages: [coverage, ranges],
          seqLookupRecords: lookupRecords,
        },
      ],
    },
    {
      lookupType: 8,
      lookupFlag: flags,
      subtables: [
        {
          format: 1,
          coverage,
          chainedSeqRuleSets: [
            {
              chainedSeqRules: [
                {
                  backtrackSequence: [4],
                  inputSequence: [2],
                  lookaheadSequence: [5, 6],
                  seqLookupRecords: lookupRecords,
                },
              ],
            },
            null,
          ],
        },
        {
          format: 2,
          coverage,
          backtrackClassDef: null,
          inputClassDef: { classFormat: 1, startGlyphId: 1, classValues: [1] },
          lookaheadClassDef: {
            classFormat: 1,
            startGlyphId: 5,
            classValues: [1],
          },
          chainedClassSeqRuleSets: [
            null,
            {
              chainedSeqRules: [
                {
                  backtrackSequence: [],
                  inputSequence: [],
                  lookaheadSequence: [1],
                  seqLookupRecords: lookupRecords,
                },
              ],
            },
          ],
        },
        {
          format: 3,
          backtrackCoverages: [ranges],
          inputCoverages: [coverage],
          lookaheadCoverages: [],
          seqLookupRecords: lookupRecords,
        },
      ],
    },
    {
      lookupType: 9,
      lookupFlag: flags,
      subtables: [
        {
          posFormat: 1,
          extension: {
            extensionLookupType: 2,
            subtable: {
              posFormat: 1,
              coverage,
              valueFormat1: new ValueFormat(0x4),
              valueFormat2: new ValueFormat(),
              pairSets: [
                {
                  pairValueRecords: [
                    {
                      secondGlyph: 1,
                      valueRecord1: { xAdvance: 9 },
                      valueRecord2: {},
                    },
                  ],
                },
                { pairValueRecords: [] },
              ],
            },
          },
        },
      ],
    },
  ]

  const kern = { featureParams: null, lookupListIndices: [1, 8] }
  return {
    version: 0x00010001,
    scriptList: {
      scriptRecords: [
        {
          scriptTag: 'DFLT',
          script: {
            defaultLangSys: {
              requiredFeatureIndex: 0xffff,
              featureIndices: [0],
            },
            langSysRecords: [],
          },
        },
        {
          scriptTag: 'latn',
          script: {
            defaultLangSys: null,
            langSysRecords: [
              {
                langSysTag: 'TRK ',
                langSys: { requiredFeatureIndex: 2, featureIndices: [0, 1, 2] },
              },
            ],
          },
        },
      ],
    },
    featureList: {
      featureRecords: [
        { featureTag: 'kern', feature: kern },
        {
          featureTag: 'size',
          feature: {
            featureParams: {
              designSize: 100,
              subfamilyId: 1,
              subfamilyNameId: 256,
              rangeStart: 80,
              rangeEnd: 120,
            },
            lookupListIndices: [],
          },
        },
        {
          featureTag: 'ss01',
          feature: {
            featureParams: { version: 0, uiNameId: 257 },
            lookupListIndices: [0],
          },
        },
        {
          featureTag: 'cv01',
          feature: {
            featureParams: {
              format: 0,
              featUiLabelNameId: 258,
              featUiTooltipTextNameId: 0,
              sampleTextNameId: 0,
              numNamedParameters: 0,
              firstParamUiLabelNameId: 0,
              characters: [0x61, 0x1f600],
            },
            lookupListIndices: [3, 4, 5, 6, 7],
          },
        },
      ],
    },
    lookupList: { lookups },
    featureVariations: {
      featureVariationRecords: [
        {
          conditionSet: {
            conditions: [
              {
                format: 1,
                axisIndex: 0,
                filterRangeMinValue: 0.5,
                filterRangeMaxValue: 1,
              },
            ],
          },
          featureTableSubstitution: {
            substitutions: [
              {
                featureIndex: 0,
                alternateFeature: {
                  featureParams: null,
                  lookupListIndices: [1],
                },
              },
            ],
          },
        },
      ],
    },
  }
}
