// This file is auto-generated from src/tables/schema/glyf.ts.
// Run `pnpm generate` to regenerate. Do not edit manually.
import { type Reader, type Writer } from '@otfjs/buffer'

import {
  type GlyfPoints,
  readGlyfPoints,
  writeGlyfPoints,
} from '../glyf/glyf.points.js'

export class GlyfCompositeFlags {
  value: number

  constructor(value = 0) {
    this.value = value
  }

  get arg1And2AreWords(): boolean {
    return (this.value & 0x1) !== 0
  }

  set arg1And2AreWords(on: boolean) {
    this.value = on ? this.value | 0x1 : this.value & ~0x1
  }

  get argsAreXYValues(): boolean {
    return (this.value & 0x2) !== 0
  }

  set argsAreXYValues(on: boolean) {
    this.value = on ? this.value | 0x2 : this.value & ~0x2
  }

  get roundXYToGrid(): boolean {
    return (this.value & 0x4) !== 0
  }

  set roundXYToGrid(on: boolean) {
    this.value = on ? this.value | 0x4 : this.value & ~0x4
  }

  get weHaveAScale(): boolean {
    return (this.value & 0x8) !== 0
  }

  set weHaveAScale(on: boolean) {
    this.value = on ? this.value | 0x8 : this.value & ~0x8
  }

  get moreComponents(): boolean {
    return (this.value & 0x20) !== 0
  }

  set moreComponents(on: boolean) {
    this.value = on ? this.value | 0x20 : this.value & ~0x20
  }

  get weHaveAnXAndYScale(): boolean {
    return (this.value & 0x40) !== 0
  }

  set weHaveAnXAndYScale(on: boolean) {
    this.value = on ? this.value | 0x40 : this.value & ~0x40
  }

  get weHaveATwoByTwo(): boolean {
    return (this.value & 0x80) !== 0
  }

  set weHaveATwoByTwo(on: boolean) {
    this.value = on ? this.value | 0x80 : this.value & ~0x80
  }

  get weHaveInstructions(): boolean {
    return (this.value & 0x100) !== 0
  }

  set weHaveInstructions(on: boolean) {
    this.value = on ? this.value | 0x100 : this.value & ~0x100
  }

  get useMyMetrics(): boolean {
    return (this.value & 0x200) !== 0
  }

  set useMyMetrics(on: boolean) {
    this.value = on ? this.value | 0x200 : this.value & ~0x200
  }

  get overlapCompound(): boolean {
    return (this.value & 0x400) !== 0
  }

  set overlapCompound(on: boolean) {
    this.value = on ? this.value | 0x400 : this.value & ~0x400
  }

  get scaledComponentOffset(): boolean {
    return (this.value & 0x800) !== 0
  }

  set scaledComponentOffset(on: boolean) {
    this.value = on ? this.value | 0x800 : this.value & ~0x800
  }

  get unscaledComponentOffset(): boolean {
    return (this.value & 0x1000) !== 0
  }

  set unscaledComponentOffset(on: boolean) {
    this.value = on ? this.value | 0x1000 : this.value & ~0x1000
  }

  toJSON() {
    return {
      value: this.value,
      arg1And2AreWords: this.arg1And2AreWords,
      argsAreXYValues: this.argsAreXYValues,
      roundXYToGrid: this.roundXYToGrid,
      weHaveAScale: this.weHaveAScale,
      moreComponents: this.moreComponents,
      weHaveAnXAndYScale: this.weHaveAnXAndYScale,
      weHaveATwoByTwo: this.weHaveATwoByTwo,
      weHaveInstructions: this.weHaveInstructions,
      useMyMetrics: this.useMyMetrics,
      overlapCompound: this.overlapCompound,
      scaledComponentOffset: this.scaledComponentOffset,
      unscaledComponentOffset: this.unscaledComponentOffset,
    }
  }
}

export function readGlyfCompositeFlags(r_: Reader): GlyfCompositeFlags {
  return new GlyfCompositeFlags(r_.u16())
}

export class GlyfFlags {
  value: number

  constructor(value = 0) {
    this.value = value
  }

  get onCurvePoint(): boolean {
    return (this.value & 0x1) !== 0
  }

  set onCurvePoint(on: boolean) {
    this.value = on ? this.value | 0x1 : this.value & ~0x1
  }

  get xShortVector(): boolean {
    return (this.value & 0x2) !== 0
  }

  set xShortVector(on: boolean) {
    this.value = on ? this.value | 0x2 : this.value & ~0x2
  }

  get yShortVector(): boolean {
    return (this.value & 0x4) !== 0
  }

  set yShortVector(on: boolean) {
    this.value = on ? this.value | 0x4 : this.value & ~0x4
  }

  get repeat(): boolean {
    return (this.value & 0x8) !== 0
  }

  set repeat(on: boolean) {
    this.value = on ? this.value | 0x8 : this.value & ~0x8
  }

  get xIsSameOrPositiveXShortVector(): boolean {
    return (this.value & 0x10) !== 0
  }

  set xIsSameOrPositiveXShortVector(on: boolean) {
    this.value = on ? this.value | 0x10 : this.value & ~0x10
  }

  get yIsSameOrPositiveYShortVector(): boolean {
    return (this.value & 0x20) !== 0
  }

  set yIsSameOrPositiveYShortVector(on: boolean) {
    this.value = on ? this.value | 0x20 : this.value & ~0x20
  }

  get contoursOverlap(): boolean {
    return (this.value & 0x40) !== 0
  }

  set contoursOverlap(on: boolean) {
    this.value = on ? this.value | 0x40 : this.value & ~0x40
  }

