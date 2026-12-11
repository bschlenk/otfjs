// https://learn.microsoft.com/en-us/typography/opentype/spec/gpos

import { s } from '@otfjs/buffer-gen/schema'

import {
  ChainedSequenceContext,
  ClassDef,
  Coverage,
  Device,
  FeatureList,
  FeatureVariations,
  ScriptList,
  SequenceContext,
} from './layout/common.js'

// https://learn.microsoft.com/en-us/typography/opentype/spec/chapter2#lookup-table
export const LookupFlag = s.flags('LookupFlag', s.u16(), {
  rightToLeft: 0,
  ignoreBaseGlyphs: 1,
  ignoreLigatures: 2,
  ignoreMarks: 3,
  useMarkFilteringSet: 4,
  markAttachmentTypeMask: [8, 8],
})

// Which fields a ValueRecord contains
export const ValueFormat = s.flags('ValueFormat', s.u16(), {
  xPlacement: 0,
  yPlacement: 1,
  xAdvance: 2,
  yAdvance: 3,
  xPlaDevice: 4,
  yPlaDevice: 5,
  xAdvDevice: 6,
  yAdvDevice: 7,
})

/**
 * Adjustments to a glyph's position and advance, in design units, and their
 * Device or VariationIndex tables. Which there are depends on a
 * `ValueFormat` stored elsewhere, which is passed in.
 */
const ValueRecord = s.struct(
  'ValueRecord',
  {
    xPlacement: s.when('$valueFormat.xPlacement', s.i16()),
    yPlacement: s.when('$valueFormat.yPlacement', s.i16()),
    xAdvance: s.when('$valueFormat.xAdvance', s.i16()),
    yAdvance: s.when('$valueFormat.yAdvance', s.i16()),
    xPlaDevice: s.when(
      '$valueFormat.xPlaDevice',
      s.offset16(Device, { nullable: true }),
    ),
    yPlaDevice: s.when(
      '$valueFormat.yPlaDevice',
      s.offset16(Device, { nullable: true }),
    ),
    xAdvDevice: s.when(
      '$valueFormat.xAdvDevice',
      s.offset16(Device, { nullable: true }),
    ),
    yAdvDevice: s.when(
      '$valueFormat.yAdvDevice',
      s.offset16(Device, { nullable: true }),
    ),
  },
  { args: { valueFormat: ValueFormat } },
)

// https://learn.microsoft.com/en-us/typography/opentype/spec/gpos#anchor-tables
const Anchor = s.format(
  'Anchor',
  s.u16(),
  {
    1: s.struct('AnchorFormat1', {
      xCoordinate: s.i16(),
      yCoordinate: s.i16(),
    }),
    // Snaps to a contour point of the hinted glyph
    2: s.struct('AnchorFormat2', {
      xCoordinate: s.i16(),
      yCoordinate: s.i16(),
      anchorPoint: s.u16(),
    }),
    3: s.struct('AnchorFormat3', {
      xCoordinate: s.i16(),
      yCoordinate: s.i16(),
      xDevice: s.offset16(Device, { nullable: true }),
      yDevice: s.offset16(Device, { nullable: true }),
    }),
  },
  { field: 'anchorFormat' },
)

const MarkRecord = s.struct('MarkRecord', {
  markClass: s.u16(),
  markAnchor: s.offset16(Anchor),
})

/** Each mark's class and the anchor it attaches by. */
const MarkArray = s.struct('MarkArray', {
  markCount: s.u16(),
  markRecords: s.array('markCount', MarkRecord),
})

/** A glyph's anchor for each mark class, null where it has none. */
const AnchorRecord = s.struct(
  'AnchorRecord',
  {
    anchors: s.array('markClassCount', s.offset16(Anchor, { nullable: true })),
  },
  { args: { markClassCount: s.u16() } },
)

/** Anchors for each base glyph, or each second mark, by mark class. */
const AnchorArray = s.struct(
  'AnchorArray',
  {
    count: s.u16(),
    records: s.array(
      'count',
      s.with(AnchorRecord, { markClassCount: '$markClassCount' }),
    ),
  },
  { args: { markClassCount: s.u16() } },
)

/** Anchors for each of a ligature's components, by mark class. */
const LigatureAttach = s.struct(
  'LigatureAttach',
  {
    componentCount: s.u16(),
    componentRecords: s.array(
      'componentCount',
      s.with(AnchorRecord, { markClassCount: '$markClassCount' }),
    ),
  },
  { args: { markClassCount: s.u16() } },
)

const LigatureArray = s.struct(
  'LigatureArray',
  {
    ligatureCount: s.u16(),
    ligatureAttaches: s.array(
      'ligatureCount',
      s.offset16(s.with(LigatureAttach, { markClassCount: '$markClassCount' })),
    ),
  },
  { args: { markClassCount: s.u16() } },
)

