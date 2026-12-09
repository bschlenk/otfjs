// The tables GPOS shares with GSUB, and with GDEF and others for coverage
// and class definitions. They live outside schema/ so the generator only
// writes them into the tables that use them.
// https://learn.microsoft.com/en-us/typography/opentype/spec/chapter2

import { s } from '@otfjs/buffer-gen/schema'

// Scripts and languages

const LangSys = s.struct('LangSys', {
  // lookupOrderOffset, reserved for a table that was never defined
  _lookupOrder: s.reserved(2),
  /** The index of a feature the language requires, or 0xffff for none. */
  requiredFeatureIndex: s.u16(),
  featureIndexCount: s.u16(),
  featureIndices: s.array('featureIndexCount', s.u16()),
})

const LangSysRecord = s.struct('LangSysRecord', {
  langSysTag: s.tag(),
  langSys: s.offset16(LangSys),
})

const Script = s.struct('Script', {
  defaultLangSys: s.offset16(LangSys, { nullable: true }),
  langSysCount: s.u16(),
  langSysRecords: s.array('langSysCount', LangSysRecord),
})

const ScriptRecord = s.struct('ScriptRecord', {
  scriptTag: s.tag(),
  script: s.offset16(Script),
})

export const ScriptList = s.struct('ScriptList', {
  scriptCount: s.u16(),
  scriptRecords: s.array('scriptCount', ScriptRecord),
})

// Features

/**
 * A feature's parameters depend on its tag, which the feature record
 * holds, so it's passed in.
 */
const Feature = s.struct(
  'Feature',
  {
    featureParams: s.offset16(
      s.custom('FeatureParams', '../layout/feature-params.js', {
        args: ['featureTag'],
      }),
      { nullable: true },
    ),
    lookupIndexCount: s.u16(),
    lookupListIndices: s.array('lookupIndexCount', s.u16()),
  },
  { args: { featureTag: s.tag() } },
)

const FeatureRecord = s.struct('FeatureRecord', {
  featureTag: s.tag(),
  feature: s.offset16(s.with(Feature, { featureTag: '$featureTag' })),
})

export const FeatureList = s.struct('FeatureList', {
  featureCount: s.u16(),
  featureRecords: s.array('featureCount', FeatureRecord),
})

// Coverage and class definitions

const RangeRecord = s.struct('RangeRecord', {
  startGlyphId: s.u16(),
  endGlyphId: s.u16(),
  /** The coverage index of `startGlyphId`. */
  startCoverageIndex: s.u16(),
})

/** The glyphs a subtable applies to, in the order of its records. */
export const Coverage = s.format(
  'Coverage',
  s.u16(),
  {
    1: s.struct('CoverageFormat1', {
      glyphCount: s.u16(),
      glyphArray: s.array('glyphCount', s.u16()),
    }),
    2: s.struct('CoverageFormat2', {
      rangeCount: s.u16(),
      rangeRecords: s.array('rangeCount', RangeRecord),
    }),
  },
  { field: 'coverageFormat' },
)

const ClassRangeRecord = s.struct('ClassRangeRecord', {
  startGlyphId: s.u16(),
  endGlyphId: s.u16(),
  classValue: s.u16(),
})

/** Glyphs' classes. Glyphs not listed are in class 0. */
export const ClassDef = s.format(
  'ClassDef',
  s.u16(),
  {
    1: s.struct('ClassDefFormat1', {
      startGlyphId: s.u16(),
      glyphCount: s.u16(),
      classValues: s.array('glyphCount', s.u16()),
    }),
    2: s.struct('ClassDefFormat2', {
      classRangeCount: s.u16(),
      classRangeRecords: s.array('classRangeCount', ClassRangeRecord),
    }),
  },
  { field: 'classFormat' },
)

/**
 * A Device table, with adjustments in pixels for a range of sizes, or,
 * with a `deltaFormat` of 0x8000, a VariationIndex table, whose
 * `startSize` and `endSize` are the outer and inner indices of its deltas
 * in the font's ItemVariationStore.
 */
export const Device = s.struct('Device', {
  startSize: s.u16(),
  endSize: s.u16(),
  deltaFormat: s.u16(),
  // Formats 1 to 3 pack 2, 4 or 8 bits per size into u16s
  deltaValues: s.bytes(
    'deltaFormat > 3 ? 0' +
      ' : ((((endSize - startSize + 1) << deltaFormat) + 15) >> 4) * 2',
  ),
})

// Contextual lookups, GPOS's types 7 and 8 and GSUB's 5 and 6

const SequenceLookupRecord = s.struct('SequenceLookupRecord', {
  /** The index of the input glyph to apply the lookup at. */
  sequenceIndex: s.u16(),
  lookupListIndex: s.u16(),
})

/**
 * A rule matching the glyphs, or classes, after the first: the coverage
 * table or rule set matched the first.
 */
const SequenceRule = s.struct('SequenceRule', {
  /** The number of glyphs in the sequence, including the first. */
  glyphCount: s.computed(s.u16(), '$inputSequence.length + 1'),
  seqLookupCount: s.u16(),
  inputSequence: s.array('glyphCount - 1', s.u16()),
  seqLookupRecords: s.array('seqLookupCount', SequenceLookupRecord),
})

const SequenceRuleSet = s.struct('SequenceRuleSet', {
  seqRuleCount: s.u16(),
  seqRules: s.array('seqRuleCount', s.offset16(SequenceRule)),
})

