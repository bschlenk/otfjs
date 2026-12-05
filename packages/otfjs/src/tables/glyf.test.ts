import { Reader } from '@otfjs/buffer'
import { describe, expect, it } from 'vitest'

import { compileGlyfLoca } from '../fns/compile-glyf-loca.js'
import { Font } from '../font.js'
import { buildFont } from '../font-builder.js'
import { FontHandle } from '../font-handle.js'
import type { Glyf, GlyfComposite, GlyfSimple } from '../types.js'
import { GlyfCompositeFlags } from './glyf.gen.js'
import {
  emptyGlyf,
  GlyfTableReader,
  GlyfTableWriter,
  isEmptyGlyf,
  readGlyf,
  writeGlyfTableWithOffsets,
} from './glyf.js'
import { LocaTableReader, writeLocaTable } from './loca.js'

const simple: GlyfSimple = {
  type: 'simple',
  xMin: -300,
  yMin: 0,
  xMax: 700,
  yMax: 800,
  endPtsOfContours: [3, 6],
  instructions: new Uint8Array([0xb0, 0x01]),
  contoursOverlap: true,
  points: [
    // short, long, negative, and repeated-zero deltas
    { x: 0, y: 0, onCurve: true },
    { x: 10, y: 0, onCurve: true },
    { x: 10, y: 800, onCurve: false },
    { x: -300, y: 800, onCurve: true },
    { x: -300, y: 795, onCurve: true },
    { x: 700, y: 795, onCurve: true },
    { x: 700, y: 795, onCurve: true },
  ],
}

const composite: GlyfComposite = {
  type: 'composite',
  xMin: 0,
  yMin: -10,
  xMax: 500,
  yMax: 900,
  components: [
    // args are words, args are xy values, we have a scale, more components
    component(0b0000_0000_0010_1011, 1, [0.5]),
    // args are bytes, args are xy values, 2x2, we have instructions
    component(0b0000_0001_1000_0010, 2, [1, 0, 0.25, -1]),
  ],
  instructions: new Uint8Array([1, 2, 3]),
}

describe('writeGlyfTableWithOffsets', () => {
  it('round-trips simple, composite, and empty glyphs', () => {
    const glyphs = [emptyGlyf(), simple, composite]
    expect(roundTrip(glyphs)).toEqual(glyphs)
  })

  it('writes glyphs with instructions but no contours', () => {
    const glyph = { ...emptyGlyf(), instructions: new Uint8Array([1]) }
    expect(isEmptyGlyf(glyph)).toBe(false)
    expect(roundTrip([glyph])).toEqual([glyph])
  })

  it('splits runs of more than 255 repeated flags', () => {
    // every point moves +1 in x, so all 300 flags are identical
    const points = Array.from({ length: 300 }, (_, i) => ({
      x: i + 1,
      y: 0,
      onCurve: true,
    }))
    const glyph: GlyfSimple = {
      ...emptyGlyf(),
      xMin: 1,
      xMax: 300,
      endPtsOfContours: [points.length - 1],
      points,
    }
    expect(roundTrip([glyph])).toEqual([glyph])
  })

  it('writes each glyph at a 4-byte aligned offset', () => {
    const { offsets } = writeGlyfTableWithOffsets([
      simple,
      emptyGlyf(),
      composite,
    ])
    expect(offsets).toHaveLength(4)
    for (const offset of offsets) expect(offset % 4).toBe(0)
    expect(offsets[1]).toBe(offsets[2]) // empty glyphs take no space
  })

  it('sets the overlap flag only on the first point', () => {
    const { data } = writeGlyfTableWithOffsets([simple])
    // header (10) + endPts (2 * 2) + instruction length (2) + instructions
    const flagsStart = 10 + 4 + 2 + simple.instructions.length
    const OVERLAP = 1 << 6
    expect(data[flagsStart] & OVERLAP).toBe(OVERLAP)
    expect(data[flagsStart + 1] & OVERLAP).toBe(0)
  })

  it('sets moreComponents on every component but the last', () => {
    const MORE = 1 << 5
    // The first says it's last, and the second says more follow
    const [first, second] = composite.components
    const glyph: GlyfComposite = {
      ...composite,
      components: [
        { ...first, flags: new GlyfCompositeFlags(first.flags.value & ~MORE) },
        { ...second, flags: new GlyfCompositeFlags(second.flags.value | MORE) },
      ],
    }
    expect(roundTrip([glyph])).toEqual([composite])
    // The caller's flags are left alone
    expect(glyph.components[0].flags.moreComponents).toBe(false)
  })

  it('throws for composite instructions no component asks for', () => {
    const glyph: GlyfComposite = {
      ...composite,
      components: [composite.components[0]],
    }
    expect(() => writeGlyfTableWithOffsets([glyph])).toThrow(
      'instructions is only written when components.some((c) => c.flags.weHaveInstructions)',
    )
  })
})

