// https://learn.microsoft.com/en-us/typography/opentype/spec/fpgm

import type { TableReader } from '../table-reader.js'
import type { TableWriter } from '../table-writer.js'
import { type FpgmTable, readFpgmTable, writeFpgmTable } from './fpgm.gen.js'

export { type FpgmTable, readFpgmTable, writeFpgmTable } from './fpgm.gen.js'

export const FpgmTag = 'fpgm'

export const FpgmTableReader: TableReader<FpgmTable> = {
  tag: FpgmTag,
  read: readFpgmTable,
}

export const FpgmTableWriter: TableWriter<FpgmTable> = {
  tag: FpgmTag,
  write: writeFpgmTable,
}
