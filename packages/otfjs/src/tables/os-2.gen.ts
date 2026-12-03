// This file is auto-generated from src/tables/schema/os-2.ts.
// Run `pnpm generate` to regenerate. Do not edit manually.
import { type Reader, Writer } from '@otfjs/buffer'

interface OS2TableTier0 {
  /** Average weighted escapement */
  xAvgCharWidth: number
  /** Visual weight of stroke in glyphs of the font */
  usWeightClass: number
  /** Relative change from the normal aspect ratio */
  usWidthClass: number
  /** Licensing rights for the font */
  fsType: number
  /** Recommended horizontal size in font design units for subscripts */
  ySubscriptXSize: number
  /** Recommended vertical size in font design units for subscripts */
  ySubscriptYSize: number
  /** Recommended horizontal offset for subscripts */
  ySubscriptXOffset: number
  /** Recommended vertical offset from the baseline for subscripts */
  ySubscriptYOffset: number
  /** Recommended horizontal size in font design units for superscripts */
  ySuperscriptXSize: number
  /** Recommended vertical size in font design units for superscripts */
  ySuperscriptYSize: number
  /** Recommended horizontal offset for superscripts */
  ySuperscriptXOffset: number
  /** Recommended vertical offset from the baseline for superscripts */
  ySuperscriptYOffset: number
  /** Width of the strikeout stroke */
  yStrikeoutSize: number
  /** Position of the top of the strikeout stroke relative to the baseline */
  yStrikeoutPosition: number
  /** Classification of font-family design */
  sFamilyClass: number
  /** PANOSE classification number */
  panose: Uint8Array
  /** Unicode Character Range, bits 0-31 */
  ulUnicodeRange1: number
  /** Unicode Character Range, bits 32-63 */
  ulUnicodeRange2: number
  /** Unicode Character Range, bits 64-95 */
  ulUnicodeRange3: number
  /** Unicode Character Range, bits 96-127 */
  ulUnicodeRange4: number
  /** Font vendor identification */
  achVendId: string
  /** Font selection flags */
  fsSelection: number
  /** Minimum Unicode index in this font */
  usFirstCharIndex: number
  /** Maximum Unicode index in this font */
  usLastCharIndex: number
  /** Typographic ascender */
  sTypoAscender: number
  /** Typographic descender */
  sTypoDescender: number
  /** Typographic line gap */
  sTypoLineGap: number
  /** Ascender metric for Windows */
  usWinAscent: number
  /** Descender metric for Windows */
  usWinDescent: number
}

interface OS2TableTier1 {
  /** Code-page character range, bits 0-31 */
  ulCodePageRange1: number
  /** Code-page character range, bits 32-63 */
  ulCodePageRange2: number
}

interface OS2TableTier2 {
  /** Distance between the baseline and the approximate height of non-ascending lowercase letters */
  sxHeight: number
  /** Distance between the baseline and the approximate height of uppercase letters */
  sCapHeight: number
  /** Default character displayed by Windows in the event a glyph is not found */
  usDefaultChar: number
  /** Glyph index used to separate words and justify text */
  usBreakChar: number
  /** Length of the longest target glyph context for any feature in this font */
  usMaxContext: number
}

interface OS2TableTier5 {
  /** Minimum size in exclusive ppem at which this font hint optimally */
  usLowerOpticalPointSize: number
  /** Maximum size in exclusive ppem at which this font hint optimally */
  usUpperOpticalPointSize: number
}

export interface OS2TableV0 extends OS2TableTier0 {
  version: 0
}

export interface OS2TableV1 extends OS2TableTier0, OS2TableTier1 {
  version: 1
}

export interface OS2TableV2
  extends OS2TableTier0, OS2TableTier1, OS2TableTier2 {
  version: 2 | 3 | 4
}

export interface OS2TableV5
  extends OS2TableTier0, OS2TableTier1, OS2TableTier2, OS2TableTier5 {
  version: 5
}

export type OS2Table = OS2TableV0 | OS2TableV1 | OS2TableV2 | OS2TableV5