// Lookup type 1
const SinglePos = s.format(
  'SinglePos',
  s.u16(),
  {
    // One adjustment for every glyph in the coverage
    1: s.struct('SinglePosFormat1', {
      coverage: s.offset16(Coverage),
      valueFormat: ValueFormat,
      valueRecord: s.with(ValueRecord, { valueFormat: '$valueFormat' }),
    }),
    // An adjustment for each glyph in the coverage
    2: s.struct('SinglePosFormat2', {
      coverage: s.offset16(Coverage),
      valueFormat: ValueFormat,
      valueCount: s.u16(),
      valueRecords: s.array(
        'valueCount',
        s.with(ValueRecord, { valueFormat: '$valueFormat' }),
      ),
    }),
  },
  { field: 'posFormat' },
)

const PairValueRecord = s.struct(
  'PairValueRecord',
  {
    secondGlyph: s.u16(),
    valueRecord1: s.with(ValueRecord, { valueFormat: '$valueFormat1' }),
    valueRecord2: s.with(ValueRecord, { valueFormat: '$valueFormat2' }),
  },
  { args: { valueFormat1: ValueFormat, valueFormat2: ValueFormat } },
)

/** The pairs a first glyph forms, by second glyph. */
const PairSet = s.struct(
  'PairSet',
  {
    pairValueCount: s.u16(),
    pairValueRecords: s.array(
      'pairValueCount',
      s.with(PairValueRecord, {
        valueFormat1: '$valueFormat1',
        valueFormat2: '$valueFormat2',
      }),
    ),
  },
  { args: { valueFormat1: ValueFormat, valueFormat2: ValueFormat } },
)

const Class2Record = s.struct(
  'Class2Record',
  {
    valueRecord1: s.with(ValueRecord, { valueFormat: '$valueFormat1' }),
    valueRecord2: s.with(ValueRecord, { valueFormat: '$valueFormat2' }),
  },
  { args: { valueFormat1: ValueFormat, valueFormat2: ValueFormat } },
)

const Class1Record = s.struct(
  'Class1Record',
  {
    class2Records: s.array(
      'class2Count',
      s.with(Class2Record, {
        valueFormat1: '$valueFormat1',
        valueFormat2: '$valueFormat2',
      }),
    ),
  },
  {
    args: {
      valueFormat1: ValueFormat,
      valueFormat2: ValueFormat,
      class2Count: s.u16(),
    },
  },
)

// Lookup type 2
const PairPos = s.format(
  'PairPos',
  s.u16(),
  {
    // Pairs of glyphs
    1: s.struct('PairPosFormat1', {
      coverage: s.offset16(Coverage),
      valueFormat1: ValueFormat,
      valueFormat2: ValueFormat,
      pairSetCount: s.u16(),
      pairSets: s.array(
        'pairSetCount',
        s.offset16(
          s.with(PairSet, {
            valueFormat1: '$valueFormat1',
            valueFormat2: '$valueFormat2',
          }),
        ),
      ),
    }),
    // Pairs of classes, a matrix of every first class by every second
    2: s.struct('PairPosFormat2', {
      coverage: s.offset16(Coverage),
      valueFormat1: ValueFormat,
      valueFormat2: ValueFormat,
      classDef1: s.offset16(ClassDef),
      classDef2: s.offset16(ClassDef),
      class1Count: s.u16(),
      class2Count: s.u16(),
      class1Records: s.array(
        'class1Count',
        s.with(Class1Record, {
          valueFormat1: '$valueFormat1',
          valueFormat2: '$valueFormat2',
          class2Count: '$class2Count',
        }),
      ),
    }),
  },
  { field: 'posFormat' },
)

const EntryExitRecord = s.struct('EntryExitRecord', {
  entryAnchor: s.offset16(Anchor, { nullable: true }),
  exitAnchor: s.offset16(Anchor, { nullable: true }),
})

// Lookup type 3
const CursivePos = s.format(
  'CursivePos',
  s.u16(),
  {
    1: s.struct('CursivePosFormat1', {
      coverage: s.offset16(Coverage),
      entryExitCount: s.u16(),
      entryExitRecords: s.array('entryExitCount', EntryExitRecord),
    }),
  },
  { field: 'posFormat' },
)

// Lookup type 4
const MarkBasePos = s.format(
  'MarkBasePos',
  s.u16(),
  {
    1: s.struct('MarkBasePosFormat1', {
      markCoverage: s.offset16(Coverage),
      baseCoverage: s.offset16(Coverage),
      markClassCount: s.u16(),
      markArray: s.offset16(MarkArray),
      baseArray: s.offset16(
        s.with(AnchorArray, { markClassCount: '$markClassCount' }),
      ),
    }),
  },
  { field: 'posFormat' },
)

