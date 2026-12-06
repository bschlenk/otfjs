/**
 * @see https://learn.microsoft.com/en-us/typography/opentype/spec/otff#table-directory
 * @see https://developer.apple.com/fonts/TrueType-Reference-Manual/RM06/Chap6.html#ScalerTypeNote
 */
export const enum SfntVersion {
  TRUE_TYPE = 0x00010000,
  OPEN_TYPE = 0x4f54544f, // "OTTO"
  APPLE_TRUE_TYPE = 0x74727565, // "true"
  POST_SCRIPT = 0x74797031, // "typ1"
}

export enum PlatformId {
  Unicode = 0,
  Macintosh = 1,
  ISO = 2,
  Windows = 3,
  Custom = 4,
}

export enum NameId {
  CopyrightNotice = 0,
  FontFamilyName = 1,
  FontSubfamilyName = 2,
  UniqueFontIdentifier = 3,
  FullFontName = 4,
  VersionString = 5,
  PostScriptName = 6,
  Trademark = 7,
  Manufacturer = 8,
  Designer = 9,
  Description = 10,
  VendorUrl = 11,
  DesignerUrl = 12,
  LicenseDescription = 13,
  LicenseUrl = 14,
  TypographicFamilyName = 16,
  TypographicSubfamilyName = 17,
  CompatibleFull = 18,
  SampleText = 19,
  PostScriptCidFindfontName = 20,
  WwsFamilyName = 21,
  WwsSubfamilyName = 22,
  LightBackgroundPalette = 23,
  DarkBackgroundPalette = 24,
  VariationsPostScriptNamePrefix = 25,
}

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
