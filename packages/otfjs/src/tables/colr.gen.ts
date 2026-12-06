// This file is auto-generated from src/tables/schema/colr.ts.
// Run `pnpm generate` to regenerate. Do not edit manually.
import { type Reader, Writer } from '@otfjs/buffer'

import type { CompositeMode, Extend } from '../enums.js'

export class EntryFormat {
  value: number

  constructor(value = 0) {
    this.value = value
  }

  get innerIndexBitCount(): number {
    return (this.value >> 0) & 0xf
  }

  set innerIndexBitCount(n: number) {
    this.value = (this.value & ~(0xf << 0)) | ((n & 0xf) << 0)
  }

  get mapEntrySize(): number {
    return (this.value >> 4) & 0x3
  }

  set mapEntrySize(n: number) {
    this.value = (this.value & ~(0x3 << 4)) | ((n & 0x3) << 4)
  }

  toJSON() {
    return {
      value: this.value,
      innerIndexBitCount: this.innerIndexBitCount,
      mapEntrySize: this.mapEntrySize,
    }
  }
}

export function readEntryFormat(r_: Reader): EntryFormat {
  return new EntryFormat(r_.u8())
}

export class WordDeltaCount {
  value: number

  constructor(value = 0) {
    this.value = value
  }

  get wordCount(): number {
    return (this.value >> 0) & 0x7fff
  }

  set wordCount(n: number) {
    this.value = (this.value & ~(0x7fff << 0)) | ((n & 0x7fff) << 0)
  }

  get longWords(): boolean {
    return (this.value & 0x8000) !== 0
  }

  set longWords(on: boolean) {
    this.value = on ? this.value | 0x8000 : this.value & ~0x8000
  }

  toJSON() {
    return {
      value: this.value,
      wordCount: this.wordCount,
      longWords: this.longWords,
    }
  }
}

export function readWordDeltaCount(r_: Reader): WordDeltaCount {
  return new WordDeltaCount(r_.u16())
}

export interface ColrTable0 {
  version: 0x0000
  numBaseGlyphRecords: number
  baseGlyphRecords: BaseGlyph[] | null
  layerRecords: Layer[] | null
  numLayerRecords: number
}

export interface ColrTable1 {
  version: 0x0001
  numBaseGlyphRecords: number
  baseGlyphRecords: BaseGlyph[] | null
  layerRecords: Layer[] | null
  numLayerRecords: number
  baseGlyphList: BaseGlyphList | null
  layerList: LayerList | null
  clipList: ClipList | null
  varIndexMap: DeltaSetIndexMap | null
  itemVariationStore: ItemVariationStore | null
}

export type ColrTable = ColrTable0 | ColrTable1

export function readColrTable(r_: Reader): ColrTable {
  const version = r_.u16()
  switch (version) {
    case 0x0000: {
      const numBaseGlyphRecords = r_.u16()
      const baseGlyphRecordsOffset = r_.u32()
      const layerRecordsOffset = r_.u32()
      const numLayerRecords = r_.u16()
      const baseGlyphRecords =
        baseGlyphRecordsOffset ?
          r_
            .subtable(baseGlyphRecordsOffset)
            .array(numBaseGlyphRecords, readBaseGlyph)
        : null
      const layerRecords =
        layerRecordsOffset ?
          r_.subtable(layerRecordsOffset).array(numLayerRecords, readLayer)
        : null
      return {
        version,
        numBaseGlyphRecords,
        baseGlyphRecords,
        layerRecords,
        numLayerRecords,
      }
    }
    case 0x0001: {
      const numBaseGlyphRecords = r_.u16()
      const baseGlyphRecordsOffset = r_.u32()
      const layerRecordsOffset = r_.u32()
      const numLayerRecords = r_.u16()
      const baseGlyphListOffset = r_.u32()
      const layerListOffset = r_.u32()
      const clipListOffset = r_.u32()
      const varIndexMapOffset = r_.u32()
      const itemVariationStoreOffset = r_.u32()
      const baseGlyphRecords =
        baseGlyphRecordsOffset ?
          r_
            .subtable(baseGlyphRecordsOffset)
            .array(numBaseGlyphRecords, readBaseGlyph)
        : null
      const layerRecords =
        layerRecordsOffset ?
          r_.subtable(layerRecordsOffset).array(numLayerRecords, readLayer)
        : null
      const baseGlyphList =
        baseGlyphListOffset ?
          r_.follow(baseGlyphListOffset, readBaseGlyphList)
        : null
      const layerList =
        layerListOffset ? r_.follow(layerListOffset, readLayerList) : null
      const clipList =
        clipListOffset ? r_.follow(clipListOffset, readClipList) : null
      const varIndexMap =
        varIndexMapOffset ?
          r_.follow(varIndexMapOffset, readDeltaSetIndexMap)
        : null
      const itemVariationStore =
        itemVariationStoreOffset ?
          r_.follow(itemVariationStoreOffset, readItemVariationStore)
        : null
      return {
        version,
        numBaseGlyphRecords,
        baseGlyphRecords,
        layerRecords,
        numLayerRecords,
        baseGlyphList,
        layerList,
        clipList,
        varIndexMap,
        itemVariationStore,
      }
    }
    default:
      throw new Error(
        `Unknown ColrTable version: 0x${version.toString(16).toUpperCase()}`,
      )
  }
}

