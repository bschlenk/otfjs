// https://learn.microsoft.com/en-us/typography/opentype/spec/prep

import { s } from '@otfjs/buffer-gen/schema'

export const PrepTable = s.alias(
  'PrepTable',
  s.bytes(s.toEnd),
  'Instructions, run whenever the point size or transformation changes',
)
