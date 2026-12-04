import { describe, expect, it } from 'vitest'
import {
  add,
  and,
  arrayo,
  div,
  eq,
  ge,
  gt,
  le,
  lt,
  lvar,
  mul,
  numbero,
  run,
  stringo,
  sub,
} from '../src/index.js'

describe('add', () => {
  it('solves for the first argument', () => {
    const x = lvar('x')
    expect(run(1, [x], add(x, 2, 5))).toEqual([{ x: 3 }])
  })

  it('solves for the second argument', () => {
    const x = lvar('x')
    expect(run(1, [x], add(2, x, 5))).toEqual([{ x: 3 }])
  })

  it('solves for the third argument', () => {
    const x = lvar('x')
    expect(run(1, [x], add(2, 3, x))).toEqual([{ x: 5 }])
  })

  it('checks ground terms', () => {
    const x = lvar('x')
    expect(run(1, [x], and(eq(x, 0), add(2, 3, 5)))).toEqual([{ x: 0 }])
    expect(run(1, [x], and(eq(x, 0), add(2, 3, 6)))).toEqual([])
  })

  it('fails with more than one unknown', () => {
    const x = lvar('x')
    const y = lvar('y')
    expect(run(1, [x], add(x, y, 5))).toEqual([])
  })

  it('requires numeric operands, unlike the original coercing implementation', () => {
    // 0.0.x used bare `a + b === c`, which accepted strings and booleans.
    // The typed implementation rejects non-numbers; documented as a change.
    expect(run(1, [lvar('x')], add('1', 2, '12'))).toEqual([])
    expect(run(1, [lvar('x')], add(true, 1, 2))).toEqual([])
  })
})

describe('sub, mul and div', () => {
  it('subtracts', () => {
    const x = lvar('x')
    expect(run(1, [x], sub(15, x, 12))).toEqual([{ x: 3 }])
  })

  it('multiplies', () => {
    const x = lvar('x')
    expect(run(1, [x], mul(x, 2, 7))).toEqual([{ x: 3.5 }])
  })

  it('divides', () => {
    const x = lvar('x')
    expect(run(1, [x], div(12, x, 3))).toEqual([{ x: 4 }])
  })
})

describe('comparisons', () => {
  it('lt', () => {
    const x = lvar('x')
    expect(run([x], and(eq(x, 2), lt(x, 3)))).toEqual([{ x: 2 }])
    expect(run([x], and(eq(x, 3), lt(x, 3)))).toEqual([])
  })

  it('le', () => {
    const x = lvar('x')
    expect(run([x], and(eq(x, 3), le(x, 3)))).toEqual([{ x: 3 }])
    expect(run([x], and(eq(x, 4), le(x, 3)))).toEqual([])
  })

  it('gt', () => {
    const x = lvar('x')
    expect(run([x], and(eq(x, 2), gt(x, 1)))).toEqual([{ x: 2 }])
    expect(run([x], and(eq(x, 1), gt(x, 1)))).toEqual([])
  })

  it('ge', () => {
    const x = lvar('x')
    expect(run([x], and(eq(x, 1), ge(x, 1)))).toEqual([{ x: 1 }])
    expect(run([x], and(eq(x, 0), ge(x, 1)))).toEqual([])
  })

  it('fails when the value is not yet numeric', () => {
    const x = lvar('x')
    expect(run([x], gt(x, 1))).toEqual([])
  })
})

describe('type constraints', () => {
  it('numbero accepts numbers', () => {
    const x = lvar('x')
    expect(run([x], and(eq(x, 1), numbero(x)))).toEqual([{ x: 1 }])
  })

  it('numbero rejects non-numbers', () => {
    const x = lvar('x')
    expect(run([x], and(eq(x, '1'), numbero(x)))).toEqual([])
  })

  it('stringo accepts strings', () => {
    const x = lvar('x')
    expect(run([x], and(eq(x, 'a'), stringo(x)))).toEqual([{ x: 'a' }])
  })

  it('stringo rejects non-strings', () => {
    const x = lvar('x')
    expect(run([x], and(eq(x, 1), stringo(x)))).toEqual([])
  })

  it('arrayo accepts arrays', () => {
    const x = lvar('x')
    expect(run([x], and(eq(x, [1]), arrayo(x)))).toEqual([{ x: [1] }])
  })

  it('arrayo rejects non-arrays', () => {
    const x = lvar('x')
    expect(run([x], and(eq(x, 1), arrayo(x)))).toEqual([])
  })
})