export function writeColrTable(d_: ColrTable): Uint8Array {
  switch (d_.version) {
    case 0x0000: {
      const w_ = new Writer()
      w_.table(() => {
        w_.u16(d_.version)
        w_.u16(d_.numBaseGlyphRecords)
        if (d_.baseGlyphRecords === null) {
          w_.u32(0)
        } else {
          const baseGlyphRecords = d_.baseGlyphRecords
          w_.offset32((w_) => {
            for (const item of baseGlyphRecords) {
              writeBaseGlyph(w_, item)
            }
          })
        }
        if (d_.layerRecords === null) {
          w_.u32(0)
        } else {
          const layerRecords = d_.layerRecords
          w_.offset32((w_) => {
            for (const item of layerRecords) {
              writeLayer(w_, item)
            }
          })
        }
        w_.u16(d_.numLayerRecords)
      })
      return w_.toBuffer()
    }
    case 0x0001: {
      const w_ = new Writer()
      w_.table(() => {
        w_.u16(d_.version)
        w_.u16(d_.numBaseGlyphRecords)
        if (d_.baseGlyphRecords === null) {
          w_.u32(0)
        } else {
          const baseGlyphRecords = d_.baseGlyphRecords
          w_.offset32((w_) => {
            for (const item of baseGlyphRecords) {
              writeBaseGlyph(w_, item)
            }
          })
        }
        if (d_.layerRecords === null) {
          w_.u32(0)
        } else {
          const layerRecords = d_.layerRecords
          w_.offset32((w_) => {
            for (const item of layerRecords) {
              writeLayer(w_, item)
            }
          })
        }
        w_.u16(d_.numLayerRecords)
        if (d_.baseGlyphList === null) {
          w_.u32(0)
        } else {
          const baseGlyphList = d_.baseGlyphList
          w_.offset32(
            (w_) => writeBaseGlyphList(w_, baseGlyphList),
            baseGlyphList,
          )
        }
        if (d_.layerList === null) {
          w_.u32(0)
        } else {
          const layerList = d_.layerList
          w_.offset32((w_) => writeLayerList(w_, layerList), layerList)
        }
        if (d_.clipList === null) {
          w_.u32(0)
        } else {
          const clipList = d_.clipList
          w_.offset32((w_) => writeClipList(w_, clipList), clipList)
        }
        if (d_.varIndexMap === null) {
          w_.u32(0)
        } else {
          const varIndexMap = d_.varIndexMap
          w_.offset32(
            (w_) => writeDeltaSetIndexMap(w_, varIndexMap),
            varIndexMap,
          )
        }
        if (d_.itemVariationStore === null) {
          w_.u32(0)
        } else {
          const itemVariationStore = d_.itemVariationStore
          w_.offset32(
            (w_) => writeItemVariationStore(w_, itemVariationStore),
            itemVariationStore,
          )
        }
      })
      return w_.toBuffer()
    }
    default:
      throw new Error(`Unknown ColrTable version`)
  }
}

export interface BaseGlyph {
  glyphId: number
  firstLayerIndex: number
  numLayers: number
}

export function readBaseGlyph(r_: Reader): BaseGlyph {
  const glyphId = r_.u16()
  const firstLayerIndex = r_.u16()
  const numLayers = r_.u16()

  return {
    glyphId,
    firstLayerIndex,
    numLayers,
  }
}

export function writeBaseGlyph(w_: Writer, d_: BaseGlyph): void {
  w_.u16(d_.glyphId)
  w_.u16(d_.firstLayerIndex)
  w_.u16(d_.numLayers)
}

export interface Layer {
  glyphId: number
  paletteIndex: number
}

export function readLayer(r_: Reader): Layer {
  const glyphId = r_.u16()
  const paletteIndex = r_.u16()

  return {
    glyphId,
    paletteIndex,
  }
}

export function writeLayer(w_: Writer, d_: Layer): void {
  w_.u16(d_.glyphId)
  w_.u16(d_.paletteIndex)
}

export interface BaseGlyphList {
  baseGlyphPaintRecords: BaseGlyphPaintRecord[]
}

export function readBaseGlyphList(r_: Reader): BaseGlyphList {
  const numBaseGlyphPaintRecords = r_.u32()
  const baseGlyphPaintRecords = r_.array(
    numBaseGlyphPaintRecords,
    readBaseGlyphPaintRecord,
  )

  return {
    baseGlyphPaintRecords,
  }
}

export function writeBaseGlyphList(w_: Writer, d_: BaseGlyphList): void {
  w_.u32(d_.baseGlyphPaintRecords.length)
  for (const item of d_.baseGlyphPaintRecords) {
    writeBaseGlyphPaintRecord(w_, item)
  }
}

export interface BaseGlyphPaintRecord {
  glyphId: number
  paint: Paint
}

export function readBaseGlyphPaintRecord(r_: Reader): BaseGlyphPaintRecord {
  const glyphId = r_.u16()
  const paintOffset = r_.u32()
  const paint = r_.follow(paintOffset, readPaint)

  return {
    glyphId,
    paint,
  }
}

export function writeBaseGlyphPaintRecord(
  w_: Writer,
  d_: BaseGlyphPaintRecord,
): void {
  w_.u16(d_.glyphId)
  w_.offset32((w_) => writePaint(w_, d_.paint), d_.paint)
}

export interface PaintColrLayers {
  format: 1
  numLayers: number
  firstLayerIndex: number
}

export interface PaintSolid {
  format: 2
  paletteIndex: number
  alpha: number
}

export interface PaintVarSolid {
  format: 3
  paletteIndex: number
  alpha: number
  varIndexBase: number
}

export interface PaintLinearGradient {
  format: 4
  colorLine: ColorLine
  x0: number
  y0: number
  x1: number
  y1: number
  x2: number
  y2: number
}

export interface PaintVarLinearGradient {
  format: 5
  colorLine: VarColorLine
  x0: number
  y0: number
  x1: number
  y1: number
  x2: number
  y2: number
  varIndexBase: number
}

export interface PaintRadialGradient {
  format: 6
  colorLine: ColorLine
  x0: number
  y0: number
  radius0: number
  x1: number
  y1: number
  radius1: number
}

export interface PaintVarRadialGradient {
  format: 7
  colorLine: VarColorLine
  x0: number
  y0: number
  radius0: number
  x1: number
  y1: number
  radius1: number
  varIndexBase: number
}

export interface PaintSweepGradient {
  format: 8
  colorLine: ColorLine
  centerX: number
  centerY: number
  startAngle: number
  endAngle: number
}

export interface PaintVarSweepGradient {
  format: 9
  colorLine: VarColorLine
  centerX: number
  centerY: number
  startAngle: number
  endAngle: number
  varIndexBase: number
}

export interface PaintGlyph {
  format: 10
  paint: Paint
  glyphId: number
}

export interface PaintColrGlyph {
  format: 11
  glyphId: number
}

export interface PaintTransform {
  format: 12
  paint: Paint
  transform: Affine2x3
}

