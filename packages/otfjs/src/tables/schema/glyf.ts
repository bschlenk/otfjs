// https://learn.microsoft.com/en-us/typography/opentype/spec/glyf

import { s } from '@otfjs/buffer-gen/schema'

// The flag byte stored for each point of a simple glyph
export const GlyfFlags = s.flags('GlyfFlags', s.u8(), {
  onCurvePoint: 0,
  xShortVector: 1,
  yShortVector: 2,
  repeat: 3,
  xIsSameOrPositiveXShortVector: 4,
  yIsSameOrPositiveYShortVector: 5,
  contoursOverlap: 6,
})

// The flags on each component of a composite glyph
export const GlyfCompositeFlags = s.flags('GlyfCompositeFlags', s.u16(), {
  arg1And2AreWords: 0,
  argsAreXYValues: 1,
  roundXYToGrid: 2,
  weHaveAScale: 3,
  moreComponents: 5,
  weHaveAnXAndYScale: 6,
  weHaveATwoByTwo: 7,
  weHaveInstructions: 8,
  useMyMetrics: 9,
  overlapCompound: 10,
  scaledComponentOffset: 11,
  unscaledComponentOffset: 12,
})

// A component's offset (signed) or point number (unsigned), in a byte or a
// word
const arg = s.select(
  {
    '$flags.arg1And2AreWords && $flags.argsAreXYValues': s.i16(),
    '$flags.arg1And2AreWords': s.u16(),
    '$flags.argsAreXYValues': s.i8(),
  },
  s.u8(),
)

export const GlyfComponent = s.struct('GlyfComponent', {
  flags: GlyfCompositeFlags,
  glyphIndex: s.u16(),
  arg1: arg,
  arg2: arg,
  // A scale, separate x and y scales, or a 2x2 transform
  extra: s.array(
    'flags.weHaveAScale ? 1 : flags.weHaveAnXAndYScale ? 2 : flags.weHaveATwoByTwo ? 4 : 0',
    s.f2dot14(),
  ),
})

const bounds = {
  xMin: s.i16(),
  yMin: s.i16(),
  xMax: s.i16(),
  yMax: s.i16(),
}

// One glyph. Glyphs with no outline and no instructions take no bytes, so
// `readGlyf` and the glyf writer handle those before getting here.
export const Glyf = s.match('Glyf', 'numberOfContours', s.i16(), {
  simple: {
    when: '$numberOfContours >= 0',
    write: '$endPtsOfContours.length',
    struct: s.struct('GlyfSimple', {
      ...bounds,
      endPtsOfContours: s.array('numberOfContours', s.u16()),
      instructions: s.bytes(s.leadingCount(s.u16())),
      // The flags and coordinates of each point
      pointData: s.custom('GlyfPoints', '../glyf/glyf.points.js', {
        args: ['endPtsOfContours'],
        spread: true,
      }),
    }),
  },
  composite: {
    when: '$numberOfContours < 0',
    write: '-1',
    struct: s.struct('GlyfComposite', {
      ...bounds,
      components: s.array(
        s.whileFlag('flags', 'moreComponents'),
        GlyfComponent,
      ),
      instructions: s.when(
        '$components.some((c) => c.flags.weHaveInstructions)',
        s.bytes(s.leadingCount(s.u16())),
      ),
    }),
  },
})
