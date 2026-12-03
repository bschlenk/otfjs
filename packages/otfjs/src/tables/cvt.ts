// https://learn.microsoft.com/en-us/typography/opentype/spec/cvt

import type { TableReader } from '../table-reader.js'
import type { TableWriter } from '../table-writer.js'
import { type CvtTable, readCvtTable, writeCvtTable } from './cvt.gen.js'

export { type CvtTable, readCvtTable, writeCvtTable } from './cvt.gen.js'

export const CvtTag = 'cvt '

export const CvtTableReader: TableReader<CvtTable> = {
  tag: CvtTag,
  read: readCvtTable,
}

export const CvtTableWriter: TableWriter<CvtTable> = {
  tag: CvtTag,
  write: writeCvtTable,
}
