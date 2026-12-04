import { describe, expect, it } from 'vitest'
import {
  add,
  and,
  appendo,
  conso,
  emptyo,
  eq,
  firsto,
  gt,
  lvar,
  membero,
  mul,
  or,
  resto,
  run,
  type Goal,
} from '../src/index.js'

describe('conso', () => {
  it('splits a list into head and tail', () => {
    const x = lvar('x')
    const y = lvar('y')
    expect(run(1, [x, y], conso(x, y, [1, 2, 3]))).toEqual([
      { x: 1, y: [2, 3] },
    ])
  })

  it('builds a list from a head and a concrete tail', () => {
    const x = lvar('x')
    expect(run(1, [x], conso(1, [2, 3], x))).toEqual([{ x: [1, 2, 3] }])
  })

  it('unifies against the empty list with a variable tail', () => {
    const x = lvar('x')
    const y = lvar('y')
    expect(run(1, [x, y], conso(x, y, [1]))).toEqual([{ x: 1, y: [] }])
  })
})

describe('firsto and resto', () => {
  it('firsto extracts the head', () => {
    const x = lvar('x')
    expect(run(1, [x], firsto(x, [1, 2, 3]))).toEqual([{ x: 1 }])
  })

  it('firsto fails on an empty list', () => {
    const x = lvar('x')
    expect(run(1, [x], firsto(x, []))).toEqual([])
  })

  it('resto extracts the tail', () => {
    const x = lvar('x')
    expect(run(1, [x], resto(x, [1, 2, 3]))).toEqual([{ x: [2, 3] }])
  })

  it('resto fails on an empty list', () => {
    const x = lvar('x')
    expect(run(1, [x], resto(x, []))).toEqual([])
  })
})

describe('emptyo', () => {
  it('succeeds on []', () => {
    const x = lvar('x')
    expect(run(1, [x], and(eq(x, []), emptyo(x)))).toEqual([{ x: [] }])
  })

  it('fails on non-empty lists', () => {
    expect(run(1, [lvar('x')], emptyo([1]))).toEqual([])
  })
})

describe('membero', () => {
  it('enumerates every member', () => {
    const x = lvar('x')
    expect(run([x], membero(x, [1, 2, 3]))).toEqual([
      { x: 1 },
      { x: 2 },
      { x: 3 },
    ])
  })

  it('filters by a bound value', () => {
    const x = lvar('x')
    expect(run(1, [x], and(eq(x, 2), membero(x, [1, 2, 3])))).toEqual([
      { x: 2 },
    ])
  })

  it('fails for values that are not members', () => {
    const x = lvar('x')
    expect(run(1, [x], and(eq(x, 9), membero(x, [1, 2, 3])))).toEqual([])
  })
})

describe('appendo', () => {
  it('splits a list at every possible point', () => {
    const x = lvar('x')
    const y = lvar('y')
    expect(run([x, y], appendo(x, y, [1, 2]))).toEqual([
      { x: [], y: [1, 2] },
      { x: [1], y: [2] },
      { x: [1, 2], y: [] },
    ])
  })

  it('concatenates two concrete lists', () => {
    const x = lvar('x')
    expect(run(1, [x], appendo([1, 2], [3, 4], x))).toEqual([
      { x: [1, 2, 3, 4] },
    ])
  })

  it('fills in the second list', () => {
    const x = lvar('x')
    expect(run(1, [x], appendo([1, 2], x, [1, 2, 3, 4]))).toEqual([
      { x: [3, 4] },
    ])
  })
})

/** `length(Arr, N)` from the original tests/length.js, now type-checked. */
function length(arr: unknown, n: unknown): Goal {
  return or(
    and(emptyo(arr), eq(n, 0)),
    (head = lvar(), rest = lvar(), n1 = lvar()) =>
      and(conso(head, rest, arr), length(rest, n1), add(n1, 1, n)),
  )
}

/** `factorial(N, F)` from the original tests/factorial.js, now type-checked. */
function factorial(n: unknown, f: unknown): Goal {
  return or(
    and(eq(n, 0), eq(f, 1)),
    (n1 = lvar(), f1 = lvar()) =>
      and(gt(n, 0), add(n1, 1, n), factorial(n1, f1), mul(f1, n, f)),
  )
}

describe('relational programs', () => {
  it('computes list length', () => {
    const x = lvar('x')
    expect(run(1, [x], length([], x))).toEqual([{ x: 0 }])
    expect(run(1, [x], length([1, 2, 3], x))).toEqual([{ x: 3 }])
  })

  it('computes factorial', () => {
    const x = lvar('x')
    expect(run(1, [x], factorial(6, x))).toEqual([{ x: 720 }])
  })
})
