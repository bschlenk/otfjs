// This file is auto-generated from src/tables/schema/post.ts.
// Run `pnpm generate` to regenerate. Do not edit manually.
import { type Reader, Writer } from '@otfjs/buffer'

export interface PostTable01 {
  version: 0x00010000
  /** Italic angle in counter-clockwise degrees from the vertical (fixed-point 16.16) */
  italicAngle: number
  /** Suggested distance of the top of the underline from the baseline (negative: below baseline) */
  underlinePosition: number
  /** Suggested values for the underline thickness */
  underlineThickness: number
  /** Set to 0 if the font is proportionally spaced, non-zero if monospaced */
  isFixedPitch: number
  /** Minimum memory usage when an OpenType font is downloaded */
  minMemType42: number
  /** Maximum memory usage when an OpenType font is downloaded */
  maxMemType42: number
  /** Minimum memory usage when an OpenType font is downloaded as a Type 1 font */
  minMemType1: number
  /** Maximum memory usage when an OpenType font is downloaded as a Type 1 font */
  maxMemType1: number
}

export interface PostTable02 {
  version: 0x00020000
  /** Italic angle in counter-clockwise degrees from the vertical (fixed-point 16.16) */
  italicAngle: number
  /** Suggested distance of the top of the underline from the baseline (negative: below baseline) */
  underlinePosition: number
  /** Suggested values for the underline thickness */
  underlineThickness: number
  /** Set to 0 if the font is proportionally spaced, non-zero if monospaced */
  isFixedPitch: number
  /** Minimum memory usage when an OpenType font is downloaded */
  minMemType42: number
  /** Maximum memory usage when an OpenType font is downloaded */
  maxMemType42: number
  /** Minimum memory usage when an OpenType font is downloaded as a Type 1 font */
  minMemType1: number
  /** Maximum memory usage when an OpenType font is downloaded as a Type 1 font */
  maxMemType1: number
  glyphNameIndexes: number[]
}

export interface PostTable03 {
  version: 0x00030000
  /** Italic angle in counter-clockwise degrees from the vertical (fixed-point 16.16) */
  italicAngle: number
  /** Suggested distance of the top of the underline from the baseline (negative: below baseline) */
  underlinePosition: number
  /** Suggested values for the underline thickness */
  underlineThickness: number
  /** Set to 0 if the font is proportionally spaced, non-zero if monospaced */
  isFixedPitch: number
  /** Minimum memory usage when an OpenType font is downloaded */
  minMemType42: number
  /** Maximum memory usage when an OpenType font is downloaded */
  maxMemType42: number
  /** Minimum memory usage when an OpenType font is downloaded as a Type 1 font */
  minMemType1: number
  /** Maximum memory usage when an OpenType font is downloaded as a Type 1 font */
  maxMemType1: number
}

export type PostTable = PostTable01 | PostTable02 | PostTable03

export function readPostTable(r_: Reader): PostTable {
  const version = r_.u32()
  switch (version) {
    case 0x00010000: {
      const italicAngle = r_.i32()
      const underlinePosition = r_.i16()
      const underlineThickness = r_.i16()
      const isFixedPitch = r_.u32()
      const minMemType42 = r_.u32()
      const maxMemType42 = r_.u32()
      const minMemType1 = r_.u32()
      const maxMemType1 = r_.u32()
      return {
        version,
        italicAngle,
        underlinePosition,
        underlineThickness,
        isFixedPitch,
        minMemType42,
        maxMemType42,
        minMemType1,
        maxMemType1,
      }
    }
    case 0x00020000: {
      const italicAngle = r_.i32()
      const underlinePosition = r_.i16()
      const underlineThickness = r_.i16()
      const isFixedPitch = r_.u32()
      const minMemType42 = r_.u32()
      const maxMemType42 = r_.u32()
      const minMemType1 = r_.u32()
      const maxMemType1 = r_.u32()
      const numGlyphs = r_.u16()
      const glyphNameIndexes = r_.array(numGlyphs, (r_) => r_.u16())
      return {
        version,
        italicAngle,
        underlinePosition,
        underlineThickness,
        isFixedPitch,
        minMemType42,
        maxMemType42,
        minMemType1,
        maxMemType1,
        glyphNameIndexes,
      }
    }
    case 0x00030000: {
      const italicAngle = r_.i32()
      const underlinePosition = r_.i16()
      const underlineThickness = r_.i16()
      const isFixedPitch = r_.u32()
      const minMemType42 = r_.u32()
      const maxMemType42 = r_.u32()
      const minMemType1 = r_.u32()
      const maxMemType1 = r_.u32()
      return {
        version,
        italicAngle,
        underlinePosition,
        underlineThickness,
        isFixedPitch,
        minMemType42,
        maxMemType42,
        minMemType1,
        maxMemType1,
      }
    }
    default:
      throw new Error(
        `Unknown PostTable version: 0x${version.toString(16).toUpperCase()}`,
      )
  }
}

export function writePostTable(d_: PostTable): Uint8Array {
  switch (d_.version) {
    case 0x00010000: {
      const w_ = new Writer(32)
      w_.u32(d_.version)
      w_.i32(d_.italicAngle)
      w_.i16(d_.underlinePosition)
      w_.i16(d_.underlineThickness)
      w_.u32(d_.isFixedPitch)
      w_.u32(d_.minMemType42)
      w_.u32(d_.maxMemType42)
      w_.u32(d_.minMemType1)
      w_.u32(d_.maxMemType1)
      return w_.toBuffer()
    }
    case 0x00020000: {
      const w_ = new Writer(34 + d_.glyphNameIndexes.length * 2)
      w_.u32(d_.version)
      w_.i32(d_.italicAngle)
      w_.i16(d_.underlinePosition)
      w_.i16(d_.underlineThickness)
      w_.u32(d_.isFixedPitch)
      w_.u32(d_.minMemType42)
      w_.u32(d_.maxMemType42)
      w_.u32(d_.minMemType1)
      w_.u32(d_.maxMemType1)
      w_.u16(d_.glyphNameIndexes.length)
      w_.array('u16', d_.glyphNameIndexes)
      return w_.toBuffer()
    }
    case 0x00030000: {
      const w_ = new Writer(32)
      w_.u32(d_.version)
      w_.i32(d_.italicAngle)
      w_.i16(d_.underlinePosition)
      w_.i16(d_.underlineThickness)
      w_.u32(d_.isFixedPitch)
      w_.u32(d_.minMemType42)
      w_.u32(d_.maxMemType42)
      w_.u32(d_.minMemType1)
      w_.u32(d_.maxMemType1)
      return w_.toBuffer()
    }
    default:
      throw new Error(`Unknown PostTable version`)
  }
}
