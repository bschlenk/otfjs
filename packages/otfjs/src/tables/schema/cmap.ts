// https://learn.microsoft.com/en-us/typography/opentype/spec/cmap

import { s } from '@otfjs/buffer-gen/schema'

const SequentialMapGroup = s.struct('SequentialMapGroup', {
  startCharCode: s.u32(),
  endCharCode: s.u32(),
  startGlyphId: s.u32(
    'The glyph for `startCharCode`; the rest of the range follows on',
  ),
})

const ConstantMapGroup = s.struct('ConstantMapGroup', {
  startCharCode: s.u32(),
  endCharCode: s.u32(),
  glyphId: s.u32('The glyph for every character in the range'),
})

const UnicodeRange = s.struct('UnicodeRange', {
  startUnicodeValue: s.u24(),
  additionalCount: s.u8(
    'How many code points follow `startUnicodeValue` in the range',
  ),
})

const UVSMapping = s.struct('UVSMapping', {
  unicodeValue: s.u24(),
  glyphId: s.u16(),
})

const VariationSelectorRecord = s.struct('VariationSelectorRecord', {
  varSelector: s.u24(),
  defaultUVS: s.offset32(s.array(s.leadingCount(s.u32()), UnicodeRange), {
    nullable: true,
    doc: 'Base characters whose sequence with `varSelector` uses the same glyph as the character alone',
  }),
  nonDefaultUVS: s.offset32(s.array(s.leadingCount(s.u32()), UVSMapping), {
    nullable: true,
    doc: 'Base characters whose sequence with `varSelector` uses its own glyph',
  }),
})

// searchRange, entrySelector and rangeShift help binary search the segments
const searchRange = '2 * 2 ** Math.floor(Math.log2($endCodes.length))'

export const CmapSubtable = s.format('CmapSubtable', s.u16(), {
  // Byte encoding: one byte per character code
  0: s.struct('CmapSubtable0', {
    length: s.length(s.u16()),
    language: s.u16(),
    glyphIdArray: s.array('256', s.u8()),
  }),

  // High-byte mapping through table, for CJK encodings. Not parsed.
  2: s.struct('CmapSubtable2', {
    length: s.length(s.u16()),
    language: s.u16(),
    data: s.bytes('length - 6'),
  }),

  // Segment mapping to delta values, for the Unicode BMP
  4: s.struct('CmapSubtable4', {
    length: s.length(s.u16()),
    language: s.u16(),
    segCountX2: s.computed(s.u16(), '$endCodes.length * 2'),
    searchRange: s.computed(s.u16(), searchRange),
    entrySelector: s.computed(
      s.u16(),
      'Math.floor(Math.log2($endCodes.length))',
    ),
    rangeShift: s.computed(s.u16(), `$endCodes.length * 2 - ${searchRange}`),
    endCodes: s.array('segCountX2 / 2', s.u16()),
    _reservedPad: s.reserved(2),
    startCodes: s.array('segCountX2 / 2', s.u16()),
    idDeltas: s.array('segCountX2 / 2', s.i16()),
    idRangeOffsets: s.array('segCountX2 / 2', s.u16()),
    glyphIdArray: s.array('(length - 16 - segCountX2 * 4) / 2', s.u16()),
  }),

  // Trimmed table mapping: a dense run of 16-bit codes
  6: s.struct('CmapSubtable6', {
    length: s.length(s.u16()),
    language: s.u16(),
    firstCode: s.u16(),
    entryCount: s.u16(),
    glyphIdArray: s.array('entryCount', s.u16()),
  }),

  // Mixed 16-bit and 32-bit coverage. Not parsed.
  8: s.struct('CmapSubtable8', {
    _reserved: s.reserved(2),
    length: s.length(s.u32()),
    language: s.u32(),
    data: s.bytes('length - 12'),
  }),

  // Trimmed array: a dense run of 32-bit codes
  10: s.struct('CmapSubtable10', {
    _reserved: s.reserved(2),
    length: s.length(s.u32()),
    language: s.u32(),
    startCharCode: s.u32(),
    numChars: s.u32(),
    glyphIdArray: s.array('numChars', s.u16()),
  }),

  // Segmented coverage: ranges of 32-bit code points mapped to glyphs
  12: s.struct('CmapSubtable12', {
    _reserved: s.reserved(2),
    length: s.length(s.u32()),
    language: s.u32(),
    numGroups: s.u32(),
    groups: s.array('numGroups', SequentialMapGroup),
  }),

  // Many-to-one range mappings, like for last-resort fonts
  13: s.struct('CmapSubtable13', {
    _reserved: s.reserved(2),
    length: s.length(s.u32()),
    language: s.u32(),
    numGroups: s.u32(),
    groups: s.array('numGroups', ConstantMapGroup),
  }),

  // Unicode variation sequences: which glyph to use for a base character
  // followed by a variation selector (e.g. U+FE0E to ask for text style)
  14: s.struct('CmapSubtable14', {
    length: s.length(s.u32()),
    numVarSelectorRecords: s.u32(),
    varSelectorRecords: s.array(
      'numVarSelectorRecords',
      VariationSelectorRecord,
    ),
  }),
})

const EncodingRecord = s.struct('EncodingRecord', {
  platformId: s.typed(s.u16(), 'PlatformId', '../enums.js'),
  encodingId: s.u16(),
  subtable: s.offset32(CmapSubtable),
})

export const CmapTable = s.struct('CmapTable', {
  version: s.u16(),
  numTables: s.u16(),
  encodingRecords: s.array('numTables', EncodingRecord),
})
