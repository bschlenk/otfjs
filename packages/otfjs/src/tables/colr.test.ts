import * as mat from '@bschlenk/mat'
import { Writer } from '@otfjs/buffer'
import { describe, expect, it } from 'vitest'

import { ColorRecordType, CompositeMode, Extend } from '../colr/colr.enums.js'
import { getColorGlyph } from '../fns/get-color-glyph.js'
import { hasColorGlyph } from '../fns/has-color-glyph.js'
import { buildFont } from '../font-builder.js'
import { FontHandle } from '../font-handle.js'
import { expectPointCloseTo } from '../test-utils.js'
import {
  type ColrTable1,
  ColrTableReader,
  ColrTableWriter,
  EntryFormat,
  type Paint,
  WordDeltaCount,
} from './colr.js'

describe('COLR transform paints', () => {
  it('reads PaintTransform (12) in Affine2x3 field order', () => {
    // xx, xy, yx, yy, tx, ty: a shear where x' = x + y
    const m = transformOf(12, (w) => {
      w.u24(7) // the Affine2x3 follows this paint's 7 bytes
      for (const n of [1, 0, 1, 1, 0, 0]) w.i32(n * 0x10000)
    })
    expectPoint(m, [0, 1], [1, 1])
  })

  it('reads PaintTranslate (14)', () => {
    const m = transformOf(14, (w) => {
      w.i16(5)
      w.i16(-3)
    })
    expectPoint(m, [1, 1], [6, -2])
  })

  it('reads PaintScale (16)', () => {
    const m = transformOf(16, (w) => {
      w.f2dot14(0.5)
      w.f2dot14(1.5)
    })
    expectPoint(m, [10, 10], [5, 15])
  })

  it('reads PaintScaleAroundCenter (18)', () => {
    const m = transformOf(18, (w) => {
      w.f2dot14(0.5)
      w.f2dot14(1.5)
      w.i16(10)
      w.i16(20)
    })
    expectPoint(m, [10, 20], [10, 20])
    expectPoint(m, [12, 22], [11, 23])
  })

  it('reads PaintScaleUniform (20)', () => {
    const m = transformOf(20, (w) => w.f2dot14(0.5))
    expectPoint(m, [10, 20], [5, 10])
  })

  it('reads PaintScaleUniformAroundCenter (22)', () => {
    const m = transformOf(22, (w) => {
      w.f2dot14(1.5)
      w.i16(10)
      w.i16(20)
    })
    expectPoint(m, [10, 20], [10, 20])
    expectPoint(m, [12, 20], [13, 20])
  })

  it('reads PaintRotate (24) counter-clockwise in half turns', () => {
    const m = transformOf(24, (w) => w.f2dot14(0.5))
    expectPoint(m, [1, 0], [0, 1])
  })

  it('reads PaintRotateAroundCenter (26)', () => {
    const m = transformOf(26, (w) => {
      w.f2dot14(0.5)
      w.i16(10)
      w.i16(0)
    })
    expectPoint(m, [10, 0], [10, 0])
    expectPoint(m, [11, 0], [10, 1])
  })

  it('reads PaintSkew (28), tilting the y axis counter-clockwise for x', () => {
    const m = transformOf(28, (w) => {
      w.f2dot14(0.25)
      w.f2dot14(0)
    })
    expectPoint(m, [0, 1], [-1, 1])
    expectPoint(m, [1, 0], [1, 0])
  })

  it('reads PaintSkewAroundCenter (30)', () => {
    const m = transformOf(30, (w) => {
      w.f2dot14(0)
      w.f2dot14(0.25)
      w.i16(10)
      w.i16(0)
    })
    expectPoint(m, [10, 0], [10, 0])
    expectPoint(m, [11, 0], [11, 1])
  })
})

