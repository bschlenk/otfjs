// https://learn.microsoft.com/en-us/typography/opentype/spec/hmtx

import { s } from '@otfjs/buffer-gen/schema'

const LongHorMetric = s.struct('LongHorMetric', {
  advanceWidth: s.u16('Advance width, in font design units'),
  leftSideBearing: s.i16('Glyph left side bearing, in font design units'),
})

export const HmtxTable = s.struct(
  'HmtxTable',
  {
    longHorMetrics: s.array('numberOfHMetrics', LongHorMetric),
    leftSideBearings: s.array('numGlyphs - numberOfHMetrics', s.i16()),
  },
  {
    // numberOfHMetrics from hhea, numGlyphs from maxp
    args: { numberOfHMetrics: s.u16(), numGlyphs: s.u16() },
  },
)
