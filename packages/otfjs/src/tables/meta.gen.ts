// This file is auto-generated from src/tables/schema/meta.ts.
// Run `pnpm generate` to regenerate. Do not edit manually.
import { type Reader, Writer } from '@otfjs/buffer'

export interface RawMetaTable {
  version: number
  flags: number
  dataMaps: MetaDataMap[]
}

export function readRawMetaTable(r_: Reader): RawMetaTable {
  const version = r_.u32()
  const flags = r_.u32()
  r_.skip(4)
  const dataMapsCount = r_.u32()
  const dataMaps = r_.array(dataMapsCount, readMetaDataMap)

  return {
    version,
    flags,
    dataMaps,
  }
}

export function writeRawMetaTable(d_: RawMetaTable): Uint8Array {
  const w_ = new Writer()
  w_.table(() => {
    w_.u32(d_.version)
    w_.u32(d_.flags)
    w_.skip(4)
    w_.u32(d_.dataMaps.length)
    for (const item of d_.dataMaps) {
      writeMetaDataMap(w_, item)
    }
  })
  return w_.toBuffer()
}

export interface MetaDataMap {
  tag: string
  data: Uint8Array
}

export function readMetaDataMap(r_: Reader): MetaDataMap {
  const tag = r_.tag()
  const dataOffset = r_.u32()
  const dataLength = r_.u32()
  const data = r_.subtable(dataOffset, dataLength).u8Array()

  return {
    tag,
    data,
  }
}

export function writeMetaDataMap(w_: Writer, d_: MetaDataMap): void {
  w_.tag(d_.tag)
  w_.offset32((w_) => w_.buffer(d_.data))
  w_.u32(d_.data.length)
}
