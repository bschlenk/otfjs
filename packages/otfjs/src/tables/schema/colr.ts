// https://learn.microsoft.com/en-us/typography/opentype/spec/colr

import { type FieldDef, s } from '@otfjs/buffer-gen/schema'

// Version 0: layers of glyphs, each filled with a palette color

const BaseGlyph = s.struct('BaseGlyph', {
  glyphId: s.u16(),
  firstLayerIndex: s.u16(),
  numLayers: s.u16(),
})

const Layer = s.struct('Layer', {
  glyphId: s.u16(),
  paletteIndex: s.u16(),
})

// Version 1: trees of paints

const ColorStop = s.struct('ColorStop', {
  stopOffset: s.f2dot14(),
  paletteIndex: s.u16(),
  alpha: s.f2dot14(),
})

const VarColorStop = s.struct('VarColorStop', {
  stopOffset: s.f2dot14(),
  paletteIndex: s.u16(),
  alpha: s.f2dot14(),
  varIndexBase: s.u32(),
})

const extend = s.typed(s.u8(), 'Extend', '../colr/colr.enums.js')

const ColorLine = s.struct('ColorLine', {
  extend,
  numStops: s.u16(),
  colorStops: s.array('numStops', ColorStop),
})

const VarColorLine = s.struct('VarColorLine', {
  extend,
  numStops: s.u16(),
  colorStops: s.array('numStops', VarColorStop),
})

// Named as @bschlenk/mat names them, so an Affine2x3 is a `mat.Matrix`.
// The spec calls them xx, yx, xy, yy, dx, dy: its yx, the y of the
// transformed x axis, is mat's xy, and its dx and dy are mat's tx and ty.
const affine = {
  xx: s.f16dot16(),
  xy: s.f16dot16(),
  yx: s.f16dot16(),
  yy: s.f16dot16(),
  tx: s.f16dot16(),
  ty: s.f16dot16(),
}

const Affine2x3 = s.struct('Affine2x3', affine)

const VarAffine2x3 = s.struct('VarAffine2x3', {
  ...affine,
  varIndexBase: s.u32(),
})

// The paint each transform paint applies to
const paint = s.offset24(() => Paint)

const center = { centerX: s.i16(), centerY: s.i16() }

/**
 * A paint's fields, then the same fields with a `varIndexBase`, which a
 * variable font's deltas apply to: each odd format is the variable version
 * of the format before it.
 */
function variable(
  name: string,
  fields: Record<string, FieldDef>,
  varFields: Record<string, FieldDef> = fields,
) {
  return [
    s.struct(name, fields),
    s.struct(name.replace(/^Paint/, 'PaintVar'), {
      ...varFields,
      varIndexBase: s.u32(),
    }),
  ] as const
}

const [PaintSolid, PaintVarSolid] = variable('PaintSolid', {
  paletteIndex: s.u16(),
  alpha: s.f2dot14(),
})

const linearGradient = {
  x0: s.i16(),
  y0: s.i16(),
  x1: s.i16(),
  y1: s.i16(),
  x2: s.i16(),
  y2: s.i16(),
}
const [PaintLinearGradient, PaintVarLinearGradient] = variable(
  'PaintLinearGradient',
  { colorLine: s.offset24(ColorLine), ...linearGradient },
  { colorLine: s.offset24(VarColorLine), ...linearGradient },
)

const radialGradient = {
  x0: s.i16(),
  y0: s.i16(),
  radius0: s.u16(),
  x1: s.i16(),
  y1: s.i16(),
  radius1: s.u16(),
}
const [PaintRadialGradient, PaintVarRadialGradient] = variable(
  'PaintRadialGradient',
  { colorLine: s.offset24(ColorLine), ...radialGradient },
  { colorLine: s.offset24(VarColorLine), ...radialGradient },
)

// Angles are in half turns, counter-clockwise
const sweepGradient = {
  ...center,
  startAngle: s.f2dot14(),
  endAngle: s.f2dot14(),
}
const [PaintSweepGradient, PaintVarSweepGradient] = variable(
  'PaintSweepGradient',
  { colorLine: s.offset24(ColorLine), ...sweepGradient },
  { colorLine: s.offset24(VarColorLine), ...sweepGradient },
)