export interface PaintVarTransform {
  format: 13
  paint: Paint
  transform: VarAffine2x3
}

export interface PaintTranslate {
  format: 14
  paint: Paint
  dx: number
  dy: number
}

export interface PaintVarTranslate {
  format: 15
  paint: Paint
  dx: number
  dy: number
  varIndexBase: number
}

export interface PaintScale {
  format: 16
  paint: Paint
  scaleX: number
  scaleY: number
}

export interface PaintVarScale {
  format: 17
  paint: Paint
  scaleX: number
  scaleY: number
  varIndexBase: number
}

export interface PaintScaleAroundCenter {
  format: 18
  paint: Paint
  scaleX: number
  scaleY: number
  centerX: number
  centerY: number
}

export interface PaintVarScaleAroundCenter {
  format: 19
  paint: Paint
  scaleX: number
  scaleY: number
  centerX: number
  centerY: number
  varIndexBase: number
}

export interface PaintScaleUniform {
  format: 20
  paint: Paint
  scale: number
}

export interface PaintVarScaleUniform {
  format: 21
  paint: Paint
  scale: number
  varIndexBase: number
}

export interface PaintScaleUniformAroundCenter {
  format: 22
  paint: Paint
  scale: number
  centerX: number
  centerY: number
}

export interface PaintVarScaleUniformAroundCenter {
  format: 23
  paint: Paint
  scale: number
  centerX: number
  centerY: number
  varIndexBase: number
}

export interface PaintRotate {
  format: 24
  paint: Paint
  angle: number
}

export interface PaintVarRotate {
  format: 25
  paint: Paint
  angle: number
  varIndexBase: number
}

export interface PaintRotateAroundCenter {
  format: 26
  paint: Paint
  angle: number
  centerX: number
  centerY: number
}

export interface PaintVarRotateAroundCenter {
  format: 27
  paint: Paint
  angle: number
  centerX: number
  centerY: number
  varIndexBase: number
}

export interface PaintSkew {
  format: 28
  paint: Paint
  xSkewAngle: number
  ySkewAngle: number
}

export interface PaintVarSkew {
  format: 29
  paint: Paint
  xSkewAngle: number
  ySkewAngle: number
  varIndexBase: number
}

export interface PaintSkewAroundCenter {
  format: 30
  paint: Paint
  xSkewAngle: number
  ySkewAngle: number
  centerX: number
  centerY: number
}

export interface PaintVarSkewAroundCenter {
  format: 31
  paint: Paint
  xSkewAngle: number
  ySkewAngle: number
  centerX: number
  centerY: number
  varIndexBase: number
}

export interface PaintComposite {
  format: 32
  sourcePaint: Paint
  compositeMode: CompositeMode
  backdropPaint: Paint
}

export type Paint =
  | PaintColrLayers
  | PaintSolid
  | PaintVarSolid
  | PaintLinearGradient
  | PaintVarLinearGradient
  | PaintRadialGradient
  | PaintVarRadialGradient
  | PaintSweepGradient
  | PaintVarSweepGradient
  | PaintGlyph
  | PaintColrGlyph
  | PaintTransform
  | PaintVarTransform
  | PaintTranslate
  | PaintVarTranslate
  | PaintScale
  | PaintVarScale
  | PaintScaleAroundCenter
  | PaintVarScaleAroundCenter
  | PaintScaleUniform
  | PaintVarScaleUniform
  | PaintScaleUniformAroundCenter
  | PaintVarScaleUniformAroundCenter
  | PaintRotate
  | PaintVarRotate
  | PaintRotateAroundCenter
  | PaintVarRotateAroundCenter
  | PaintSkew
  | PaintVarSkew
  | PaintSkewAroundCenter
  | PaintVarSkewAroundCenter
  | PaintComposite

