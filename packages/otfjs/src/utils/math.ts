export function symmetricRound(n: number) {
  return Math.sign(n) * Math.round(Math.abs(n))
}

export function symmetricFloor(n: number) {
  return Math.sign(n) * Math.floor(Math.abs(n))
}

export function symmetricCeil(n: number) {
  return Math.sign(n) * Math.ceil(Math.abs(n))
}

/**
 * `n` rounded to an integer, with halves rounded up.
 * Never -0, which `Math.round` gives for values between -0.5 and 0.
 */
export function roundToUnit(n: number) {
  return Math.round(n) || 0
}
