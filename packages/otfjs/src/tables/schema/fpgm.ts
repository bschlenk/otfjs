// https://learn.microsoft.com/en-us/typography/opentype/spec/fpgm

import { s } from '@otfjs/buffer-gen/schema'

export const FpgmTable = s.alias(
  'FpgmTable',
  s.bytes(s.toEnd),
  'Instructions, run once when the font is first used',
)
