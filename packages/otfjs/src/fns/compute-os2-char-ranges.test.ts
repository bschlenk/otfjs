import { describe, expect, it } from 'vitest'

import { computeOS2CharRanges } from './compute-os2-char-ranges.js'

describe('computeOS2CharRanges', () => {
  it('finds the first and last code points', () => {
    const ranges = computeOS2CharRanges([0x41, 0x20, 0x7a])
    expect(ranges.usFirstCharIndex).toBe(0x20)
    expect(ranges.usLastCharIndex).toBe(0x7a)
  })

  it('caps the last code point at U+FFFF', () => {
    expect(computeOS2CharRanges([0x41, 0x1f600]).usLastCharIndex).toBe(0xffff)
  })

  it('sets a bit for each block with a code point', () => {
    // Basic Latin is bit 0, Cyrillic bit 9, and CJK Unified Ideographs
    // bit 59, the 28th bit of the second field
    const ranges = computeOS2CharRanges([0x41, 0x0410, 0x4e00])
    expect(ranges.ulUnicodeRange1).toBe((1 << 0) | (1 << 9))
    expect(ranges.ulUnicodeRange2).toBe(1 << 27)
    expect(ranges.ulUnicodeRange3).toBe(0)
    expect(ranges.ulUnicodeRange4).toBe(0)
  })

  it('sets bit 57 for code points above U+FFFF', () => {
    // U+1F600 is in Emoticons, which isn't in the spec's table
    const ranges = computeOS2CharRanges([0x1f600])
    expect(ranges.ulUnicodeRange2).toBe(1 << 25)
  })

  it('sets the high bit of a field as an unsigned value', () => {
    // Bit 31 is General Punctuation
    expect(computeOS2CharRanges([0x2010]).ulUnicodeRange1).toBe(2 ** 31)
  })

  it('gives zeros without code points', () => {
    expect(computeOS2CharRanges([])).toEqual({
      usFirstCharIndex: 0,
      usLastCharIndex: 0,
      ulUnicodeRange1: 0,
      ulUnicodeRange2: 0,
      ulUnicodeRange3: 0,
      ulUnicodeRange4: 0,
    })
  })
})