  toJSON() {
    return {
      value: this.value,
      onCurvePoint: this.onCurvePoint,
      xShortVector: this.xShortVector,
      yShortVector: this.yShortVector,
      repeat: this.repeat,
      xIsSameOrPositiveXShortVector: this.xIsSameOrPositiveXShortVector,
      yIsSameOrPositiveYShortVector: this.yIsSameOrPositiveYShortVector,
      contoursOverlap: this.contoursOverlap,
    }
  }
}

export function readGlyfFlags(r_: Reader): GlyfFlags {
  return new GlyfFlags(r_.u8())
}

export interface GlyfSimple extends GlyfPoints {
  type: 'simple'
  xMin: number
  yMin: number
  xMax: number
  yMax: number
  endPtsOfContours: number[]
  instructions: Uint8Array
}

export interface GlyfComposite {
  type: 'composite'
  xMin: number
  yMin: number
  xMax: number
  yMax: number
  components: GlyfComponent[]
  instructions: Uint8Array
}

export type Glyf = GlyfSimple | GlyfComposite

export function readGlyf(r_: Reader): Glyf {
  const numberOfContours = r_.i16()
  if (numberOfContours >= 0) {
    const xMin = r_.i16()
    const yMin = r_.i16()
    const xMax = r_.i16()
    const yMax = r_.i16()
    const endPtsOfContours = r_.array(numberOfContours, (r_) => r_.u16())
    const instructions = r_.u8Array(r_.u16())
    const pointData = readGlyfPoints(r_, endPtsOfContours)
    return {
      type: 'simple',
      xMin,
      yMin,
      xMax,
      yMax,
      endPtsOfContours,
      instructions,
      ...pointData,
    }
  }
  if (numberOfContours < 0) {
    const xMin = r_.i16()
    const yMin = r_.i16()
    const xMax = r_.i16()
    const yMax = r_.i16()
    const components = r_.arrayWhile(
      readGlyfComponent,
      (item) => item.flags.moreComponents,
    )
    const instructions =
      components.some((c) => c.flags.weHaveInstructions) ?
        r_.u8Array(r_.u16())
      : new Uint8Array()
    return {
      type: 'composite',
      xMin,
      yMin,
      xMax,
      yMax,
      components,
      instructions,
    }
  }
  throw new Error(`Unknown Glyf numberOfContours: ${numberOfContours}`)
}

export function writeGlyf(w_: Writer, d_: Glyf): void {
  switch (d_.type) {
    case 'simple': {
      w_.i16(d_.endPtsOfContours.length)
      w_.i16(d_.xMin)
      w_.i16(d_.yMin)
      w_.i16(d_.xMax)
      w_.i16(d_.yMax)
      w_.array('u16', d_.endPtsOfContours)
      w_.u16(d_.instructions.length)
      w_.buffer(d_.instructions)
      writeGlyfPoints(w_, d_)
      return
    }
    case 'composite': {
      w_.i16(-1)
      w_.i16(d_.xMin)
      w_.i16(d_.yMin)
      w_.i16(d_.xMax)
      w_.i16(d_.yMax)
      for (let i = 0; i < d_.components.length; ++i) {
        writeGlyfComponent(w_, d_.components[i], i < d_.components.length - 1)
      }
      if (d_.components.some((c) => c.flags.weHaveInstructions)) {
        w_.u16(d_.instructions.length)
        w_.buffer(d_.instructions)
      } else if (d_.instructions.length) {
        throw new Error(
          'instructions is only written when components.some((c) => c.flags.weHaveInstructions)',
        )
      }
      return
    }
    default:
      throw new Error(`Unknown Glyf type`)
  }
}

export interface GlyfComponent {
  flags: GlyfCompositeFlags
  glyphIndex: number
  arg1: number
  arg2: number
  extra: number[]
}

export function readGlyfComponent(r_: Reader): GlyfComponent {
  const flags = readGlyfCompositeFlags(r_)
  const glyphIndex = r_.u16()
  const arg1 =
    flags.arg1And2AreWords && flags.argsAreXYValues ? r_.i16()
    : flags.arg1And2AreWords ? r_.u16()
    : flags.argsAreXYValues ? r_.i8()
    : r_.u8()
  const arg2 =
    flags.arg1And2AreWords && flags.argsAreXYValues ? r_.i16()
    : flags.arg1And2AreWords ? r_.u16()
    : flags.argsAreXYValues ? r_.i8()
    : r_.u8()
  const extra = r_.array(
    flags.weHaveAScale ? 1
    : flags.weHaveAnXAndYScale ? 2
    : flags.weHaveATwoByTwo ? 4
    : 0,
    (r_) => r_.f2dot14(),
  )

  return {
    flags,
    glyphIndex,
    arg1,
    arg2,
    extra,
  }
}

export function writeGlyfComponent(
  w_: Writer,
  d_: GlyfComponent,
  more_: boolean,
): void {
  w_.u16(more_ ? d_.flags.value | 0x20 : d_.flags.value & ~0x20)
  w_.u16(d_.glyphIndex)
  if (d_.flags.arg1And2AreWords && d_.flags.argsAreXYValues) {
    w_.i16(d_.arg1)
  } else if (d_.flags.arg1And2AreWords) {
    w_.u16(d_.arg1)
  } else if (d_.flags.argsAreXYValues) {
    w_.i8(d_.arg1)
  } else {
    w_.u8(d_.arg1)
  }
  if (d_.flags.arg1And2AreWords && d_.flags.argsAreXYValues) {
    w_.i16(d_.arg2)
  } else if (d_.flags.arg1And2AreWords) {
    w_.u16(d_.arg2)
  } else if (d_.flags.argsAreXYValues) {
    w_.i8(d_.arg2)
  } else {
    w_.u8(d_.arg2)
  }
  w_.array('f2dot14', d_.extra)
}
