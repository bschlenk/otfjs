// This file is auto-generated from src/tables/schema/maxp.ts.
// Run `pnpm generate` to regenerate. Do not edit manually.
import { type Reader, Writer } from '@otfjs/buffer'

export interface MaxpTable05 {
  version: 0x00005000
  /** Number of glyphs in the font */
  numGlyphs: number
}

export interface MaxpTable10 {
  version: 0x00010000
  /** Number of glyphs in the font */
  numGlyphs: number
  /** Maximum points in a non-composite glyph */
  maxPoints: number
  /** Maximum contours in a non-composite glyph */
  maxContours: number
  /** Maximum points in a composite glyph */
  maxCompositePoints: number
  /** Maximum contours in a composite glyph */
  maxCompositeContours: number
  /** 1 if instructions do not use the twilight zone, 2 if they do */
  maxZones: number
  /** Maximum points used in Z0 */
  maxTwilightPoints: number
  /** Number of Storage Area locations */
  maxStorage: number
  /** Number of FDEFs, equal to the highest function number + 1 */
  maxFunctionDefs: number
  /** Number of IDEFs */
  maxInstructionDefs: number
  /** Maximum stack depth across all programs */
  maxStackElements: number
  /** Maximum byte count for glyph instructions */
  maxSizeOfInstructions: number
  /** Maximum number of components referenced at top level */
  maxComponentElements: number
  /** Maximum levels of recursion; 1 for simple components */
  maxComponentDepth: number
}

export type MaxpTable = MaxpTable05 | MaxpTable10

export function readMaxpTable(r_: Reader): MaxpTable {
  const version = r_.u32()
  switch (version) {
    case 0x00005000: {
      const numGlyphs = r_.u16()
      return {
        version,
        numGlyphs,
      }
    }
    case 0x00010000: {
      const numGlyphs = r_.u16()
      const maxPoints = r_.u16()
      const maxContours = r_.u16()
      const maxCompositePoints = r_.u16()
      const maxCompositeContours = r_.u16()
      const maxZones = r_.u16()
      const maxTwilightPoints = r_.u16()
      const maxStorage = r_.u16()
      const maxFunctionDefs = r_.u16()
      const maxInstructionDefs = r_.u16()
      const maxStackElements = r_.u16()
      const maxSizeOfInstructions = r_.u16()
      const maxComponentElements = r_.u16()
      const maxComponentDepth = r_.u16()
      return {
        version,
        numGlyphs,
        maxPoints,
        maxContours,
        maxCompositePoints,
        maxCompositeContours,
        maxZones,
        maxTwilightPoints,
        maxStorage,
        maxFunctionDefs,
        maxInstructionDefs,
        maxStackElements,
        maxSizeOfInstructions,
        maxComponentElements,
        maxComponentDepth,
      }
    }
    default:
      throw new Error(
        `Unknown MaxpTable version: 0x${version.toString(16).toUpperCase()}`,
      )
  }
}

export function writeMaxpTable(d_: MaxpTable): Uint8Array {
  switch (d_.version) {
    case 0x00005000: {
      const w_ = new Writer(6)
      w_.u32(d_.version)
      w_.u16(d_.numGlyphs)
      return w_.toBuffer()
    }
    case 0x00010000: {
      const w_ = new Writer(32)
      w_.u32(d_.version)
      w_.u16(d_.numGlyphs)
      w_.u16(d_.maxPoints)
      w_.u16(d_.maxContours)
      w_.u16(d_.maxCompositePoints)
      w_.u16(d_.maxCompositeContours)
      w_.u16(d_.maxZones)
      w_.u16(d_.maxTwilightPoints)
      w_.u16(d_.maxStorage)
      w_.u16(d_.maxFunctionDefs)
      w_.u16(d_.maxInstructionDefs)
      w_.u16(d_.maxStackElements)
      w_.u16(d_.maxSizeOfInstructions)
      w_.u16(d_.maxComponentElements)
      w_.u16(d_.maxComponentDepth)
      return w_.toBuffer()
    }
    default:
      throw new Error(`Unknown MaxpTable version`)
  }
}
