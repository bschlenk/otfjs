// Enums for COLR tables and the color glyphs `getColorGlyph` builds from them.

/** How a gradient fills past its first and last color stops. */
export enum Extend {
  /**	Use nearest color stop */
  PAD = 0,
  /**	Repeat from farthest color stop */
  REPEAT = 1,
  /**	Mirror color line from nearest end */
  REFLECT = 2,
}

/** How COLR's PaintComposite combines its source and backdrop. */
export enum CompositeMode {
  CLEAR = 0,
  // Source ("Copy” in Composition & Blending Level 1)
  SRC = 1,
  // Destination
  DEST = 2,
  // Source Over
  SRC_OVER = 3,
  // Destination Over
  DEST_OVER = 4,
  // Source In
  SRC_IN = 5,
  // Destination In
  DEST_IN = 6,
  // Source Out
  SRC_OUT = 7,
  // Destination Out
  DEST_OUT = 8,
  // Source Atop
  SRC_ATOP = 9,
  // Destination Atop
  DEST_ATOP = 10,
  XOR = 11,
  // Plus (“Lighter” in Composition & Blending Level 1)
  PLUS = 12,

  // Separable color blend modes:

  SCREEN = 13,
  OVERLAY = 14,
  DARKEN = 15,
  LIGHTEN = 16,
  COLOR_DODGE = 17,
  COLOR_BURN = 18,
  HARD_LIGHT = 19,
  SOFT_LIGHT = 20,
  DIFFERENCE = 21,
  EXCLUSION = 22,
  MULTIPLY = 23,

  // Non-separable color blend modes:

  HSL_HUE = 24,
  HSL_SATURATION = 25,
  HSL_COLOR = 26,
  HSL_LUMINOSITY = 27,
}

/** The kinds of node in a color glyph's tree, from `getColorGlyph`. */
export enum ColorRecordType {
  SOLID = 2,
  LINEAR_GRADIENT = 4,
  RADIAL_GRADIENT = 6,
  GLYPH = 10,
  TRANSFORM = 12,
  COMPOSITE = 32,
}