export function readPaint(r_: Reader): Paint {
  const format = r_.u8()
  switch (format) {
    case 1: {
      const numLayers = r_.u8()
      const firstLayerIndex = r_.u32()
      return {
        format,
        numLayers,
        firstLayerIndex,
      }
    }
    case 2: {
      const paletteIndex = r_.u16()
      const alpha = r_.f2dot14()
      return {
        format,
        paletteIndex,
        alpha,
      }
    }
    case 3: {
      const paletteIndex = r_.u16()
      const alpha = r_.f2dot14()
      const varIndexBase = r_.u32()
      return {
        format,
        paletteIndex,
        alpha,
        varIndexBase,
      }
    }
    case 4: {
      const colorLineOffset = r_.u24()
      const x0 = r_.i16()
      const y0 = r_.i16()
      const x1 = r_.i16()
      const y1 = r_.i16()
      const x2 = r_.i16()
      const y2 = r_.i16()
      const colorLine = r_.follow(colorLineOffset, readColorLine)
      return {
        format,
        colorLine,
        x0,
        y0,
        x1,
        y1,
        x2,
        y2,
      }
    }
    case 5: {
      const colorLineOffset = r_.u24()
      const x0 = r_.i16()
      const y0 = r_.i16()
      const x1 = r_.i16()
      const y1 = r_.i16()
      const x2 = r_.i16()
      const y2 = r_.i16()
      const varIndexBase = r_.u32()
      const colorLine = r_.follow(colorLineOffset, readVarColorLine)
      return {
        format,
        colorLine,
        x0,
        y0,
        x1,
        y1,
        x2,
        y2,
        varIndexBase,
      }
    }
    case 6: {
      const colorLineOffset = r_.u24()
      const x0 = r_.i16()
      const y0 = r_.i16()
      const radius0 = r_.u16()
      const x1 = r_.i16()
      const y1 = r_.i16()
      const radius1 = r_.u16()
      const colorLine = r_.follow(colorLineOffset, readColorLine)
      return {
        format,
        colorLine,
        x0,
        y0,
        radius0,
        x1,
        y1,
        radius1,
      }
    }
    case 7: {
      const colorLineOffset = r_.u24()
      const x0 = r_.i16()
      const y0 = r_.i16()
      const radius0 = r_.u16()
      const x1 = r_.i16()
      const y1 = r_.i16()
      const radius1 = r_.u16()
      const varIndexBase = r_.u32()
      const colorLine = r_.follow(colorLineOffset, readVarColorLine)
      return {
        format,
        colorLine,
        x0,
        y0,
        radius0,
        x1,
        y1,
        radius1,
        varIndexBase,
      }
    }
    case 8: {
      const colorLineOffset = r_.u24()
      const centerX = r_.i16()
      const centerY = r_.i16()
      const startAngle = r_.f2dot14()
      const endAngle = r_.f2dot14()
      const colorLine = r_.follow(colorLineOffset, readColorLine)
      return {
        format,
        colorLine,
        centerX,
        centerY,
        startAngle,
        endAngle,
      }
    }
    case 9: {
      const colorLineOffset = r_.u24()
      const centerX = r_.i16()
      const centerY = r_.i16()
      const startAngle = r_.f2dot14()
      const endAngle = r_.f2dot14()
      const varIndexBase = r_.u32()
      const colorLine = r_.follow(colorLineOffset, readVarColorLine)
      return {
        format,
        colorLine,
        centerX,
        centerY,
        startAngle,
        endAngle,
        varIndexBase,
      }
    }
    case 10: {
      const paintOffset = r_.u24()
      const glyphId = r_.u16()
      const paint = r_.follow(paintOffset, readPaint)
      return {
        format,
        paint,
        glyphId,
      }
    }
    case 11: {
      const glyphId = r_.u16()
      return {
        format,
        glyphId,
      }
    }
    case 12: {
      const paintOffset = r_.u24()
      const transformOffset = r_.u24()
      const paint = r_.follow(paintOffset, readPaint)
      const transform = r_.follow(transformOffset, readAffine2x3)
      return {
        format,
        paint,
        transform,
      }
    }
    case 13: {
      const paintOffset = r_.u24()
      const transformOffset = r_.u24()
      const paint = r_.follow(paintOffset, readPaint)
      const transform = r_.follow(transformOffset, readVarAffine2x3)
      return {
        format,
        paint,
        transform,
      }
    }
    case 14: {
      const paintOffset = r_.u24()
      const dx = r_.i16()
      const dy = r_.i16()
      const paint = r_.follow(paintOffset, readPaint)
      return {
        format,
        paint,
        dx,
        dy,
      }
    }
    case 15: {
      const paintOffset = r_.u24()
      const dx = r_.i16()
      const dy = r_.i16()
      const varIndexBase = r_.u32()
      const paint = r_.follow(paintOffset, readPaint)
      return {
        format,
        paint,
        dx,
        dy,
        varIndexBase,
      }
    }
    case 16: {
      const paintOffset = r_.u24()
      const scaleX = r_.f2dot14()
      const scaleY = r_.f2dot14()
      const paint = r_.follow(paintOffset, readPaint)
      return {
        format,
        paint,
        scaleX,
        scaleY,
      }
    }
    case 17: {
      const paintOffset = r_.u24()
      const scaleX = r_.f2dot14()
      const scaleY = r_.f2dot14()
      const varIndexBase = r_.u32()
      const paint = r_.follow(paintOffset, readPaint)
      return {
        format,
        paint,
        scaleX,
        scaleY,
        varIndexBase,
      }
    }
    case 18: {
      const paintOffset = r_.u24()
      const scaleX = r_.f2dot14()
      const scaleY = r_.f2dot14()
      const centerX = r_.i16()
      const centerY = r_.i16()
      const paint = r_.follow(paintOffset, readPaint)
      return {
        format,
        paint,
        scaleX,
        scaleY,
        centerX,
        centerY,
      }
    }
    case 19: {
      const paintOffset = r_.u24()
      const scaleX = r_.f2dot14()
      const scaleY = r_.f2dot14()
      const centerX = r_.i16()
      const centerY = r_.i16()
      const varIndexBase = r_.u32()
      const paint = r_.follow(paintOffset, readPaint)
      return {
        format,
        paint,
        scaleX,
        scaleY,
        centerX,
        centerY,
        varIndexBase,
      }
    }
    case 20: {
      const paintOffset = r_.u24()
      const scale = r_.f2dot14()
      const paint = r_.follow(paintOffset, readPaint)
      return {
        format,
        paint,
        scale,
      }
    }
    case 21: {
      const paintOffset = r_.u24()
      const scale = r_.f2dot14()
      const varIndexBase = r_.u32()
      const paint = r_.follow(paintOffset, readPaint)
      return {
        format,
        paint,
        scale,
        varIndexBase,
      }
    }
    case 22: {
      const paintOffset = r_.u24()
      const scale = r_.f2dot14()
      const centerX = r_.i16()
      const centerY = r_.i16()
      const paint = r_.follow(paintOffset, readPaint)
      return {
        format,
        paint,
        scale,
        centerX,
        centerY,
      }
    }
    case 23: {
      const paintOffset = r_.u24()
      const scale = r_.f2dot14()
      const centerX = r_.i16()
      const centerY = r_.i16()
      const varIndexBase = r_.u32()
      const paint = r_.follow(paintOffset, readPaint)
      return {
        format,
        paint,
        scale,
        centerX,
        centerY,
        varIndexBase,
      }
    }
    case 24: {
      const paintOffset = r_.u24()
      const angle = r_.f2dot14()
      const paint = r_.follow(paintOffset, readPaint)
      return {
        format,
        paint,
        angle,
      }
    }
    case 25: {
      const paintOffset = r_.u24()
      const angle = r_.f2dot14()
      const varIndexBase = r_.u32()
      const paint = r_.follow(paintOffset, readPaint)
      return {
        format,
        paint,
        angle,
        varIndexBase,
      }
    }
    case 26: {
      const paintOffset = r_.u24()
      const angle = r_.f2dot14()
      const centerX = r_.i16()
      const centerY = r_.i16()
      const paint = r_.follow(paintOffset, readPaint)
      return {
        format,
        paint,
        angle,
        centerX,
        centerY,
      }
    }
    case 27: {
      const paintOffset = r_.u24()
      const angle = r_.f2dot14()
      const centerX = r_.i16()
      const centerY = r_.i16()
      const varIndexBase = r_.u32()
      const paint = r_.follow(paintOffset, readPaint)
      return {
        format,
        paint,
        angle,
        centerX,
        centerY,
        varIndexBase,
      }
    }
    case 28: {
      const paintOffset = r_.u24()
      const xSkewAngle = r_.f2dot14()
      const ySkewAngle = r_.f2dot14()
      const paint = r_.follow(paintOffset, readPaint)
      return {
        format,
        paint,
        xSkewAngle,
        ySkewAngle,
      }
    }
    case 29: {
      const paintOffset = r_.u24()
      const xSkewAngle = r_.f2dot14()
      const ySkewAngle = r_.f2dot14()
      const varIndexBase = r_.u32()
      const paint = r_.follow(paintOffset, readPaint)
      return {
        format,
        paint,
        xSkewAngle,
        ySkewAngle,
        varIndexBase,
      }
    }
    case 30: {
      const paintOffset = r_.u24()
      const xSkewAngle = r_.f2dot14()
      const ySkewAngle = r_.f2dot14()
      const centerX = r_.i16()
      const centerY = r_.i16()
      const paint = r_.follow(paintOffset, readPaint)
      return {
        format,
        paint,
        xSkewAngle,
        ySkewAngle,
        centerX,
        centerY,
      }
    }
    case 31: {
      const paintOffset = r_.u24()
      const xSkewAngle = r_.f2dot14()
      const ySkewAngle = r_.f2dot14()
      const centerX = r_.i16()
      const centerY = r_.i16()
      const varIndexBase = r_.u32()
      const paint = r_.follow(paintOffset, readPaint)
      return {
        format,
        paint,
        xSkewAngle,
        ySkewAngle,
        centerX,
        centerY,
        varIndexBase,
      }
    }
    case 32: {
      const sourcePaintOffset = r_.u24()
      const compositeMode = r_.u8()
      const backdropPaintOffset = r_.u24()
      const sourcePaint = r_.follow(sourcePaintOffset, readPaint)
      const backdropPaint = r_.follow(backdropPaintOffset, readPaint)
      return {
        format,
        sourcePaint,
        compositeMode,
        backdropPaint,
      }
    }
    default:
      throw new Error(`Unknown Paint format: ${format}`)
  }
}

