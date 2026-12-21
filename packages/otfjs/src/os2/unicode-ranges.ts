// Unicode blocks for the OS/2 ulUnicodeRange bits, from the OpenType spec.
// https://learn.microsoft.com/en-us/typography/opentype/spec/os2#ulunicoderange1-bits-031ulunicoderange2-bits-3263ulunicoderange3-bits-6495ulunicoderange4-bits-96127

/**
 * The spec's blocks as pairs of numbers, sorted by code point: how far a
 * block starts after the one before, and its bit, or -1 for code points
 * in no block. Each runs until the next one starts. Storing the distance
 * between starts, rather than each start and end, keeps this small.
 */
// prettier-ignore
export const UNICODE_RANGE_BLOCKS: readonly number[] = [
  0, 0, // U+0000 Basic Latin
  128, 1, // U+0080 Latin-1 Supplement
  128, 2, // U+0100 Latin Extended-A
  128, 3, // U+0180 Latin Extended-B
  208, 4, // U+0250 IPA Extensions
  96, 5, // U+02B0 Spacing Modifier Letters
  80, 6, // U+0300 Combining Diacritical Marks
  112, 7, // U+0370 Greek and Coptic
  144, 9, // U+0400 Cyrillic
  256, 9, // U+0500 Cyrillic Supplement
  48, 10, // U+0530 Armenian
  96, 11, // U+0590 Hebrew
  112, 13, // U+0600 Arabic
  256, 71, // U+0700 Syriac
  80, 13, // U+0750 Arabic Supplement
  48, 72, // U+0780 Thaana
  64, 14, // U+07C0 NKo
  64, -1, // U+0800 No block
  256, 15, // U+0900 Devanagari
  128, 16, // U+0980 Bengali
  128, 17, // U+0A00 Gurmukhi
  128, 18, // U+0A80 Gujarati
  128, 19, // U+0B00 Oriya
  128, 20, // U+0B80 Tamil
  128, 21, // U+0C00 Telugu
  128, 22, // U+0C80 Kannada
  128, 23, // U+0D00 Malayalam
  128, 73, // U+0D80 Sinhala
  128, 24, // U+0E00 Thai
  128, 25, // U+0E80 Lao
  128, 70, // U+0F00 Tibetan
  256, 74, // U+1000 Myanmar
  160, 26, // U+10A0 Georgian
  96, 28, // U+1100 Hangul Jamo
  256, 75, // U+1200 Ethiopic
  384, 75, // U+1380 Ethiopic Supplement
  32, 76, // U+13A0 Cherokee
  96, 77, // U+1400 Unified Canadian Aboriginal Syllabics
  640, 78, // U+1680 Ogham
  32, 79, // U+16A0 Runic
  96, 84, // U+1700 Tagalog
  32, 84, // U+1720 Hanunoo
  32, 84, // U+1740 Buhid
  32, 84, // U+1760 Tagbanwa
  32, 80, // U+1780 Khmer
  128, 81, // U+1800 Mongolian
  176, -1, // U+18B0 No block
  80, 93, // U+1900 Limbu
  80, 94, // U+1950 Tai Le
  48, 95, // U+1980 New Tai Lue
  96, 80, // U+19E0 Khmer Symbols
  32, 96, // U+1A00 Buginese
  32, -1, // U+1A20 No block
  224, 27, // U+1B00 Balinese
  128, 112, // U+1B80 Sundanese
  64, -1, // U+1BC0 No block
  64, 113, // U+1C00 Lepcha
  80, 114, // U+1C50 Ol Chiki
  48, -1, // U+1C80 No block
  128, 4, // U+1D00 Phonetic Extensions
  128, 4, // U+1D80 Phonetic Extensions Supplement
  64, 6, // U+1DC0 Combining Diacritical Marks Supplement
  64, 29, // U+1E00 Latin Extended Additional
  256, 30, // U+1F00 Greek Extended
  256, 31, // U+2000 General Punctuation
  112, 32, // U+2070 Superscripts And Subscripts
  48, 33, // U+20A0 Currency Symbols
  48, 34, // U+20D0 Combining Diacritical Marks For Symbols
  48, 35, // U+2100 Letterlike Symbols
  80, 36, // U+2150 Number Forms
  64, 37, // U+2190 Arrows
  112, 38, // U+2200 Mathematical Operators
  256, 39, // U+2300 Miscellaneous Technical
  256, 40, // U+2400 Control Pictures
  64, 41, // U+2440 Optical Character Recognition
  32, 42, // U+2460 Enclosed Alphanumerics
  160, 43, // U+2500 Box Drawing
  128, 44, // U+2580 Block Elements
  32, 45, // U+25A0 Geometric Shapes
  96, 46, // U+2600 Miscellaneous Symbols
  256, 47, // U+2700 Dingbats
  192, 38, // U+27C0 Miscellaneous Mathematical Symbols-A
  48, 37, // U+27F0 Supplemental Arrows-A
  16, 82, // U+2800 Braille Patterns
  256, 37, // U+2900 Supplemental Arrows-B
  128, 38, // U+2980 Miscellaneous Mathematical Symbols-B
  128, 38, // U+2A00 Supplemental Mathematical Operators
  256, 37, // U+2B00 Miscellaneous Symbols and Arrows
  256, 97, // U+2C00 Glagolitic
  96, 29, // U+2C60 Latin Extended-C
  32, 8, // U+2C80 Coptic
  128, 26, // U+2D00 Georgian Supplement
  48, 98, // U+2D30 Tifinagh
  80, 75, // U+2D80 Ethiopic Extended
  96, 9, // U+2DE0 Cyrillic Extended-A
  32, 31, // U+2E00 Supplemental Punctuation
  128, 59, // U+2E80 CJK Radicals Supplement
  128, 59, // U+2F00 Kangxi Radicals
  224, -1, // U+2FE0 No block
  16, 59, // U+2FF0 Ideographic Description Characters
  16, 48, // U+3000 CJK Symbols And Punctuation
  64, 49, // U+3040 Hiragana
  96, 50, // U+30A0 Katakana
  96, 51, // U+3100 Bopomofo
  48, 52, // U+3130 Hangul Compatibility Jamo
  96, 59, // U+3190 Kanbun
  16, 51, // U+31A0 Bopomofo Extended
  32, 61, // U+31C0 CJK Strokes
  48, 50, // U+31F0 Katakana Phonetic Extensions
  16, 54, // U+3200 Enclosed CJK Letters And Months
  256, 55, // U+3300 CJK Compatibility
  256, 59, // U+3400 CJK Unified Ideographs Extension A
  6592, 99, // U+4DC0 Yijing Hexagram Symbols
  64, 59, // U+4E00 CJK Unified Ideographs
  20992, 83, // U+A000 Yi Syllables
  1168, 83, // U+A490 Yi Radicals
  64, -1, // U+A4D0 No block
  48, 12, // U+A500 Vai
  320, 9, // U+A640 Cyrillic Extended-B
  96, -1, // U+A6A0 No block
  96, 5, // U+A700 Modifier Tone Letters
  32, 29, // U+A720 Latin Extended-D
  224, 100, // U+A800 Syloti Nagri
  48, -1, // U+A830 No block
  16, 53, // U+A840 Phags-pa
  64, 115, // U+A880 Saurashtra
  96, -1, // U+A8E0 No block
  32, 116, // U+A900 Kayah Li
  48, 117, // U+A930 Rejang
  48, -1, // U+A960 No block
  160, 118, // U+AA00 Cham
  96, -1, // U+AA60 No block
  416, 56, // U+AC00 Hangul Syllables
  11184, -1, // U+D7B0 No block
  80, 57, // U+D800 Non-Plane 0 *
  2048, 60, // U+E000 Private Use Area (plane 0)
  6400, 61, // U+F900 CJK Compatibility Ideographs
  512, 62, // U+FB00 Alphabetic Presentation Forms
  80, 63, // U+FB50 Arabic Presentation Forms-A
  688, 91, // U+FE00 Variation Selectors
  16, 65, // U+FE10 Vertical Forms
  16, 64, // U+FE20 Combining Half Marks
  16, 65, // U+FE30 CJK Compatibility Forms
  32, 66, // U+FE50 Small Form Variants
  32, 67, // U+FE70 Arabic Presentation Forms-B
  144, 68, // U+FF00 Halfwidth And Fullwidth Forms
  240, 69, // U+FFF0 Specials
  16, 101, // U+10000 Linear B Syllabary
  128, 101, // U+10080 Linear B Ideograms
  128, 101, // U+10100 Aegean Numbers
  64, 102, // U+10140 Ancient Greek Numbers
  80, 119, // U+10190 Ancient Symbols
  64, 120, // U+101D0 Phaistos Disc
  48, -1, // U+10200 No block
  128, 121, // U+10280 Lycian
  32, 121, // U+102A0 Carian
  64, -1, // U+102E0 No block
  32, 85, // U+10300 Old Italic
  48, 86, // U+10330 Gothic
  32, -1, // U+10350 No block
  48, 103, // U+10380 Ugaritic
  32, 104, // U+103A0 Old Persian
  64, -1, // U+103E0 No block
  32, 87, // U+10400 Deseret
  80, 105, // U+10450 Shavian
  48, 106, // U+10480 Osmanya
  48, -1, // U+104B0 No block
  848, 107, // U+10800 Cypriot Syllabary
  64, -1, // U+10840 No block
  192, 58, // U+10900 Phoenician
  32, 121, // U+10920 Lydian
  32, -1, // U+10940 No block
  192, 108, // U+10A00 Kharoshthi
  96, -1, // U+10A60 No block
  5536, 110, // U+12000 Cuneiform
  1024, 110, // U+12400 Cuneiform Numbers and Punctuation
  128, -1, // U+12480 No block
  43904, 88, // U+1D000 Byzantine Musical Symbols
  256, 88, // U+1D100 Musical Symbols
  256, 88, // U+1D200 Ancient Greek Musical Notation
  80, -1, // U+1D250 No block
  176, 109, // U+1D300 Tai Xuan Jing Symbols
  96, 111, // U+1D360 Counting Rod Numerals
  32, -1, // U+1D380 No block
  128, 89, // U+1D400 Mathematical Alphanumeric Symbols
  1024, -1, // U+1D800 No block
  6144, 122, // U+1F000 Mahjong Tiles
  48, 122, // U+1F030 Domino Tiles
  112, -1, // U+1F0A0 No block
  3936, 59, // U+20000 CJK Unified Ideographs Extension B
  42720, -1, // U+2A6E0 No block
  20768, 61, // U+2F800 CJK Compatibility Ideographs Supplement
  544, -1, // U+2FA20 No block
  722400, 92, // U+E0000 Tags
  128, -1, // U+E0080 No block
  128, 91, // U+E0100 Variation Selectors Supplement
  240, -1, // U+E01F0 No block
  65040, 90, // U+F0000 Private Use (plane 15)
  65534, -1, // U+FFFFE No block
  2, 90, // U+100000 Private Use (plane 16)
  65534, -1, // U+10FFFE No block
]
