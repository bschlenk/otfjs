// https://learn.microsoft.com/en-us/typography/opentype/spec/meta

import type { Reader } from '@otfjs/buffer'

import type { TableReader } from '../table-reader.js'
import type { TableWriter } from '../table-writer.js'
import { utf8Decoder, utf8Encoder } from '../utils/text.js'
import { sortBy } from '../utils/utils.js'
import {
  type MetaDataMap,
  readRawMetaTable,
  writeRawMetaTable,
} from './meta.gen.js'

export type { MetaDataMap } from './meta.gen.js'

export interface MetaTable {
  version: number
  flags: number
  /**
   * The `dlng` entry: the languages or scripts the font was designed for, as
   * ScriptLangTags like `en`, `zh-Hant` or `Latn`. Null if absent.
   */
  designLanguages: string[] | null
  /**
   * The `slng` entry: the languages or scripts the font can render, which may
   * be more than it was designed for. Null if absent.
   */
  supportedLanguages: string[] | null
  /** Entries under any other tag, as raw bytes. */
  other: MetaDataMap[]
}

export function readMetaTable(view: Reader): MetaTable {
  const { version, flags, dataMaps } = readRawMetaTable(view)

  let designLanguages: string[] | null = null
  let supportedLanguages: string[] | null = null
  const other: MetaDataMap[] = []

  for (const dataMap of dataMaps) {
    if (dataMap.tag === 'dlng') {
      designLanguages = parseLanguages(dataMap.data)
    } else if (dataMap.tag === 'slng') {
      supportedLanguages = parseLanguages(dataMap.data)
    } else {
      other.push(dataMap)
    }
  }

  return { version, flags, designLanguages, supportedLanguages, other }
}

export function writeMetaTable(table: MetaTable): Uint8Array {
  const dataMaps: MetaDataMap[] = [...table.other]
  if (table.designLanguages) {
    dataMaps.push({ tag: 'dlng', data: encodeLanguages(table.designLanguages) })
  }
  if (table.supportedLanguages) {
    dataMaps.push({
      tag: 'slng',
      data: encodeLanguages(table.supportedLanguages),
    })
  }
  sortBy(dataMaps, 'tag')

  return writeRawMetaTable({
    version: table.version,
    flags: table.flags,
    dataMaps,
  })
}

export const MetaTag = 'meta'

export const MetaTableReader: TableReader<MetaTable> = {
  tag: MetaTag,
  read: readMetaTable,
}

export const MetaTableWriter: TableWriter<MetaTable> = {
  tag: MetaTag,
  write: writeMetaTable,
}

/** `dlng` and `slng` hold comma-separated tags, optionally with spaces. */
function parseLanguages(data: Uint8Array): string[] {
  return utf8Decoder
    .decode(data)
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean)
}

function encodeLanguages(tags: string[]): Uint8Array {
  return utf8Encoder.encode(tags.join(','))
}