const [PaintTranslate, PaintVarTranslate] = variable('PaintTranslate', {
  paint,
  dx: s.i16(),
  dy: s.i16(),
})

const scale = { scaleX: s.f2dot14(), scaleY: s.f2dot14() }
const [PaintScale, PaintVarScale] = variable('PaintScale', {
  paint,
  ...scale,
})
const [PaintScaleAroundCenter, PaintVarScaleAroundCenter] = variable(
  'PaintScaleAroundCenter',
  { paint, ...scale, ...center },
)
const [PaintScaleUniform, PaintVarScaleUniform] = variable(
  'PaintScaleUniform',
  { paint, scale: s.f2dot14() },
)
const [PaintScaleUniformAroundCenter, PaintVarScaleUniformAroundCenter] =
  variable('PaintScaleUniformAroundCenter', {
    paint,
    scale: s.f2dot14(),
    ...center,
  })

// Angles are in half turns, counter-clockwise
const [PaintRotate, PaintVarRotate] = variable('PaintRotate', {
  paint,
  angle: s.f2dot14(),
})
const [PaintRotateAroundCenter, PaintVarRotateAroundCenter] = variable(
  'PaintRotateAroundCenter',
  { paint, angle: s.f2dot14(), ...center },
)

const skew = { xSkewAngle: s.f2dot14(), ySkewAngle: s.f2dot14() }
const [PaintSkew, PaintVarSkew] = variable('PaintSkew', { paint, ...skew })
const [PaintSkewAroundCenter, PaintVarSkewAroundCenter] = variable(
  'PaintSkewAroundCenter',
  { paint, ...skew, ...center },
)

export const Paint = s.format('Paint', s.u8(), {
  // Layers from the layer list
  1: s.struct('PaintColrLayers', {
    numLayers: s.u8(),
    firstLayerIndex: s.u32(),
  }),
  2: PaintSolid,
  3: PaintVarSolid,
  4: PaintLinearGradient,
  5: PaintVarLinearGradient,
  6: PaintRadialGradient,
  7: PaintVarRadialGradient,
  8: PaintSweepGradient,
  9: PaintVarSweepGradient,
  // The paint, clipped to the glyph's outline
  10: s.struct('PaintGlyph', { paint, glyphId: s.u16() }),
  // Another base glyph's paint
  11: s.struct('PaintColrGlyph', { glyphId: s.u16() }),
  12: s.struct('PaintTransform', { paint, transform: s.offset24(Affine2x3) }),
  13: s.struct('PaintVarTransform', {
    paint,
    transform: s.offset24(VarAffine2x3),
  }),
  14: PaintTranslate,
  15: PaintVarTranslate,
  16: PaintScale,
  17: PaintVarScale,
  18: PaintScaleAroundCenter,
  19: PaintVarScaleAroundCenter,
  20: PaintScaleUniform,
  21: PaintVarScaleUniform,
  22: PaintScaleUniformAroundCenter,
  23: PaintVarScaleUniformAroundCenter,
  24: PaintRotate,
  25: PaintVarRotate,
  26: PaintRotateAroundCenter,
  27: PaintVarRotateAroundCenter,
  28: PaintSkew,
  29: PaintVarSkew,
  30: PaintSkewAroundCenter,
  31: PaintVarSkewAroundCenter,
  32: s.struct('PaintComposite', {
    sourcePaint: paint,
    compositeMode: s.typed(s.u8(), 'CompositeMode', '../colr/colr.enums.js'),
    backdropPaint: paint,
  }),
})

const BaseGlyphPaintRecord = s.struct('BaseGlyphPaintRecord', {
  glyphId: s.u16(),
  paint: s.offset32(Paint),
})

const BaseGlyphList = s.struct('BaseGlyphList', {
  numBaseGlyphPaintRecords: s.u32(),
  baseGlyphPaintRecords: s.array(
    'numBaseGlyphPaintRecords',
    BaseGlyphPaintRecord,
  ),
})

const LayerList = s.struct('LayerList', {
  numLayers: s.u32(),
  paints: s.array('numLayers', s.offset32(Paint)),
})

const clipBox = {
  xMin: s.i16(),
  yMin: s.i16(),
  xMax: s.i16(),
  yMax: s.i16(),
}

