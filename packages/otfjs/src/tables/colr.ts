// https://learn.microsoft.com/en-us/typography/opentype/spec/colr
//
// The table mirrors the spec. `getColorGlyph` turns a glyph's paints into a
// tree for rendering, and `hasColorGlyph` says whether there is one.

import type { TableReader } from '../table-reader.js'
import type { TableWriter } from '../table-writer.js'
import { type ColrTable, readColrTable, writeColrTable } from './colr.gen.js'

export { CompositeMode } from '../colr/colr.enums.js'
export * from './colr.gen.js'

export const ColrTag = 'COLR'

export const ColrTableReader: TableReader<ColrTable> = {
  tag: ColrTag,
  read: readColrTable,
}

export const ColrTableWriter: TableWriter<ColrTable> = {
  tag: ColrTag,
  write: writeColrTable,
}