// Lookup type 5
const MarkLigPos = s.format(
  'MarkLigPos',
  s.u16(),
  {
    1: s.struct('MarkLigPosFormat1', {
      markCoverage: s.offset16(Coverage),
      ligatureCoverage: s.offset16(Coverage),
      markClassCount: s.u16(),
      markArray: s.offset16(MarkArray),
      ligatureArray: s.offset16(
        s.with(LigatureArray, { markClassCount: '$markClassCount' }),
      ),
    }),
  },
  { field: 'posFormat' },
)

// Lookup type 6
const MarkMarkPos = s.format(
  'MarkMarkPos',
  s.u16(),
  {
    1: s.struct('MarkMarkPosFormat1', {
      mark1Coverage: s.offset16(Coverage),
      mark2Coverage: s.offset16(Coverage),
      markClassCount: s.u16(),
      mark1Array: s.offset16(MarkArray),
      mark2Array: s.offset16(
        s.with(AnchorArray, { markClassCount: '$markClassCount' }),
      ),
    }),
  },
  { field: 'posFormat' },
)

// Lookup type 9, which holds a subtable of another type behind a 32-bit
// offset, for lookups too big for 16-bit ones. Only in the raw table:
// readGposTable unwraps these, and writeGposTable moves lookups behind them
// when they don't fit otherwise
const ExtensionPos = s.format(
  'ExtensionPos',
  s.u16(),
  {
    1: s.struct('ExtensionPosFormat1', {
      extension: s.format(
        'Extension',
        s.u16(),
        {
          1: s.struct('SingleExtension', {
            subtable: s.offset32(SinglePos),
          }),
          2: s.struct('PairExtension', {
            subtable: s.offset32(PairPos),
          }),
          3: s.struct('CursiveExtension', {
            subtable: s.offset32(CursivePos),
          }),
          4: s.struct('MarkBaseExtension', {
            subtable: s.offset32(MarkBasePos),
          }),
          5: s.struct('MarkLigExtension', {
            subtable: s.offset32(MarkLigPos),
          }),
          6: s.struct('MarkMarkExtension', {
            subtable: s.offset32(MarkMarkPos),
          }),
          7: s.struct('ContextExtension', {
            subtable: s.offset32(SequenceContext),
          }),
          8: s.struct('ChainedContextExtension', {
            subtable: s.offset32(ChainedSequenceContext),
          }),
        },
        { field: 'extensionLookupType' },
      ),
    }),
  },
  { field: 'posFormat' },
)

/** A lookup as stored, which may be an extension lookup. */
const RawLookup = s.format(
  'RawLookup',
  s.u16(),
  {
    1: lookup('SingleLookup', SinglePos),
    2: lookup('PairLookup', PairPos),
    3: lookup('CursiveLookup', CursivePos),
    4: lookup('MarkBaseLookup', MarkBasePos),
    5: lookup('MarkLigLookup', MarkLigPos),
    6: lookup('MarkMarkLookup', MarkMarkPos),
    7: lookup('ContextLookup', SequenceContext),
    8: lookup('ChainedContextLookup', ChainedSequenceContext),
    9: lookup('ExtensionLookup', ExtensionPos),
  },
  { field: 'lookupType' },
)

const RawLookupList = s.struct('RawLookupList', {
  lookupCount: s.u16(),
  lookups: s.array('lookupCount', s.offset16(RawLookup)),
})

/**
 * The GPOS table as stored, with extension lookups. `GposTable` is the
 * table with them unwrapped.
 */
export const RawGposTable = s.versioned('RawGposTable', s.u32(), {
  [0x00010000]: s.struct('RawGposTable10', {
    scriptList: s.offset16(ScriptList, { nullable: true }),
    featureList: s.offset16(FeatureList, { nullable: true }),
    lookupList: s.offset16(RawLookupList, { nullable: true }),
  }),
  [0x00010001]: s.struct('RawGposTable11', {
    scriptList: s.offset16(ScriptList, { nullable: true }),
    featureList: s.offset16(FeatureList, { nullable: true }),
    lookupList: s.offset16(RawLookupList, { nullable: true }),
    featureVariations: s.offset32(FeatureVariations, { nullable: true }),
  }),
})

/** A lookup of subtables of type `subtable`, by its `lookupType`. */
function lookup(name: string, subtable: Parameters<typeof s.offset16>[0]) {
  return s.struct(name, {
    lookupFlag: LookupFlag,
    subTableCount: s.u16(),
    subtables: s.array('subTableCount', s.offset16(subtable)),
    markFilteringSet: s.when('$lookupFlag.useMarkFilteringSet', s.u16()),
  })
}