describe('COLR table', () => {
  const solid: Paint = { format: 2, paletteIndex: 1, alpha: 1 }
  const varSolid: Paint = {
    format: 3,
    paletteIndex: 1,
    alpha: 1,
    varIndexBase: 0,
  }

  // Every part of a version 1 table, with paints shared between glyphs
  const table: ColrTable1 = {
    version: 1,
    numBaseGlyphRecords: 1,
    baseGlyphRecords: [{ glyphId: 9, firstLayerIndex: 0, numLayers: 1 }],
    layerRecords: [{ glyphId: 4, paletteIndex: 2 }],
    numLayerRecords: 1,
    baseGlyphList: {
      baseGlyphPaintRecords: [
        { glyphId: 1, paint: { format: 10, glyphId: 5, paint: solid } },
        {
          glyphId: 2,
          paint: {
            format: 13,
            paint: { format: 10, glyphId: 5, paint: varSolid },
            transform: {
              xx: 2,
              xy: 0,
              yx: 0,
              yy: 2,
              tx: 0.5,
              ty: -10,
              varIndexBase: 1,
            },
          },
        },
        {
          glyphId: 3,
          paint: {
            format: 32,
            sourcePaint: { format: 1, numLayers: 2, firstLayerIndex: 0 },
            compositeMode: CompositeMode.MULTIPLY,
            backdropPaint: {
              format: 7,
              colorLine: {
                extend: Extend.REFLECT,
                colorStops: [
                  { stopOffset: 0, paletteIndex: 0, alpha: 1, varIndexBase: 2 },
                  {
                    stopOffset: 1,
                    paletteIndex: 1,
                    alpha: 0.5,
                    varIndexBase: 3,
                  },
                ],
              },
              x0: 0,
              y0: 0,
              radius0: 10,
              x1: 5,
              y1: 5,
              radius1: 100,
              varIndexBase: 4,
            },
          },
        },
      ],
    },
    layerList: {
      paints: [
        { format: 10, glyphId: 6, paint: solid },
        { format: 11, glyphId: 1 },
      ],
    },
    clipList: {
      clips: [
        {
          startGlyphId: 1,
          endGlyphId: 3,
          clipBox: { format: 1, xMin: 0, yMin: -10, xMax: 500, yMax: 700 },
        },
        {
          startGlyphId: 9,
          endGlyphId: 9,
          clipBox: {
            format: 2,
            xMin: 0,
            yMin: 0,
            xMax: 100,
            yMax: 100,
            varIndexBase: 5,
          },
        },
      ],
    },
    varIndexMap: {
      format: 0,
      // 2-byte entries
      entryFormat: new EntryFormat(0x10),
      mapCount: 2,
      mapData: new Uint8Array([0, 1, 0, 2]),
    },
    itemVariationStore: {
      variationRegionList: {
        axisCount: 1,
        regionCount: 2,
        regionAxes: [
          { startCoord: 0, peakCoord: 1, endCoord: 1 },
          { startCoord: -1, peakCoord: -1, endCoord: 0 },
        ],
      },
      itemVariationData: [
        {
          itemCount: 2,
          // one word delta, then a byte delta, per row
          wordDeltaCount: new WordDeltaCount(1),
          regionIndexes: [0, 1],
          deltaSets: new Uint8Array([0, 10, 1, 0xff, 0xf6, 2]),
        },
      ],
    },
  }

  const font = (colr: ColrTable1) =>
    new FontHandle(buildFont({ tables: { COLR: ColrTableWriter.write(colr) } }))

  it('round-trips every part of a version 1 table', () => {
    expect(font(table).readTable(ColrTableReader)).toEqual(table)
  })

  it('writes paints shared between glyphs once', () => {
    const shared = ColrTableWriter.write(table)
    const unshared = ColrTableWriter.write({
      ...table,
      layerList: {
        paints: [
          { format: 10, glyphId: 6, paint: { ...solid } },
          { format: 11, glyphId: 1 },
        ],
      },
    })
    // Identical paints are shared whether or not they're the same object
    expect(unshared.length).toBe(shared.length)
  })

  it('reads variable paints like their static versions', () => {
    const f = font(table)
    const [transform] = getColorGlyph(f, 2)!
    expect(transform.format).toBe(ColorRecordType.TRANSFORM)
    expect(transform.children).toEqual(getColorGlyph(f, 1))
  })

  it('follows layers, other base glyphs, and version 0 layers', () => {
    const f = font(table)
    const [composite] = getColorGlyph(f, 3)!
    if (composite.format !== ColorRecordType.COMPOSITE) throw new Error()
    const [glyph6, glyph1] = composite.props.src
    expect(glyph6.props).toEqual({ glyphId: 6 })
    expect([glyph1]).toEqual(getColorGlyph(f, 1))
    expect(composite.props.dest[0].format).toBe(ColorRecordType.RADIAL_GRADIENT)

    expect(getColorGlyph(f, 9)).toEqual([
      {
        format: ColorRecordType.GLYPH,
        props: { glyphId: 4 },
        children: [
          {
            format: ColorRecordType.SOLID,
            props: { paletteIndex: 2, alpha: 1 },
            children: [],
          },
        ],
      },
    ])
  })

  it('says which glyphs have color', () => {
    const f = font(table)
    expect([1, 2, 3, 9].every((id) => hasColorGlyph(f, id))).toBe(true)
    expect(hasColorGlyph(f, 4)).toBe(false)
    expect(getColorGlyph(f, 4)).toBeNull()
  })
})

/**
 * The matrix a COLR v1 table reads for glyph 1, whose paint is a transform
 * paint in `format` wrapping a PaintGlyph and PaintSolid. `writeFields`
 * writes everything after the transform's child offset; the child follows.
 */
function transformOf(
  format: number,
  writeFields: (w: Writer) => void,
): mat.Matrix {
  const fields = new Writer()
  writeFields(fields)
  const fieldBytes = fields.toBuffer()

  const w = new Writer()
  w.u16(1) // version
  w.u16(0) // numBaseGlyphRecords
  w.u32(0) // baseGlyphRecordsOffset
  w.u32(0) // layerRecordsOffset
  w.u16(0) // numLayerRecords
  w.u32(34) // baseGlyphListOffset: right after this header
  w.u32(0) // layerListOffset
  w.u32(0) // clipListOffset
  w.u32(0) // varIndexMapOffset
  w.u32(0) // itemVariationStoreOffset

  // BaseGlyphList: glyph 1's paint is 10 bytes in, right after the list.
  w.u32(1)
  w.u16(1)
  w.u32(10)

  w.u8(format)
  w.u24(4 + fieldBytes.byteLength) // the child follows the fields
  w.buffer(fieldBytes)

  w.u8(10) // PaintGlyph
  w.u24(6) // its child follows it
  w.u16(2) // glyph 2

  w.u8(2) // PaintSolid
  w.u16(0) // palette index
  w.f2dot14(1) // alpha

  const font = new FontHandle(buildFont({ tables: { COLR: w.toBuffer() } }))
  const [layer] = getColorGlyph(font, 1)!
  if (layer.format !== ColorRecordType.TRANSFORM) {
    throw new Error(`expected a transform layer, got format ${layer.format}`)
  }
  expect(layer.children[0].format).toBe(ColorRecordType.GLYPH)
  return layer.props.matrix
}

function expectPoint(m: mat.Matrix, [x, y]: number[], [ex, ey]: number[]) {
  expectPointCloseTo(mat.transformPoint(m, { x, y }), ex, ey)
}