export function readOS2Table(r_: Reader): OS2Table {
  const version = r_.u16()
  const xAvgCharWidth = r_.i16()
  const usWeightClass = r_.u16()
  const usWidthClass = r_.u16()
  const fsType = r_.u16()
  const ySubscriptXSize = r_.i16()
  const ySubscriptYSize = r_.i16()
  const ySubscriptXOffset = r_.i16()
  const ySubscriptYOffset = r_.i16()
  const ySuperscriptXSize = r_.i16()
  const ySuperscriptYSize = r_.i16()
  const ySuperscriptXOffset = r_.i16()
  const ySuperscriptYOffset = r_.i16()
  const yStrikeoutSize = r_.i16()
  const yStrikeoutPosition = r_.i16()
  const sFamilyClass = r_.i16()
  const panose = r_.u8Array(10)
  const ulUnicodeRange1 = r_.u32()
  const ulUnicodeRange2 = r_.u32()
  const ulUnicodeRange3 = r_.u32()
  const ulUnicodeRange4 = r_.u32()
  const achVendId = r_.tag()
  const fsSelection = r_.u16()
  const usFirstCharIndex = r_.u16()
  const usLastCharIndex = r_.u16()
  const sTypoAscender = r_.i16()
  const sTypoDescender = r_.i16()
  const sTypoLineGap = r_.i16()
  const usWinAscent = r_.u16()
  const usWinDescent = r_.u16()
  let ulCodePageRange1: number | undefined
  let ulCodePageRange2: number | undefined
  let sxHeight: number | undefined
  let sCapHeight: number | undefined
  let usDefaultChar: number | undefined
  let usBreakChar: number | undefined
  let usMaxContext: number | undefined
  let usLowerOpticalPointSize: number | undefined
  let usUpperOpticalPointSize: number | undefined
  if (version >= 1) {
    ulCodePageRange1 = r_.u32()
    ulCodePageRange2 = r_.u32()
    if (version >= 2) {
      sxHeight = r_.i16()
      sCapHeight = r_.i16()
      usDefaultChar = r_.u16()
      usBreakChar = r_.u16()
      usMaxContext = r_.u16()
      if (version >= 5) {
        usLowerOpticalPointSize = r_.u16()
        usUpperOpticalPointSize = r_.u16()
      }
    }
  }
  return {
    version,
    xAvgCharWidth,
    usWeightClass,
    usWidthClass,
    fsType,
    ySubscriptXSize,
    ySubscriptYSize,
    ySubscriptXOffset,
    ySubscriptYOffset,
    ySuperscriptXSize,
    ySuperscriptYSize,
    ySuperscriptXOffset,
    ySuperscriptYOffset,
    yStrikeoutSize,
    yStrikeoutPosition,
    sFamilyClass,
    panose,
    ulUnicodeRange1,
    ulUnicodeRange2,
    ulUnicodeRange3,
    ulUnicodeRange4,
    achVendId,
    fsSelection,
    usFirstCharIndex,
    usLastCharIndex,
    sTypoAscender,
    sTypoDescender,
    sTypoLineGap,
    usWinAscent,
    usWinDescent,
    ulCodePageRange1,
    ulCodePageRange2,
    sxHeight,
    sCapHeight,
    usDefaultChar,
    usBreakChar,
    usMaxContext,
    usLowerOpticalPointSize,
    usUpperOpticalPointSize,
  } as OS2Table
}

export function writeOS2Table(d_: OS2Table): Uint8Array {
  let size = 78
  if (d_.version >= 1) size += 8
  if (d_.version >= 2) size += 10
  if (d_.version >= 5) size += 4
  const w_ = new Writer(size)
  w_.u16(d_.version)
  w_.i16(d_.xAvgCharWidth)
  w_.u16(d_.usWeightClass)
  w_.u16(d_.usWidthClass)
  w_.u16(d_.fsType)
  w_.i16(d_.ySubscriptXSize)
  w_.i16(d_.ySubscriptYSize)
  w_.i16(d_.ySubscriptXOffset)
  w_.i16(d_.ySubscriptYOffset)
  w_.i16(d_.ySuperscriptXSize)
  w_.i16(d_.ySuperscriptYSize)
  w_.i16(d_.ySuperscriptXOffset)
  w_.i16(d_.ySuperscriptYOffset)
  w_.i16(d_.yStrikeoutSize)
  w_.i16(d_.yStrikeoutPosition)
  w_.i16(d_.sFamilyClass)
  w_.buffer(d_.panose)
  w_.u32(d_.ulUnicodeRange1)
  w_.u32(d_.ulUnicodeRange2)
  w_.u32(d_.ulUnicodeRange3)
  w_.u32(d_.ulUnicodeRange4)
  w_.tag(d_.achVendId)
  w_.u16(d_.fsSelection)
  w_.u16(d_.usFirstCharIndex)
  w_.u16(d_.usLastCharIndex)
  w_.i16(d_.sTypoAscender)
  w_.i16(d_.sTypoDescender)
  w_.i16(d_.sTypoLineGap)
  w_.u16(d_.usWinAscent)
  w_.u16(d_.usWinDescent)
  if (d_.version >= 1) {
    const d1_ = d_ as OS2TableV1
    w_.u32(d1_.ulCodePageRange1)
    w_.u32(d1_.ulCodePageRange2)
    if (d_.version >= 2) {
      const d2_ = d_ as OS2TableV2
      w_.i16(d2_.sxHeight)
      w_.i16(d2_.sCapHeight)
      w_.u16(d2_.usDefaultChar)
      w_.u16(d2_.usBreakChar)
      w_.u16(d2_.usMaxContext)
      if (d_.version >= 5) {
        const d5_ = d_ as OS2TableV5
        w_.u16(d5_.usLowerOpticalPointSize)
        w_.u16(d5_.usUpperOpticalPointSize)
      }
    }
  }
  return w_.toBuffer()
}
