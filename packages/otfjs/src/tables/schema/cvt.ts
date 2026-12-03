// https://learn.microsoft.com/en-us/typography/opentype/spec/cvt

import { s } from '@otfjs/buffer-gen/schema'

export const CvtTable = s.alias(
  'CvtTable',
  s.array(s.toEnd, s.i16()),
  'Values referenced by instructions, in font units',
)
