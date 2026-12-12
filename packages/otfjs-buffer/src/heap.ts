import { assert } from './utils.js'

/** A binary heap, popping the least item by `compare`. */
export class Heap<T> {
  readonly #items: T[] = []
  readonly #compare: (a: T, b: T) => number

  constructor(compare: (a: T, b: T) => number) {
    this.#compare = compare
  }

  get size(): number {
    return this.#items.length
  }

  push(item: T) {
    const items = this.#items
    let i = items.push(item) - 1
    // Moves parents greater than the item down, until its place is found
    while (i > 0) {
      const parent = (i - 1) >> 1
      if (this.#compare(item, items[parent]) >= 0) break
      items[i] = items[parent]
      i = parent
    }
    items[i] = item
  }

  /** Removes and returns the least item. Throws if the heap is empty. */
  pop(): T {
    const items = this.#items
    assert(items.length > 0, 'Cannot pop an empty heap')
    if (items.length === 1) return items.pop()!

    // The last item takes the top's place, and moves down past lesser
    // children until its place is found
    const top = items[0]
    const last = items.pop()!
    const n = items.length
    let i = 0
    for (;;) {
      let child = 2 * i + 1
      if (child >= n) break
      if (child + 1 < n && this.#compare(items[child + 1], items[child]) < 0) {
        child++
      }
      if (this.#compare(items[child], last) >= 0) break
      items[i] = items[child]
      i = child
    }
    items[i] = last
    return top
  }
}