export const SequenceContext = s.format('SequenceContext', s.u16(), {
  1: s.struct('SequenceContextFormat1', {
    coverage: s.offset16(Coverage),
    seqRuleSetCount: s.u16(),
    seqRuleSets: s.array(
      'seqRuleSetCount',
      s.offset16(SequenceRuleSet, { nullable: true }),
    ),
  }),
  // Rules match classes rather than glyphs
  2: s.struct('SequenceContextFormat2', {
    coverage: s.offset16(Coverage),
    classDef: s.offset16(ClassDef),
    classSeqRuleSetCount: s.u16(),
    classSeqRuleSets: s.array(
      'classSeqRuleSetCount',
      s.offset16(SequenceRuleSet, { nullable: true }),
    ),
  }),
  3: s.struct('SequenceContextFormat3', {
    glyphCount: s.u16(),
    seqLookupCount: s.u16(),
    coverages: s.array('glyphCount', s.offset16(Coverage)),
    seqLookupRecords: s.array('seqLookupCount', SequenceLookupRecord),
  }),
})

const ChainedSequenceRule = s.struct('ChainedSequenceRule', {
  backtrackGlyphCount: s.u16(),
  backtrackSequence: s.array('backtrackGlyphCount', s.u16()),
  /** The number of input glyphs, including the first. */
  inputGlyphCount: s.computed(s.u16(), '$inputSequence.length + 1'),
  inputSequence: s.array('inputGlyphCount - 1', s.u16()),
  lookaheadGlyphCount: s.u16(),
  lookaheadSequence: s.array('lookaheadGlyphCount', s.u16()),
  seqLookupCount: s.u16(),
  seqLookupRecords: s.array('seqLookupCount', SequenceLookupRecord),
})

const ChainedSequenceRuleSet = s.struct('ChainedSequenceRuleSet', {
  chainedSeqRuleCount: s.u16(),
  chainedSeqRules: s.array(
    'chainedSeqRuleCount',
    s.offset16(ChainedSequenceRule),
  ),
})

export const ChainedSequenceContext = s.format(
  'ChainedSequenceContext',
  s.u16(),
  {
    1: s.struct('ChainedSequenceContextFormat1', {
      coverage: s.offset16(Coverage),
      chainedSeqRuleSetCount: s.u16(),
      chainedSeqRuleSets: s.array(
        'chainedSeqRuleSetCount',
        s.offset16(ChainedSequenceRuleSet, { nullable: true }),
      ),
    }),
    // Rules match classes rather than glyphs
    2: s.struct('ChainedSequenceContextFormat2', {
      coverage: s.offset16(Coverage),
      backtrackClassDef: s.offset16(ClassDef, { nullable: true }),
      inputClassDef: s.offset16(ClassDef),
      lookaheadClassDef: s.offset16(ClassDef, { nullable: true }),
      chainedClassSeqRuleSetCount: s.u16(),
      chainedClassSeqRuleSets: s.array(
        'chainedClassSeqRuleSetCount',
        s.offset16(ChainedSequenceRuleSet, { nullable: true }),
      ),
    }),
    3: s.struct('ChainedSequenceContextFormat3', {
      backtrackGlyphCount: s.u16(),
      backtrackCoverages: s.array('backtrackGlyphCount', s.offset16(Coverage)),
      inputGlyphCount: s.u16(),
      inputCoverages: s.array('inputGlyphCount', s.offset16(Coverage)),
      lookaheadGlyphCount: s.u16(),
      lookaheadCoverages: s.array('lookaheadGlyphCount', s.offset16(Coverage)),
      seqLookupCount: s.u16(),
      seqLookupRecords: s.array('seqLookupCount', SequenceLookupRecord),
    }),
  },
)

// Feature variations, which swap features in some regions of a variable
// font's design space

const Condition = s.format('Condition', s.u16(), {
  1: s.struct('ConditionFormat1', {
    axisIndex: s.u16(),
    filterRangeMinValue: s.f2dot14(),
    filterRangeMaxValue: s.f2dot14(),
  }),
})

const ConditionSet = s.struct('ConditionSet', {
  conditionCount: s.u16(),
  conditions: s.array('conditionCount', s.offset32(Condition)),
})

const FeatureTableSubstitutionRecord = s.struct(
  'FeatureTableSubstitutionRecord',
  {
    featureIndex: s.u16(),
    // The feature's tag is in the feature list, by its index, so parameters
    // can't be read here; a feature with them throws
    alternateFeature: s.offset32(s.with(Feature, { featureTag: "''" })),
  },
)

const FeatureTableSubstitution = s.struct('FeatureTableSubstitution', {
  _version: s.fixed(s.u32(), 0x00010000),
  substitutionCount: s.u16(),
  substitutions: s.array('substitutionCount', FeatureTableSubstitutionRecord),
})

const FeatureVariationRecord = s.struct('FeatureVariationRecord', {
  conditionSet: s.offset32(ConditionSet, { nullable: true }),
  featureTableSubstitution: s.offset32(FeatureTableSubstitution, {
    nullable: true,
  }),
})

export const FeatureVariations = s.struct('FeatureVariations', {
  _version: s.fixed(s.u32(), 0x00010000),
  featureVariationRecordCount: s.u32(),
  featureVariationRecords: s.array(
    'featureVariationRecordCount',
    FeatureVariationRecord,
  ),
})