export function writePaint(w_: Writer, d_: Paint): void {
  switch (d_.format) {
    case 1: {
      w_.u8(d_.format)
      w_.u8(d_.numLayers)
      w_.u32(d_.firstLayerIndex)
      return
    }
    case 2: {
      w_.u8(d_.format)
      w_.u16(d_.paletteIndex)
      w_.f2dot14(d_.alpha)
      return
    }
    case 3: {
      w_.u8(d_.format)
      w_.u16(d_.paletteIndex)
      w_.f2dot14(d_.alpha)
      w_.u32(d_.varIndexBase)
      return
    }
    case 4: {
      w_.u8(d_.format)
      w_.offset24((w_) => writeColorLine(w_, d_.colorLine), d_.colorLine)
      w_.i16(d_.x0)
      w_.i16(d_.y0)
      w_.i16(d_.x1)
      w_.i16(d_.y1)
      w_.i16(d_.x2)
      w_.i16(d_.y2)
      return
    }
    case 5: {
      w_.u8(d_.format)
      w_.offset24((w_) => writeVarColorLine(w_, d_.colorLine), d_.colorLine)
      w_.i16(d_.x0)
      w_.i16(d_.y0)
      w_.i16(d_.x1)
      w_.i16(d_.y1)
      w_.i16(d_.x2)
      w_.i16(d_.y2)
      w_.u32(d_.varIndexBase)
      return
    }
    case 6: {
      w_.u8(d_.format)
      w_.offset24((w_) => writeColorLine(w_, d_.colorLine), d_.colorLine)
      w_.i16(d_.x0)
      w_.i16(d_.y0)
      w_.u16(d_.radius0)
      w_.i16(d_.x1)
      w_.i16(d_.y1)
      w_.u16(d_.radius1)
      return
    }
    case 7: {
      w_.u8(d_.format)
      w_.offset24((w_) => writeVarColorLine(w_, d_.colorLine), d_.colorLine)
      w_.i16(d_.x0)
      w_.i16(d_.y0)
      w_.u16(d_.radius0)
      w_.i16(d_.x1)
      w_.i16(d_.y1)
      w_.u16(d_.radius1)
      w_.u32(d_.varIndexBase)
      return
    }
    case 8: {
      w_.u8(d_.format)
      w_.offset24((w_) => writeColorLine(w_, d_.colorLine), d_.colorLine)
      w_.i16(d_.centerX)
      w_.i16(d_.centerY)
      w_.f2dot14(d_.startAngle)
      w_.f2dot14(d_.endAngle)
      return
    }
    case 9: {
      w_.u8(d_.format)
      w_.offset24((w_) => writeVarColorLine(w_, d_.colorLine), d_.colorLine)
      w_.i16(d_.centerX)
      w_.i16(d_.centerY)
      w_.f2dot14(d_.startAngle)
      w_.f2dot14(d_.endAngle)
      w_.u32(d_.varIndexBase)
      return
    }
    case 10: {
      w_.u8(d_.format)
      w_.offset24((w_) => writePaint(w_, d_.paint), d_.paint)
      w_.u16(d_.glyphId)
      return
    }
    case 11: {
      w_.u8(d_.format)
      w_.u16(d_.glyphId)
      return
    }
    case 12: {
      w_.u8(d_.format)
      w_.offset24((w_) => writePaint(w_, d_.paint), d_.paint)
      w_.offset24((w_) => writeAffine2x3(w_, d_.transform), d_.transform)
      return
    }
    case 13: {
      w_.u8(d_.format)
      w_.offset24((w_) => writePaint(w_, d_.paint), d_.paint)
      w_.offset24((w_) => writeVarAffine2x3(w_, d_.transform), d_.transform)
      return
    }
    case 14: {
      w_.u8(d_.format)
      w_.offset24((w_) => writePaint(w_, d_.paint), d_.paint)
      w_.i16(d_.dx)
      w_.i16(d_.dy)
      return
    }
    case 15: {
      w_.u8(d_.format)
      w_.offset24((w_) => writePaint(w_, d_.paint), d_.paint)
      w_.i16(d_.dx)
      w_.i16(d_.dy)
      w_.u32(d_.varIndexBase)
      return
    }
    case 16: {
      w_.u8(d_.format)
      w_.offset24((w_) => writePaint(w_, d_.paint), d_.paint)
      w_.f2dot14(d_.scaleX)
      w_.f2dot14(d_.scaleY)
      return
    }
    case 17: {
      w_.u8(d_.format)
      w_.offset24((w_) => writePaint(w_, d_.paint), d_.paint)
      w_.f2dot14(d_.scaleX)
      w_.f2dot14(d_.scaleY)
      w_.u32(d_.varIndexBase)
      return
    }
    case 18: {
      w_.u8(d_.format)
      w_.offset24((w_) => writePaint(w_, d_.paint), d_.paint)
      w_.f2dot14(d_.scaleX)
      w_.f2dot14(d_.scaleY)
      w_.i16(d_.centerX)
      w_.i16(d_.centerY)
      return
    }
    case 19: {
      w_.u8(d_.format)
      w_.offset24((w_) => writePaint(w_, d_.paint), d_.paint)
      w_.f2dot14(d_.scaleX)
      w_.f2dot14(d_.scaleY)
      w_.i16(d_.centerX)
      w_.i16(d_.centerY)
      w_.u32(d_.varIndexBase)
      return
    }
    case 20: {
      w_.u8(d_.format)
      w_.offset24((w_) => writePaint(w_, d_.paint), d_.paint)
      w_.f2dot14(d_.scale)
      return
    }
    case 21: {
      w_.u8(d_.format)
      w_.offset24((w_) => writePaint(w_, d_.paint), d_.paint)
      w_.f2dot14(d_.scale)
      w_.u32(d_.varIndexBase)
      return
    }
    case 22: {
      w_.u8(d_.format)
      w_.offset24((w_) => writePaint(w_, d_.paint), d_.paint)
      w_.f2dot14(d_.scale)
      w_.i16(d_.centerX)
      w_.i16(d_.centerY)
      return
    }
    case 23: {
      w_.u8(d_.format)
      w_.offset24((w_) => writePaint(w_, d_.paint), d_.paint)
      w_.f2dot14(d_.scale)
      w_.i16(d_.centerX)
      w_.i16(d_.centerY)
      w_.u32(d_.varIndexBase)
      return
    }
    case 24: {
      w_.u8(d_.format)
      w_.offset24((w_) => writePaint(w_, d_.paint), d_.paint)
      w_.f2dot14(d_.angle)
      return
    }
    case 25: {
      w_.u8(d_.format)
      w_.offset24((w_) => writePaint(w_, d_.paint), d_.paint)
      w_.f2dot14(d_.angle)
      w_.u32(d_.varIndexBase)
      return
    }
    case 26: {
      w_.u8(d_.format)
      w_.offset24((w_) => writePaint(w_, d_.paint), d_.paint)
      w_.f2dot14(d_.angle)
      w_.i16(d_.centerX)
      w_.i16(d_.centerY)
      return
    }
    case 27: {
      w_.u8(d_.format)
      w_.offset24((w_) => writePaint(w_, d_.paint), d_.paint)
      w_.f2dot14(d_.angle)
      w_.i16(d_.centerX)
      w_.i16(d_.centerY)
      w_.u32(d_.varIndexBase)
      return
    }
    case 28: {
      w_.u8(d_.format)
      w_.offset24((w_) => writePaint(w_, d_.paint), d_.paint)
      w_.f2dot14(d_.xSkewAngle)
      w_.f2dot14(d_.ySkewAngle)
      return
    }
    case 29: {
      w_.u8(d_.format)
      w_.offset24((w_) => writePaint(w_, d_.paint), d_.paint)
      w_.f2dot14(d_.xSkewAngle)
      w_.f2dot14(d_.ySkewAngle)
      w_.u32(d_.varIndexBase)
      return
    }
    case 30: {
      w_.u8(d_.format)
      w_.offset24((w_) => writePaint(w_, d_.paint), d_.paint)
      w_.f2dot14(d_.xSkewAngle)
      w_.f2dot14(d_.ySkewAngle)
      w_.i16(d_.centerX)
      w_.i16(d_.centerY)
      return
    }
    case 31: {
      w_.u8(d_.format)
      w_.offset24((w_) => writePaint(w_, d_.paint), d_.paint)
      w_.f2dot14(d_.xSkewAngle)
      w_.f2dot14(d_.ySkewAngle)
      w_.i16(d_.centerX)
      w_.i16(d_.centerY)
      w_.u32(d_.varIndexBase)
      return
    }
    case 32: {
      w_.u8(d_.format)
      w_.offset24((w_) => writePaint(w_, d_.sourcePaint), d_.sourcePaint)
      w_.u8(d_.compositeMode)
      w_.offset24((w_) => writePaint(w_, d_.backdropPaint), d_.backdropPaint)
      return
    }
    default:
      throw new Error(`Unknown Paint format`)
  }
}

