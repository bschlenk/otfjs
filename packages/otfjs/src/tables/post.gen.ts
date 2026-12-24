// This file is auto-generated from src/tables/schema/post.ts.
// Run `pnpm generate` to regenerate. Do not edit manually.
import { type Reader, toHex, Writer } from '@otfjs/buffer'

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

export interface RawPostTable02 {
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
  stringData: Uint8Array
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

export type RawPostTable = PostTable01 | RawPostTable02 | PostTable03

export function readRawPostTable(r_: Reader): RawPostTable {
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
      const stringData = r_.u8Array()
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
        stringData,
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
      throw new Error(`Unknown RawPostTable version: ${toHex(version, 4)}`)
  }
}

export function writeRawPostTable(d_: RawPostTable): Uint8Array {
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
      const w_ = new Writer(
        34 + d_.glyphNameIndexes.length * 2 + d_.stringData.length,
      )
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
      w_.buffer(d_.stringData)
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
      throw new Error(`Unknown RawPostTable version`)
  }
}
