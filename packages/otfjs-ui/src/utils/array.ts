/** `[fn(0), fn(1), …, fn(n - 1)]`. */
export function range<T>(n: number, fn: (i: number) => T): T[] {
  return Array.from({ length: n }, (_, i) => fn(i))
}