export interface ColorLine {
  extend: Extend
  colorStops: ColorStop[]
}

export function readColorLine(r_: Reader): ColorLine {
  const extend = r_.u8()
  const numStops = r_.u16()
  const colorStops = r_.array(numStops, readColorStop)

  return {
    extend,
    colorStops,
  }
}

export function writeColorLine(w_: Writer, d_: ColorLine): void {
  w_.u8(d_.extend)
  w_.u16(d_.colorStops.length)
  for (const item of d_.colorStops) {
    writeColorStop(w_, item)
  }
}

export interface ColorStop {
  stopOffset: number
  paletteIndex: number
  alpha: number
}

export function readColorStop(r_: Reader): ColorStop {
  const stopOffset = r_.f2dot14()
  const paletteIndex = r_.u16()
  const alpha = r_.f2dot14()

  return {
    stopOffset,
    paletteIndex,
    alpha,
  }
}

export function writeColorStop(w_: Writer, d_: ColorStop): void {
  w_.f2dot14(d_.stopOffset)
  w_.u16(d_.paletteIndex)
  w_.f2dot14(d_.alpha)
}

export interface VarColorLine {
  extend: Extend
  colorStops: VarColorStop[]
}

export function readVarColorLine(r_: Reader): VarColorLine {
  const extend = r_.u8()
  const numStops = r_.u16()
  const colorStops = r_.array(numStops, readVarColorStop)

  return {
    extend,
    colorStops,
  }
}

