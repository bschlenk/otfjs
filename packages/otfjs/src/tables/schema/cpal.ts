// https://learn.microsoft.com/en-us/typography/opentype/spec/cpal

import { s } from '@otfjs/buffer-gen/schema'

const ColorRecord = s.struct('ColorRecord', {
  blue: s.u8(),
  green: s.u8(),
  red: s.u8(),
  alpha: s.u8('0 is transparent, 255 is opaque'),
})

export const PaletteType = s.flags('PaletteType', s.u32(), {
  usableWithLightBackground: 0,
  usableWithDarkBackground: 1,
})

const v0Fields = {
  numPaletteEntries: s.u16('Number of colors in each palette'),
  numPalettes: s.u16(),
  numColorRecords: s.u16(),
  colorRecords: s.offset32(s.array('numColorRecords', ColorRecord), {
    doc: 'The colors of every palette',
  }),
  colorRecordIndices: s.array('numPalettes', s.u16()),
}

export const CpalTable = s.versioned('CpalTable', s.u16(), {
  0: s.struct('CpalTable0', v0Fields),
  1: s.struct('CpalTable1', {
    ...v0Fields,
    paletteTypes: s.offset32(s.array('numPalettes', PaletteType), {
      nullable: true,
    }),
    paletteLabels: s.offset32(s.array('numPalettes', s.u16()), {
      nullable: true,
      doc: 'A name ID for each palette, or 0xFFFF for none',
    }),
    paletteEntryLabels: s.offset32(s.array('numPaletteEntries', s.u16()), {
      nullable: true,
      doc: 'A name ID for each color in a palette, or 0xFFFF for none',
    }),
  }),
})
