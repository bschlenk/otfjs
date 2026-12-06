import * as mat from '@bschlenk/mat'
import * as vec from '@bschlenk/vec'

import { type ColrIndex, getColrIndex } from '../colr/colr-index.js'
import { ColorRecordType } from '../enums.js'
import type { FontHandle } from '../font-handle.js'
import type { Paint } from '../tables/colr.js'
import type { ColorLayer, ColorRecordPropsMap } from '../types.js'

/**
 * The color glyph for `glyphId` from the font's COLR table, as a tree of
 * fills, glyphs, transforms and composites. Null if it has none.
 *
 * Variable paints are read at the font's default instance, ignoring their
 * deltas. Sweep gradients aren't supported, and throw.
 */
export function getColorGlyph(
  font: FontHandle,
  glyphId: number,
): ColorLayer[] | null {
  const index = getColrIndex(font)
  return index && colorGlyph(index, glyphId)
}

function colorGlyph(index: ColrIndex, glyphId: number): ColorLayer[] | null {
  const paint = index.paints.get(glyphId)
  if (paint) return visit(index, paint)

  const base = index.layers.get(glyphId)
  if (!base) return null

  const records = index.colr.layerRecords ?? []
  const layers: ColorLayer[] = []
  for (let i = 0; i < base.numLayers; ++i) {
    const { glyphId, paletteIndex } = records[base.firstLayerIndex + i]
    layers.push(
      layer(ColorRecordType.GLYPH, { glyphId }, [
        layer(ColorRecordType.SOLID, { paletteIndex, alpha: 1 }),
      ]),
    )
  }
  return layers
}

// https://learn.microsoft.com/en-us/typography/opentype/spec/colr#paint-tables
function visit(index: ColrIndex, paint: Paint): ColorLayer[] {
  switch (paint.format) {
    case 1: {
      const { colr } = index
      const paints = colr.version === 1 ? colr.layerList?.paints : undefined
      const layers: ColorLayer[] = []
      for (let i = 0; i < paint.numLayers; ++i) {
        const child = paints?.[paint.firstLayerIndex + i]
        if (child) layers.push(...visit(index, child))
      }
      return layers
    }

    case 2:
    case 3: {
      const { paletteIndex, alpha } = paint
      return [layer(ColorRecordType.SOLID, { paletteIndex, alpha })]
    }

    case 4:
    case 5: {
      const { colorLine } = paint
      const p0 = vec.vec(paint.x0, paint.y0)
      const p1 = vec.vec(paint.x1, paint.y1)
      const p2 = vec.vec(paint.x2, paint.y2)
      // An ill-formed gradient
      if (vec.equals(p0, p1) || vec.equals(p0, p2)) return []
      return [
        layer(ColorRecordType.LINEAR_GRADIENT, {
          p0,
          p1,
          p2,
          extend: colorLine.extend,
          stops: colorLine.colorStops,
        }),
      ]
    }

    case 6:
    case 7: {
      const { colorLine } = paint
      return [
        layer(ColorRecordType.RADIAL_GRADIENT, {
          p0: vec.vec(paint.x0, paint.y0),
          p1: vec.vec(paint.x1, paint.y1),
          r0: paint.radius0,
          r1: paint.radius1,
          extend: colorLine.extend,
          stops: colorLine.colorStops,
        }),
      ]
    }

    case 10: {
      const children = visit(index, paint.paint)
      return [
        layer(ColorRecordType.GLYPH, { glyphId: paint.glyphId }, children),
      ]
    }

    case 11:
      return colorGlyph(index, paint.glyphId) ?? []

    case 12:
    case 13: {
      const { xx, yx, xy, yy, dx, dy } = paint.transform
      return transform(index, paint.paint, mat.mat(xx, yx, xy, yy, dx, dy))
    }

    case 14:
    case 15:
      return transform(index, paint.paint, mat.translate(paint.dx, paint.dy))

    case 16:
    case 17:
      return transform(
        index,
        paint.paint,
        mat.scale(paint.scaleX, paint.scaleY),
      )

    case 18:
    case 19:
      return transform(
        index,
        paint.paint,
        mat.scaleAt(paint.scaleX, paint.scaleY, paint.centerX, paint.centerY),
      )

    case 20:
    case 21:
      return transform(index, paint.paint, mat.scale(paint.scale))

    case 22:
    case 23: {
      const { scale, centerX, centerY } = paint
      return transform(
        index,
        paint.paint,
        mat.scaleAt(scale, scale, centerX, centerY),
      )
    }

    // Angles are counter-clockwise half turns (1.0 is 180°)
    case 24:
    case 25:
      return transform(index, paint.paint, mat.rotate(paint.angle * Math.PI))

    case 26:
    case 27: {
      const { angle, centerX, centerY } = paint
      return transform(
        index,
        paint.paint,
        mat.rotateAt(angle * Math.PI, centerX, centerY),
      )
    }

    // A positive x angle tilts the y axis counter-clockwise, which is a
    // negative CSS-style skew, so it's negated, as fontTools does in
    // `PaintSkew.getTransform`
    case 28:
    case 29: {
      const x = -paint.xSkewAngle * Math.PI
      const y = paint.ySkewAngle * Math.PI
      return transform(index, paint.paint, mat.skew(x, y))
    }

    case 30:
    case 31: {
      const x = -paint.xSkewAngle * Math.PI
      const y = paint.ySkewAngle * Math.PI
      const { centerX, centerY } = paint
      return transform(index, paint.paint, mat.skewAt(x, y, centerX, centerY))
    }

    case 32:
      return [
        layer(ColorRecordType.COMPOSITE, {
          mode: paint.compositeMode,
          src: visit(index, paint.sourcePaint),
          dest: visit(index, paint.backdropPaint),
        }),
      ]

    default:
      throw new Error(`Unsupported COLR paint format ${paint.format}`)
  }
}

function transform(
  index: ColrIndex,
  paint: Paint,
  matrix: mat.Matrix,
): ColorLayer[] {
  const children = visit(index, paint)
  return [layer(ColorRecordType.TRANSFORM, { matrix }, children)]
}

function layer<T extends ColorRecordType>(
  format: T,
  props: ColorRecordPropsMap[T],
  children: ColorLayer[] = [],
) {
  return { format, props, children } as ColorLayer
}
