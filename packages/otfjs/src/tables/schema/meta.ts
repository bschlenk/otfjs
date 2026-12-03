// https://learn.microsoft.com/en-us/typography/opentype/spec/meta

import { s } from '@otfjs/buffer-gen/schema'

const MetaDataMap = s.struct('MetaDataMap', {
  tag: s.tag(),
  data: s.offset32(s.bytes(s.toEnd), { length: 'dataLength' }),
  dataLength: s.u32(),
})

// The table with each entry as raw bytes. meta.ts parses `dlng` and `slng`.
export const RawMetaTable = s.struct('RawMetaTable', {
  version: s.u32(),
  flags: s.u32(),
  _reserved: s.reserved(4),
  dataMapsCount: s.u32(),
  dataMaps: s.array('dataMapsCount', MetaDataMap),
})
