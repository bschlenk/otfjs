import { Reader } from '@otfjs/buffer'
import { describe, expect, it } from 'vitest'

import { buildFont } from '../font-builder.js'
import { FontHandle } from '../font-handle.js'
import { PostscriptGlyphName } from '../postscript.js'
import {
  type PostTable,
  type PostTable01,
  type PostTable02,
  type PostTable03,
  PostTableReader,
  PostTableWriter,
  PostTag,
  readRawPostTable,
  writeRawPostTable,
} from './post.js'

const baseHeader = {
  italicAngle: 0,
  underlinePosition: -100,
  underlineThickness: 50,
  isFixedPitch: 0,
  minMemType42: 0,
  maxMemType42: 0,
  minMemType1: 0,
  maxMemType1: 0,
}

describe('post', () => {
  it('round-trips format 1.0 and 3.0 tables', () => {
    const v1: PostTable01 = { version: 0x00010000, ...baseHeader }
    const v3: PostTable03 = {
      version: 0x00030000,
      ...baseHeader,
      isFixedPitch: 1,
    }

    expect(readPost(PostTableWriter.write(v1))).toEqual(v1)
    expect(readPost(PostTableWriter.write(v3))).toEqual(v3)
  })

  it('round-trips format 2.0 with standard and custom glyph names', () => {
    const post: PostTable02 = {
      version: 0x00020000,
      ...baseHeader,
      glyphNames: [
        '.notdef',
        'A',
        'uni00A0',
        'space',
        'a.ss01',
        'f_i',
        'dcroat',
      ],
    }

    const bytes = PostTableWriter.write(post)
    expect(readPost(bytes)).toEqual(post)

    const raw = readRawPostTable(new Reader(bytes))
    expect(raw.version).toBe(0x00020000)
    if (raw.version === 0x00020000) {
      // Standard Mac names use indices 0..257; custom names start at 258
      expect(raw.glyphNameIndexes).toEqual([0, 36, 258, 3, 259, 260, 257])
    }
  })

  it('encodes all 258 standard Mac names without extra string data', () => {
    const post: PostTable02 = {
      version: 0x00020000,
      ...baseHeader,
      glyphNames: [...PostscriptGlyphName],
    }

    const bytes = PostTableWriter.write(post)
    expect(readPost(bytes)).toEqual(post)

    const raw = readRawPostTable(new Reader(bytes))
    expect(raw.version).toBe(0x00020000)
    if (raw.version === 0x00020000) {
      expect(raw.glyphNameIndexes).toEqual(
        PostscriptGlyphName.map((_, index) => index),
      )
      expect(raw.stringData.byteLength).toBe(0)
    }
  })

  it('deduplicates repeated custom glyph names when writing', () => {
    const post: PostTable02 = {
      version: 0x00020000,
      ...baseHeader,
      glyphNames: ['.notdef', 'customA', 'customB', 'customA'],
    }

    const bytes = PostTableWriter.write(post)
    expect(readPost(bytes)).toEqual(post)

    const raw = readRawPostTable(new Reader(bytes))
    expect(raw.version).toBe(0x00020000)
    if (raw.version === 0x00020000) {
      expect(raw.glyphNameIndexes).toEqual([0, 258, 259, 258])
      // Only two Pascal strings: (1+7) + (1+7) = 16 bytes
      expect(raw.stringData.byteLength).toBe(16)
    }
  })

  it('handles an empty glyph list in format 2.0', () => {
    const post: PostTable02 = {
      version: 0x00020000,
      ...baseHeader,
      glyphNames: [],
    }
    expect(readPost(PostTableWriter.write(post))).toEqual(post)
  })

  it('throws on an out-of-range glyph name index', () => {
    const bytes = writeRawPostTable({
      version: 0x00020000,
      ...baseHeader,
      glyphNameIndexes: [0, 258],
      stringData: new Uint8Array(0),
    })

    expect(() => readPost(bytes)).toThrow(RangeError)
  })

  it('throws on a truncated Pascal string', () => {
    const bytes = writeRawPostTable({
      version: 0x00020000,
      ...baseHeader,
      glyphNameIndexes: [258],
      stringData: new Uint8Array([5, 0x61, 0x62]),
    })

    expect(() => readPost(bytes)).toThrow(RangeError)
  })

  it('throws when a glyph name exceeds 255 bytes', () => {
    const post: PostTable02 = {
      version: 0x00020000,
      ...baseHeader,
      glyphNames: ['a'.repeat(256)],
    }

    expect(() => PostTableWriter.write(post)).toThrow(RangeError)
  })
})

function readPost(data: Uint8Array): PostTable {
  const font = new FontHandle(buildFont({ tables: { [PostTag]: data } }))
  return font.readTable(PostTableReader)
}