export function writeVarColorLine(w_: Writer, d_: VarColorLine): void {
  w_.u8(d_.extend)
  w_.u16(d_.colorStops.length)
  for (const item of d_.colorStops) {
    writeVarColorStop(w_, item)
  }
}

export interface VarColorStop {
  stopOffset: number
  paletteIndex: number
  alpha: number
  varIndexBase: number
}

export function readVarColorStop(r_: Reader): VarColorStop {
  const stopOffset = r_.f2dot14()
  const paletteIndex = r_.u16()
  const alpha = r_.f2dot14()
  const varIndexBase = r_.u32()

  return {
    stopOffset,
    paletteIndex,
    alpha,
    varIndexBase,
  }
}

export function writeVarColorStop(w_: Writer, d_: VarColorStop): void {
  w_.f2dot14(d_.stopOffset)
  w_.u16(d_.paletteIndex)
  w_.f2dot14(d_.alpha)
  w_.u32(d_.varIndexBase)
}

export interface Affine2x3 {
  xx: number
  yx: number
  xy: number
  yy: number
  dx: number
  dy: number
}

export function readAffine2x3(r_: Reader): Affine2x3 {
  const xx = r_.f16dot16()
  const yx = r_.f16dot16()
  const xy = r_.f16dot16()
  const yy = r_.f16dot16()
  const dx = r_.f16dot16()
  const dy = r_.f16dot16()

  return {
    xx,
    yx,
    xy,
    yy,
    dx,
    dy,
  }
}

export function writeAffine2x3(w_: Writer, d_: Affine2x3): void {
  w_.f16dot16(d_.xx)
  w_.f16dot16(d_.yx)
  w_.f16dot16(d_.xy)
  w_.f16dot16(d_.yy)
  w_.f16dot16(d_.dx)
  w_.f16dot16(d_.dy)
}

export interface VarAffine2x3 {
  xx: number
  yx: number
  xy: number
  yy: number
  dx: number
  dy: number
  varIndexBase: number
}

export function readVarAffine2x3(r_: Reader): VarAffine2x3 {
  const xx = r_.f16dot16()
  const yx = r_.f16dot16()
  const xy = r_.f16dot16()
  const yy = r_.f16dot16()
  const dx = r_.f16dot16()
  const dy = r_.f16dot16()
  const varIndexBase = r_.u32()

  return {
    xx,
    yx,
    xy,
    yy,
    dx,
    dy,
    varIndexBase,
  }
}

export function writeVarAffine2x3(w_: Writer, d_: VarAffine2x3): void {
  w_.f16dot16(d_.xx)
  w_.f16dot16(d_.yx)
  w_.f16dot16(d_.xy)
  w_.f16dot16(d_.yy)
  w_.f16dot16(d_.dx)
  w_.f16dot16(d_.dy)
  w_.u32(d_.varIndexBase)
}

export interface LayerList {
  paints: Paint[]
}

export function readLayerList(r_: Reader): LayerList {
  const numLayers = r_.u32()
  const paints = r_
    .array(numLayers, (r_) => r_.u32())
    .map((o_) => r_.follow(o_, readPaint))

  return {
    paints,
  }
}

export function writeLayerList(w_: Writer, d_: LayerList): void {
  w_.u32(d_.paints.length)
  for (const item of d_.paints) {
    w_.offset32((w_) => writePaint(w_, item), item)
  }
}

export interface ClipList {
  clips: Clip[]
}

export function readClipList(r_: Reader): ClipList {
  if (r_.u8() !== 1) throw new Error('_format: expected 1')
  const numClips = r_.u32()
  const clips = r_.array(numClips, readClip)

  return {
    clips,
  }
}

export function writeClipList(w_: Writer, d_: ClipList): void {
  w_.u8(1)
  w_.u32(d_.clips.length)
  for (const item of d_.clips) {
    writeClip(w_, item)
  }
}

export interface Clip {
  startGlyphId: number
  endGlyphId: number
  clipBox: ClipBox
}

export function readClip(r_: Reader): Clip {
  const startGlyphId = r_.u16()
  const endGlyphId = r_.u16()
  const clipBoxOffset = r_.u24()
  const clipBox = r_.follow(clipBoxOffset, readClipBox)

  return {
    startGlyphId,
    endGlyphId,
    clipBox,
  }
}

export function writeClip(w_: Writer, d_: Clip): void {
  w_.u16(d_.startGlyphId)
  w_.u16(d_.endGlyphId)
  w_.offset24((w_) => writeClipBox(w_, d_.clipBox), d_.clipBox)
}

export interface ClipBoxFixed {
  format: 1
  xMin: number
  yMin: number
  xMax: number
  yMax: number
}

export interface ClipBoxVar {
  format: 2
  xMin: number
  yMin: number
  xMax: number
  yMax: number
  varIndexBase: number
}

export type ClipBox = ClipBoxFixed | ClipBoxVar

export function readClipBox(r_: Reader): ClipBox {
  const format = r_.u8()
  switch (format) {
    case 1: {
      const xMin = r_.i16()
      const yMin = r_.i16()
      const xMax = r_.i16()
      const yMax = r_.i16()
      return {
        format,
        xMin,
        yMin,
        xMax,
        yMax,
      }
    }
    case 2: {
      const xMin = r_.i16()
      const yMin = r_.i16()
      const xMax = r_.i16()
      const yMax = r_.i16()
      const varIndexBase = r_.u32()
      return {
        format,
        xMin,
        yMin,
        xMax,
        yMax,
        varIndexBase,
      }
    }
    default:
      throw new Error(`Unknown ClipBox format: ${format}`)
  }
}

