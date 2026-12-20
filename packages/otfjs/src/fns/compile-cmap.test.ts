import { Reader } from '@otfjs/buffer'
import { describe, expect, it } from 'vitest'

import {
  type CmapSubtable4,
  type CmapTable,
  lookupCmapSubtable,
  readCmapTable,
  writeCmapTable,
} from '../tables/cmap.js'
import { compileCmap } from './compile-cmap.js'

describe('compileCmap', () => {
  it('lists one format 4 subtable for Unicode and Windows', () => {
    const cmap = compileCmap(new Map([[0x41, 1]]))
    expect(records(cmap)).toEqual([
      [0, 3, 4],
      [3, 1, 4],
    ])
    expect(cmap.encodingRecords[0].subtable).toBe(
      cmap.encodingRecords[1].subtable,
    )
  })

  it('adds format 12 for code points above U+FFFF', () => {
    const cmap = compileCmap(
      new Map([
        [0x41, 1],
        [0x1f600, 2],
      ]),
    )
    expect(records(cmap)).toEqual([
      [0, 3, 4],
      [0, 4, 12],
      [3, 1, 4],
      [3, 10, 12],
    ])
    const back = roundTrip(cmap)
    expect(lookup(back, 4, 0x41)).toBe(1)
    expect(lookup(back, 4, 0x1f600)).toBe(0)
    expect(lookup(back, 12, 0x41)).toBe(1)
    expect(lookup(back, 12, 0x1f600)).toBe(2)
  })

  it('maps every code point as given', () => {
    const mapping = new Map<number, number>()
    for (let c = 0x20; c < 0x7f; ++c) mapping.set(c, ((c * 7) % 50) + 1)
    mapping.set(0xa0, mapping.get(0x20)!)
    const back = roundTrip(compileCmap(mapping))
    for (let c = 0; c <= 0x100; ++c) {
      expect(lookup(back, 4, c)).toBe(mapping.get(c) ?? 0)
    }
  })

  it('uses a delta for glyph ids that go up with the code points', () => {
    const subtable = format4(
      compileCmap(
        new Map([
          [0x41, 10],
          [0x42, 11],
          [0x43, 12],
        ]),
      ),
    )
    expect(subtable.startCodes).toEqual([0x41, 0xffff])
    expect(subtable.endCodes).toEqual([0x43, 0xffff])
    expect(subtable.idDeltas).toEqual([10 - 0x41, 1])
    expect(subtable.glyphIdArray).toEqual([])
  })

  it('bridges a small gap with zeros instead of starting a segment', () => {
    const subtable = format4(
      compileCmap(
        new Map([
          [0x41, 5],
          [0x43, 9],
        ]),
      ),
    )
    expect(subtable.startCodes).toEqual([0x41, 0xffff])
    expect(subtable.endCodes).toEqual([0x43, 0xffff])
    expect(subtable.glyphIdArray).toEqual([5, 0, 9])
    expect(lookupCmapSubtable(subtable, 0x42)).toBe(0)
  })

  it('starts a new segment after a larger gap', () => {
    const subtable = format4(
      compileCmap(
        new Map([
          [0x41, 5],
          [0x50, 9],
        ]),
      ),
    )
    expect(subtable.startCodes).toEqual([0x41, 0x50, 0xffff])
    expect(subtable.glyphIdArray).toEqual([])
  })

  it('leaves out code points mapped to glyph 0', () => {
    const subtable = format4(
      compileCmap(
        new Map([
          [0x41, 0],
          [0x42, 3],
        ]),
      ),
    )
    expect(subtable.startCodes).toEqual([0x42, 0xffff])
  })

  it('has only the last segment for an empty mapping', () => {
    const subtable = format4(compileCmap(new Map()))
    expect(subtable.startCodes).toEqual([0xffff])
    expect(subtable.idDeltas).toEqual([1])
  })

  it('throws for code points and glyph ids it can’t store', () => {
    expect(() => compileCmap(new Map([[0xffff, 1]]))).toThrow(/code point/)
    expect(() => compileCmap(new Map([[0x110000, 1]]))).toThrow(/code point/)
    expect(() => compileCmap(new Map([[0x41, 0x10000]]))).toThrow(/glyph/)
  })
})

function records(cmap: CmapTable) {
  return cmap.encodingRecords.map((r) => [
    r.platformId,
    r.encodingId,
    r.subtable.format,
  ])
}

function format4(cmap: CmapTable): CmapSubtable4 {
  const subtable = cmap.encodingRecords[0].subtable
  if (subtable.format !== 4) throw new Error('Expected format 4')
  return subtable
}

function roundTrip(cmap: CmapTable): CmapTable {
  return readCmapTable(new Reader(writeCmapTable(cmap)))
}

function lookup(cmap: CmapTable, format: number, codePoint: number) {
  const record = cmap.encodingRecords.find((r) => r.subtable.format === format)
  return lookupCmapSubtable(record!.subtable, codePoint)
}
