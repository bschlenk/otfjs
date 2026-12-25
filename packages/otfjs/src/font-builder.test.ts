import { computeChecksum } from '@otfjs/buffer'
import { describe, expect, it } from 'vitest'

import { buildFont } from './font-builder.js'
import { FontHandle } from './font-handle.js'

describe('buildFont', () => {
  it('does not mutate the caller head table buffer', () => {
    const head = new Uint8Array(54)
    const view = new DataView(head.buffer)
    view.setUint16(0, 1) // majorVersion
    view.setUint32(8, 0x12345678) // checkSumAdjustment
    view.setUint32(12, 0x5f0f3cf5) // magicNumber
    view.setUint16(18, 1000) // unitsPerEm

    const before = new Uint8Array(head)
    const fontBytes = buildFont({
      tables: {
        head,
        test: new Uint8Array([1, 2, 3, 4]),
      },
    })

    // Caller's head buffer is untouched
    expect(head).toEqual(before)

    // Built font has the correct whole-font checksum
    expect(computeChecksum(fontBytes)).toBe(0xb1b0afba)
  })

  it('preserves sfnt header fields when head is absent', () => {
    const fontBytes = buildFont({
      tables: {
        aaaa: new Uint8Array([1, 2, 3, 4]),
        bbbb: new Uint8Array([5, 6, 7, 8]),
        cccc: new Uint8Array([9, 10, 11, 12]),
      },
    })

    const font = new FontHandle(fontBytes)
    expect(font.header.numTables).toBe(3)
    expect(font.header.searchRange).toBe(32)
    expect(font.header.entrySelector).toBe(1)
    expect(font.header.rangeShift).toBe(16)
  })
})
