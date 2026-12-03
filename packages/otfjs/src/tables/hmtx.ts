// https://learn.microsoft.com/en-us/typography/opentype/spec/hmtx

import type { TableReader } from '../table-reader.js'
import type { TableWriter } from '../table-writer.js'
import { HheaTableReader } from './hhea.js'
import { type HmtxTable, readHmtxTable, writeHmtxTable } from './hmtx.gen.js'
import { MaxpTableReader } from './maxp.js'

export {
  type HmtxTable,
  type LongHorMetric,
  readHmtxTable,
  writeHmtxTable,
} from './hmtx.gen.js'

export const HmtxTag = 'hmtx'

export const HmtxTableReader: TableReader<HmtxTable> = {
  tag: HmtxTag,
  read(view, font) {
    const { numberOfHMetrics } = font.readTable(HheaTableReader)
    const { numGlyphs } = font.readTable(MaxpTableReader)
    return readHmtxTable(view, numberOfHMetrics, numGlyphs)
  },
}

export const HmtxTableWriter: TableWriter<HmtxTable> = {
  tag: HmtxTag,
  write: writeHmtxTable,
}
