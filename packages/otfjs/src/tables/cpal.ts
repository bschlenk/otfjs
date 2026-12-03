// https://learn.microsoft.com/en-us/typography/opentype/spec/cpal

import type { TableReader } from '../table-reader.js'
import type { TableWriter } from '../table-writer.js'
import { type CpalTable, readCpalTable, writeCpalTable } from './cpal.gen.js'

export {
  type ColorRecord,
  type CpalTable,
  type CpalTable0,
  type CpalTable1,
  PaletteType,
  readCpalTable,
  writeCpalTable,
} from './cpal.gen.js'

export const CpalTag = 'CPAL'

export const CpalTableReader: TableReader<CpalTable> = {
  tag: CpalTag,
  read: readCpalTable,
}

export const CpalTableWriter: TableWriter<CpalTable> = {
  tag: CpalTag,
  write: writeCpalTable,
}
