// This file is auto-generated from src/tables/schema/meta.ts.
// Run `pnpm generate` to regenerate. Do not edit manually.
import { type Reader, Writer } from '@otfjs/buffer'

export interface RawMetaTable {
  version: number
  flags: number
  dataMaps: MetaDataMap[]
}

export function readRawMetaTable(r: Reader): RawMetaTable {
  const version = r.u32()
  const flags = r.u32()
  r.skip(4)
  const dataMapsCount = r.u32()
  const dataMaps = r.array(dataMapsCount, readMetaDataMap)

  return {
    version,
    flags,
    dataMaps,
  }
}

export function writeRawMetaTable(d: RawMetaTable): Uint8Array {
  const w = new Writer()
  w.table(() => {
    w.u32(d.version)
    w.u32(d.flags)
    w.skip(4)
    w.u32(d.dataMaps.length)
    for (const item of d.dataMaps) {
      writeMetaDataMap(w, item)
    }
  })
  return w.toBuffer()
}

export interface MetaDataMap {
  tag: string
  data: Uint8Array
}

export function readMetaDataMap(r: Reader): MetaDataMap {
  const tag = r.tag()
  const dataOffset = r.u32()
  const dataLength = r.u32()
  const data = r.subtable(dataOffset, dataLength).u8Array()

  return {
    tag,
    data,
  }
}

export function writeMetaDataMap(w: Writer, d: MetaDataMap): void {
  w.tag(d.tag)
  w.offset32(() => w.buffer(d.data))
  w.u32(d.data.length)
}