describe('GlyfTableReader', () => {
  const glyphs = [emptyGlyf(), simple, composite]

  it('reads each glyph once, when first asked for', () => {
    const glyf = fontWith(glyphs).readTable(GlyfTableReader)
    expect(glyf.numGlyphs).toBe(3)
    expect(glyf.get(1)).toEqual(simple)
    expect(glyf.get(1)).toBe(glyf.get(1))
  })

  it('iterates every glyph in id order', () => {
    expect([...fontWith(glyphs).readTable(GlyfTableReader)]).toEqual(glyphs)
  })

  it('throws for ids outside the table', () => {
    const glyf = fontWith(glyphs).readTable(GlyfTableReader)
    expect(() => glyf.get(3)).toThrow('Glyph id 3 is out of range')
    expect(() => glyf.get(-1)).toThrow('Glyph id -1 is out of range')
  })

  it('is what Font.getTable returns', () => {
    const font = new Font(fontBytes(glyphs))
    expect(font.getTable('glyf')).toBe(font.readTable(GlyfTableReader))
  })
})

describe('writing a glyf table read from a font', () => {
  // Stored with 4 bytes of trailing padding, which re-encoding would drop
  const stored = writeGlyfTableWithOffsets([emptyGlyf(), simple]).data
  const padded = new Uint8Array([...stored, 0, 0, 0, 0])
  const fontData = buildFont({
    tables: {
      glyf: padded,
      loca: writeLocaTable([0, 0, padded.length], 1),
      head: head(1),
      maxp: maxp(2),
    },
  })

  it('copies glyphs that were never decoded as they were stored', () => {
    const glyf = new FontHandle(fontData).readTable(GlyfTableReader)
    expect(compileGlyfLoca(glyf).glyf).toEqual(padded)
  })

  it('re-encodes decoded glyphs, including edits', () => {
    const glyf = new FontHandle(fontData).readTable(GlyfTableReader)
    glyf.get(1).instructions = new Uint8Array([9])

    const { data, offsets } = writeGlyfTableWithOffsets(glyf)
    expect(readGlyf(new Reader(data.subarray(offsets[1], offsets[2])))).toEqual(
      { ...simple, instructions: new Uint8Array([9]) },
    )
  })
})

describe('compileGlyfLoca', () => {
  const glyphs = [emptyGlyf(), simple, composite]

  it.each([0, 1] as const)(
    'round-trips through a font with loca format %i',
    (format) => {
      const { glyf, loca, indexToLocFormat } = compileGlyfLoca(glyphs, format)
      expect(indexToLocFormat).toBe(format)

      const font = new FontHandle(
        buildFont({
          tables: { glyf, loca, head: head(format), maxp: maxp(glyphs.length) },
        }),
      )

      expect(readAllGlyphs(font)).toEqual(glyphs)
    },
  )

  it('picks the short loca format when the offsets allow it', () => {
    const { loca, indexToLocFormat } = compileGlyfLoca(glyphs)
    expect(indexToLocFormat).toBe(0)
    expect(loca.length).toBe((glyphs.length + 1) * 2)
  })

  it('writes the same glyf bytes as GlyfTableWriter', () => {
    expect(compileGlyfLoca(glyphs).glyf).toEqual(GlyfTableWriter.write(glyphs))
  })

  it('reads loca offsets matching the written glyphs', () => {
    const { glyf, loca } = compileGlyfLoca(glyphs)
    const font = new FontHandle(
      buildFont({
        tables: { glyf, loca, head: head(0), maxp: maxp(glyphs.length) },
      }),
    )
    expect(font.readTable(LocaTableReader)).toEqual(
      writeGlyfTableWithOffsets(glyphs).offsets,
    )
  })
})

function roundTrip(glyphs: Glyf[]) {
  const { data, offsets } = writeGlyfTableWithOffsets(glyphs)
  return glyphs.map((_, i) =>
    readGlyf(new Reader(data.subarray(offsets[i], offsets[i + 1]))),
  )
}

function maxp(numGlyphs: number) {
  const data = new Uint8Array(6)
  const view = new DataView(data.buffer)
  view.setUint32(0, 0x00005000)
  view.setUint16(4, numGlyphs)
  return data
}

function head(indexToLocFormat: number) {
  const data = new Uint8Array(54)
  const view = new DataView(data.buffer)
  view.setUint16(0, 1)
  view.setUint32(12, 0x5f0f3cf5)
  view.setInt16(48, 2)
  view.setInt16(50, indexToLocFormat)
  return data
}

function component(flags: number, glyphIndex: number, extra: number[] = []) {
  return {
    flags: new GlyfCompositeFlags(flags),
    glyphIndex,
    arg1: flags & 1 ? -1000 : -5,
    arg2: flags & 1 ? 2000 : 7,
    extra,
  }
}

function readAllGlyphs(font: FontHandle) {
  return [...font.readTable(GlyfTableReader)]
}

function fontWith(glyphs: Glyf[]) {
  return new FontHandle(fontBytes(glyphs))
}

function fontBytes(glyphs: Glyf[]) {
  const { glyf, loca, indexToLocFormat } = compileGlyfLoca(glyphs)
  return buildFont({
    tables: {
      glyf,
      loca,
      head: head(indexToLocFormat),
      maxp: maxp(glyphs.length),
    },
  })
}