export function writeClipBox(w_: Writer, d_: ClipBox): void {
  switch (d_.format) {
    case 1: {
      w_.u8(d_.format)
      w_.i16(d_.xMin)
      w_.i16(d_.yMin)
      w_.i16(d_.xMax)
      w_.i16(d_.yMax)
      return
    }
    case 2: {
      w_.u8(d_.format)
      w_.i16(d_.xMin)
      w_.i16(d_.yMin)
      w_.i16(d_.xMax)
      w_.i16(d_.yMax)
      w_.u32(d_.varIndexBase)
      return
    }
    default:
      throw new Error(`Unknown ClipBox format`)
  }
}

export interface DeltaSetIndexMap0 {
  format: 0
  entryFormat: EntryFormat
  mapCount: number
  mapData: Uint8Array
}

export interface DeltaSetIndexMap1 {
  format: 1
  entryFormat: EntryFormat
  mapCount: number
  mapData: Uint8Array
}

export type DeltaSetIndexMap = DeltaSetIndexMap0 | DeltaSetIndexMap1

export function readDeltaSetIndexMap(r_: Reader): DeltaSetIndexMap {
  const format = r_.u8()
  switch (format) {
    case 0: {
      const entryFormat = readEntryFormat(r_)
      const mapCount = r_.u16()
      const mapData = r_.u8Array(mapCount * (entryFormat.mapEntrySize + 1))
      return {
        format,
        entryFormat,
        mapCount,
        mapData,
      }
    }
    case 1: {
      const entryFormat = readEntryFormat(r_)
      const mapCount = r_.u32()
      const mapData = r_.u8Array(mapCount * (entryFormat.mapEntrySize + 1))
      return {
        format,
        entryFormat,
        mapCount,
        mapData,
      }
    }
    default:
      throw new Error(`Unknown DeltaSetIndexMap format: ${format}`)
  }
}

export function writeDeltaSetIndexMap(w_: Writer, d_: DeltaSetIndexMap): void {
  switch (d_.format) {
    case 0: {
      w_.u8(d_.format)
      w_.u8(d_.entryFormat.value)
      w_.u16(d_.mapCount)
      w_.buffer(d_.mapData)
      return
    }
    case 1: {
      w_.u8(d_.format)
      w_.u8(d_.entryFormat.value)
      w_.u32(d_.mapCount)
      w_.buffer(d_.mapData)
      return
    }
    default:
      throw new Error(`Unknown DeltaSetIndexMap format`)
  }
}

export interface ItemVariationStore {
  variationRegionList: VariationRegionList
  itemVariationData: ItemVariationData[]
}

export function readItemVariationStore(r_: Reader): ItemVariationStore {
  if (r_.u16() !== 1) throw new Error('_format: expected 1')
  const variationRegionListOffset = r_.u32()
  const itemVariationDataCount = r_.u16()
  const itemVariationData = r_
    .array(itemVariationDataCount, (r_) => r_.u32())
    .map((o_) => r_.follow(o_, readItemVariationData))
  const variationRegionList = r_.follow(
    variationRegionListOffset,
    readVariationRegionList,
  )

  return {
    variationRegionList,
    itemVariationData,
  }
}

export function writeItemVariationStore(
  w_: Writer,
  d_: ItemVariationStore,
): void {
  w_.u16(1)
  w_.offset32(
    (w_) => writeVariationRegionList(w_, d_.variationRegionList),
    d_.variationRegionList,
  )
  w_.u16(d_.itemVariationData.length)
  for (const item of d_.itemVariationData) {
    w_.offset32((w_) => writeItemVariationData(w_, item), item)
  }
}

export interface VariationRegionList {
  axisCount: number
  regionCount: number
  regionAxes: RegionAxisCoordinates[]
}

export function readVariationRegionList(r_: Reader): VariationRegionList {
  const axisCount = r_.u16()
  const regionCount = r_.u16()
  const regionAxes = r_.array(
    regionCount * axisCount,
    readRegionAxisCoordinates,
  )

  return {
    axisCount,
    regionCount,
    regionAxes,
  }
}

export function writeVariationRegionList(
  w_: Writer,
  d_: VariationRegionList,
): void {
  w_.u16(d_.axisCount)
  w_.u16(d_.regionCount)
  for (const item of d_.regionAxes) {
    writeRegionAxisCoordinates(w_, item)
  }
}

export interface RegionAxisCoordinates {
  startCoord: number
  peakCoord: number
  endCoord: number
}

export function readRegionAxisCoordinates(r_: Reader): RegionAxisCoordinates {
  const startCoord = r_.f2dot14()
  const peakCoord = r_.f2dot14()
  const endCoord = r_.f2dot14()

  return {
    startCoord,
    peakCoord,
    endCoord,
  }
}

export function writeRegionAxisCoordinates(
  w_: Writer,
  d_: RegionAxisCoordinates,
): void {
  w_.f2dot14(d_.startCoord)
  w_.f2dot14(d_.peakCoord)
  w_.f2dot14(d_.endCoord)
}

export interface ItemVariationData {
  itemCount: number
  wordDeltaCount: WordDeltaCount
  regionIndexes: number[]
  deltaSets: Uint8Array
}

export function readItemVariationData(r_: Reader): ItemVariationData {
  const itemCount = r_.u16()
  const wordDeltaCount = readWordDeltaCount(r_)
  const regionIndexCount = r_.u16()
  const regionIndexes = r_.array(regionIndexCount, (r_) => r_.u16())
  const deltaSets = r_.u8Array(
    itemCount *
      (wordDeltaCount.longWords ?
        wordDeltaCount.wordCount * 4 +
        (regionIndexCount - wordDeltaCount.wordCount) * 2
      : wordDeltaCount.wordCount * 2 +
        (regionIndexCount - wordDeltaCount.wordCount)),
  )

  return {
    itemCount,
    wordDeltaCount,
    regionIndexes,
    deltaSets,
  }
}

export function writeItemVariationData(
  w_: Writer,
  d_: ItemVariationData,
): void {
  w_.u16(d_.itemCount)
  w_.u16(d_.wordDeltaCount.value)
  w_.u16(d_.regionIndexes.length)
  w_.array('u16', d_.regionIndexes)
  w_.buffer(d_.deltaSets)
}
