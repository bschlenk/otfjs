// Type 2 charstring operators, named as in the spec.
// https://adobe-type-tools.github.io/font-tech-notes/pdfs/5177.Type2.pdf
// Appendix A lists every operator.

/** One-byte operators. */
export const enum CharStringOp {
  hstem = 1,
  vstem = 3,
  vmoveto = 4,
  rlineto = 5,
  hlineto = 6,
  vlineto = 7,
  rrcurveto = 8,
  callsubr = 10,
  return = 11,
  /** Prefix of the two-byte operators in `CharStringEscapeOp`. */
  escape = 12,
  endchar = 14,
  hstemhm = 18,
  hintmask = 19,
  cntrmask = 20,
  rmoveto = 21,
  hmoveto = 22,
  vstemhm = 23,
  rcurveline = 24,
  rlinecurve = 25,
  vvcurveto = 26,
  hhcurveto = 27,
  callgsubr = 29,
  vhcurveto = 30,
  hvcurveto = 31,
}

/**
 * Two-byte operators: `CharStringOp.escape` and then a second byte. Each
 * value is both bytes, so `and`, the bytes `12 3`, is `0x0c03`. That keeps
 * them distinct from the one-byte operators, which reuse the same second
 * bytes.
 */
export const enum CharStringEscapeOp {
  and = 0x0c03,
  or = 0x0c04,
  not = 0x0c05,
  abs = 0x0c09,
  add = 0x0c0a,
  sub = 0x0c0b,
  div = 0x0c0c,
  neg = 0x0c0e,
  eq = 0x0c0f,
  drop = 0x0c12,
  put = 0x0c14,
  get = 0x0c15,
  ifelse = 0x0c16,
  random = 0x0c17,
  mul = 0x0c18,
  sqrt = 0x0c1a,
  dup = 0x0c1b,
  exch = 0x0c1c,
  index = 0x0c1d,
  roll = 0x0c1e,
  hflex = 0x0c22,
  flex = 0x0c23,
  hflex1 = 0x0c24,
  flex1 = 0x0c25,
}
