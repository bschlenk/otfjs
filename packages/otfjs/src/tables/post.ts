// https://learn.microsoft.com/en-us/typography/opentype/spec/post

import type { Reader } from '@otfjs/buffer'

import { PostscriptGlyphName } from '../postscript.js'
import type { TableReader } from '../table-reader.js'
import type { TableWriter } from '../table-writer.js'
import { utf8Decoder, utf8Encoder } from '../utils/text.js'
import {
  type PostTable01,
  type PostTable03,
  type RawPostTable02,
  readRawPostTable,
  writeRawPostTable,
} from './post.gen.js'

export {
  type PostTable01,
  type PostTable03,
  type RawPostTable,
  type RawPostTable02,
  readRawPostTable,
  writeRawPostTable,
} from './post.gen.js'

export interface PostTable02 extends Omit<
  RawPostTable02,
  'glyphNameIndexes' | 'stringData'
> {
  /** PostScript name of each glyph, indexed by glyph id. */
  glyphNames: string[]
}

export type PostTable = PostTable01 | PostTable02 | PostTable03

const STANDARD_COUNT = PostscriptGlyphName.length

/** Reads a `post` table, resolving format 2 glyph names. */
export function readPostTable(view: Reader): PostTable {
  const raw = readRawPostTable(view)
  if (raw.version !== 0x00020000) return raw

  const { glyphNameIndexes, stringData, ...rest } = raw
  const extraNames = decodePascalStrings(stringData)
  const glyphNames = glyphNameIndexes.map((index) => {
    if (index < STANDARD_COUNT) return PostscriptGlyphName[index]
    const extra = extraNames[index - STANDARD_COUNT]
    if (extra === undefined) {
      throw new RangeError(
        `post glyph name index ${index} is out of range (only ${extraNames.length} extra names)`,
      )
    }
    return extra
  })

  return { ...rest, glyphNames }
}

let standardNameIndex: Map<string, number> | undefined

function getStandardNameIndex(): Map<string, number> {
  standardNameIndex ??= new Map(
    PostscriptGlyphName.map((name, index) => [name, index]),
  )
  return standardNameIndex
}

/** Writes a `post` table, encoding format 2 glyph names as indices and Pascal strings. */
export function writePostTable(table: PostTable): Uint8Array {
  if (table.version !== 0x00020000) return writeRawPostTable(table)

  const { glyphNames, ...rest } = table
  if (glyphNames.length > 0xffff) {
    throw new RangeError(
      `post format 2 supports at most 65535 glyphs, got ${glyphNames.length}`,
    )
  }

  const standard = getStandardNameIndex()
  const extraIndex = new Map<string, number>()
  const extraBytes: Uint8Array[] = []
  let stringDataLength = 0

  const glyphNameIndexes = new Array<number>(glyphNames.length)
  for (let i = 0; i < glyphNames.length; ++i) {
    const name = glyphNames[i]
    const std = standard.get(name)
    if (std !== undefined) {
      glyphNameIndexes[i] = std
      continue
    }

    const existing = extraIndex.get(name)
    if (existing !== undefined) {
      glyphNameIndexes[i] = existing
      continue
    }

    const index = STANDARD_COUNT + extraBytes.length
    if (index > 0xffff) {
      throw new RangeError(
        `post format 2 supports at most ${0xffff - STANDARD_COUNT + 1} extra glyph names`,
      )
    }

    const encoded = utf8Encoder.encode(name)
    if (encoded.byteLength > 255) {
      throw new RangeError(
        `post glyph name "${name}" exceeds 255 bytes (${encoded.byteLength})`,
      )
    }

    extraIndex.set(name, index)
    extraBytes.push(encoded)
    stringDataLength += 1 + encoded.byteLength
    glyphNameIndexes[i] = index
  }

  const stringData = new Uint8Array(stringDataLength)
  let offset = 0
  for (const bytes of extraBytes) {
    stringData[offset++] = bytes.byteLength
    stringData.set(bytes, offset)
    offset += bytes.byteLength
  }

  return writeRawPostTable({ ...rest, glyphNameIndexes, stringData })
}

export const PostTag = 'post'

export const PostTableReader: TableReader<PostTable> = {
  tag: PostTag,
  read: readPostTable,
}

export const PostTableWriter: TableWriter<PostTable> = {
  tag: PostTag,
  write: writePostTable,
}

function decodePascalStrings(data: Uint8Array): string[] {
  const names: string[] = []
  let offset = 0
  while (offset < data.byteLength) {
    const length = data[offset++]
    if (offset + length > data.byteLength) {
      throw new RangeError(
        `Truncated Pascal string in post table: needed ${length} bytes, only ${data.byteLength - offset} remaining`,
      )
    }
    names.push(utf8Decoder.decode(data.subarray(offset, offset + length)))
    offset += length
  }
  return names
}
