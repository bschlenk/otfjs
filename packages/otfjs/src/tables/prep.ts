// https://learn.microsoft.com/en-us/typography/opentype/spec/prep

import type { TableReader } from '../table-reader.js'
import type { TableWriter } from '../table-writer.js'
import { type PrepTable, readPrepTable, writePrepTable } from './prep.gen.js'

export { type PrepTable, readPrepTable, writePrepTable } from './prep.gen.js'

export const PrepTag = 'prep'

export const PrepTableReader: TableReader<PrepTable> = {
  tag: PrepTag,
  read: readPrepTable,
}

export const PrepTableWriter: TableWriter<PrepTable> = {
  tag: PrepTag,
  write: writePrepTable,
}
