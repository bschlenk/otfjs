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

/** Two-byte operators: the second byte, after `CharStringOp.escape`. */
export const enum CharStringEscapeOp {
  and = 3,
  or = 4,
  not = 5,
  abs = 9,
  add = 10,
  sub = 11,
  div = 12,
  neg = 14,
  eq = 15,
  drop = 18,
  put = 20,
  get = 21,
  ifelse = 22,
  random = 23,
  mul = 24,
  sqrt = 26,
  dup = 27,
  exch = 28,
  index = 29,
  roll = 30,
  hflex = 34,
  flex = 35,
  hflex1 = 36,
  flex1 = 37,
}