const ClipBox = s.format('ClipBox', s.u8(), {
  1: s.struct('ClipBoxFixed', clipBox),
  2: s.struct('ClipBoxVar', { ...clipBox, varIndexBase: s.u32() }),
})

const Clip = s.struct('Clip', {
  startGlyphId: s.u16(),
  endGlyphId: s.u16(),
  clipBox: s.offset24(ClipBox),
})

const ClipList = s.struct('ClipList', {
  _format: s.fixed(s.u8(), 1),
  numClips: s.u32(),
  clips: s.array('numClips', Clip),
})

// Variation data, shared with other tables' formats
// https://learn.microsoft.com/en-us/typography/opentype/spec/otvarcommonformats

const EntryFormat = s.flags('EntryFormat', s.u8(), {
  innerIndexBitCount: [0, 4],
  mapEntrySize: [4, 2],
})

// Maps a paint's varIndexBase, plus each field's position, to the item
// variation store's delta sets
const DeltaSetIndexMap = s.format('DeltaSetIndexMap', s.u8(), {
  0: s.struct('DeltaSetIndexMap0', {
    entryFormat: EntryFormat,
    mapCount: s.u16(),
    mapData: s.bytes('mapCount * (entryFormat.mapEntrySize + 1)'),
  }),
  1: s.struct('DeltaSetIndexMap1', {
    entryFormat: EntryFormat,
    mapCount: s.u32(),
    mapData: s.bytes('mapCount * (entryFormat.mapEntrySize + 1)'),
  }),
})

const RegionAxisCoordinates = s.struct('RegionAxisCoordinates', {
  startCoord: s.f2dot14(),
  peakCoord: s.f2dot14(),
  endCoord: s.f2dot14(),
})

const VariationRegionList = s.struct('VariationRegionList', {
  axisCount: s.u16(),
  regionCount: s.u16(),
  // Each region's coordinates on every axis, region by region
  regionAxes: s.array('regionCount * axisCount', RegionAxisCoordinates),
})

const WordDeltaCount = s.flags('WordDeltaCount', s.u16(), {
  wordCount: [0, 15],
  longWords: 15,
})

const ItemVariationData = s.struct('ItemVariationData', {
  itemCount: s.u16(),
  wordDeltaCount: WordDeltaCount,
  regionIndexCount: s.u16(),
  regionIndexes: s.array('regionIndexCount', s.u16()),
  // itemCount rows of deltas: wordCount words, then bytes, or longs then
  // words with longWords
  deltaSets: s.bytes(
    'itemCount * (wordDeltaCount.longWords' +
      ' ? wordDeltaCount.wordCount * 4' +
      ' + (regionIndexCount - wordDeltaCount.wordCount) * 2' +
      ' : wordDeltaCount.wordCount * 2' +
      ' + (regionIndexCount - wordDeltaCount.wordCount))',
  ),
})

const ItemVariationStore = s.struct('ItemVariationStore', {
  _format: s.fixed(s.u16(), 1),
  variationRegionList: s.offset32(VariationRegionList),
  itemVariationDataCount: s.u16(),
  itemVariationData: s.array(
    'itemVariationDataCount',
    s.offset32(ItemVariationData),
  ),
})

const v0 = {
  numBaseGlyphRecords: s.u16(),
  baseGlyphRecords: s.offset32(s.array('numBaseGlyphRecords', BaseGlyph), {
    nullable: true,
  }),
  layerRecords: s.offset32(s.array('numLayerRecords', Layer), {
    nullable: true,
  }),
  numLayerRecords: s.u16(),
}

export const ColrTable = s.versioned('ColrTable', s.u16(), {
  0: s.struct('ColrTable0', v0),
  1: s.struct('ColrTable1', {
    ...v0,
    baseGlyphList: s.offset32(BaseGlyphList, { nullable: true }),
    layerList: s.offset32(LayerList, { nullable: true }),
    clipList: s.offset32(ClipList, { nullable: true }),
    varIndexMap: s.offset32(DeltaSetIndexMap, { nullable: true }),
    itemVariationStore: s.offset32(ItemVariationStore, { nullable: true }),
  }),
})
