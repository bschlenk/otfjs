import { describe, expect, it } from 'vitest'

import { Heap } from '../heap.js'

describe('Heap', () => {
  it('pops items least first', () => {
    const heap = numbers()
    for (const n of [5, 3, 8, 1, 9, 2]) heap.push(n)
    expect(popAll(heap)).toEqual([1, 2, 3, 5, 8, 9])
  })

  it('pops the same order as sorting', () => {
    // A fixed pseudo-random sequence, with repeats
    let seed = 1
    const values = Array.from({ length: 1000 }, () => {
      seed = (seed * 16807) % 2147483647
      return seed % 100
    })
    const heap = numbers()
    for (const n of values) heap.push(n)
    expect(popAll(heap)).toEqual([...values].sort((a, b) => a - b))
  })

  it('pops items comparing equal, all of them', () => {
    const heap = new Heap<{ key: number; name: string }>(
      (a, b) => a.key - b.key,
    )
    for (const name of ['a', 'b', 'c']) heap.push({ key: 1, name })
    heap.push({ key: 0, name: 'first' })

    expect(heap.pop().name).toBe('first')
    const rest = [heap.pop(), heap.pop(), heap.pop()].map((x) => x.name)
    expect(rest.sort()).toEqual(['a', 'b', 'c'])
  })

  it('takes pushes between pops', () => {
    const heap = numbers()
    heap.push(4)
    heap.push(2)
    expect(heap.pop()).toBe(2)
    heap.push(1)
    heap.push(3)
    expect(popAll(heap)).toEqual([1, 3, 4])
  })

  it('counts its items, down to empty', () => {
    const heap = numbers()
    heap.push(1)
    heap.push(2)
    expect(heap.size).toBe(2)
    heap.pop()
    expect(heap.pop()).toBe(2)
    expect(heap.size).toBe(0)
  })

  it('throws when popped empty', () => {
    expect(() => numbers().pop()).toThrow('Cannot pop an empty heap')
  })
})

function numbers() {
  return new Heap<number>((a, b) => a - b)
}

function popAll(heap: Heap<number>): number[] {
  const result: number[] = []
  while (heap.size) result.push(heap.pop())
  return result
}
