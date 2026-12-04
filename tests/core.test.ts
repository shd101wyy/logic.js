import { describe, expect, it } from 'vitest'
import {
  and,
  anyo,
  eq,
  fail,
  facts,
  isLVar,
  lvar,
  membero,
  or,
  run,
  succeed,
  type Goal,
} from '../src/index.js'

describe('lvar', () => {
  it('keeps the given id', () => {
    const x = lvar('x')
    expect(x.id).toBe('x')
    expect(x.toString()).toBe('x')
    expect(isLVar(x)).toBe(true)
  })

  it('generates sequential ids', () => {
    const a = lvar()
    const b = lvar()
    expect(a.id).toBe('~.0')
    expect(b.id).toBe('~.1')
  })

  it('resets generated ids on each run', () => {
    const x = lvar('x')
    expect(run(1, [x], eq(x, 1))).toEqual([{ x: 1 }])
    const fresh = lvar()
    expect(fresh.id).toBe('~.0')
  })

  it('does not treat plain values as logic variables', () => {
    expect(isLVar(1)).toBe(false)
    expect(isLVar(null)).toBe(false)
    expect(isLVar(undefined)).toBe(false)
  })
})

describe('run & eq', () => {
  it('returns named query variables', () => {
    const x = lvar('x')
    expect(run(1, [x], eq(x, 1))).toEqual([{ x: 1 }])
  })

  it('accepts a single logic variable instead of an array', () => {
    const x = lvar('x')
    expect(run(1, x, eq(x, 2))).toEqual([{ x: 2 }])
  })

  it('supports the two-argument form to collect all solutions', () => {
    const x = lvar('x')
    expect(run([x], or(eq(x, 1), eq(x, 2), eq(x, 3)))).toEqual([
      { x: 1 },
      { x: 2 },
      { x: 3 },
    ])
  })

  it('limits results with a numeric count', () => {
    const x = lvar('x')
    expect(run(2, [x], or(eq(x, 1), eq(x, 2), eq(x, 3)))).toEqual([
      { x: 1 },
      { x: 2 },
    ])
  })

  it('resolves triangular substitutions', () => {
    const x = lvar('x')
    const y = lvar('y')
    expect(run(1, [x], and(eq(x, y), eq(y, 3)))).toEqual([{ x: 3 }])
  })

  it('fails when the same variable is bound to different values', () => {
    const x = lvar('x')
    expect(run(1, [x], and(eq(x, 5), eq(x, 6)))).toEqual([])
  })

  it('returns an empty array when no solution exists', () => {
    const x = lvar('x')
    expect(run(1, [x], eq(4, 5))).toEqual([])
  })

  it('works with unnamed query variables', () => {
    const x = lvar()
    expect(run(1, [x], eq(x, 'hello'))).toEqual([{ '~.0': 'hello' }])
  })

  it('returns unbound query variables as LVar instances', () => {
    const x = lvar('x')
    const results = run(1, [x], succeed())
    expect(results).toHaveLength(1)
    expect(isLVar(results[0].x)).toBe(true)
  })

  describe('argument handling', () => {
    it('treats 0, NaN and undefined num as "no solutions"', () => {
      const x = lvar('x')
      expect(run(0, [x], eq(x, 1))).toEqual([])
      expect(run(NaN, [x], eq(x, 1))).toEqual([])
      expect(run(undefined as unknown as number, [x], eq(x, 1))).toEqual([])
    })

    it('does not loop forever on a non-finite count with an infinite goal', () => {
      const x = lvar('x')
      expect(() => run(NaN, [x], anyo(eq(x, 1)))).not.toThrow()
      expect(run(NaN, [x], anyo(eq(x, 1)))).toEqual([])
    })

    it('collects every solution for a negative count', () => {
      const x = lvar('x')
      expect(run(-1, [x], or(eq(x, 1), eq(x, 2)))).toEqual([{ x: 1 }, { x: 2 }])
    })

    it('wraps a non-array query variable', () => {
      const x = lvar('x')
      expect(run(1, x, eq(x, 'v'))).toEqual([{ x: 'v' }])
    })

    it('keys results by String(value) for non-variable queries', () => {
      expect(run(1, 5 as never, eq(5, 5))).toEqual([{ 5: 5 } as never])
    })

    it('preserves a __proto__ query id', () => {
      const x = lvar('__proto__')
      const results = run(1, [x], eq(x, 1))
      expect(Object.prototype.hasOwnProperty.call(results[0], '__proto__')).toBe(true)
    })
  })
})

describe('and', () => {
  it('conjoins goals', () => {
    const x = lvar('x')
    const y = lvar('y')
    expect(run(1, [x, y], and(eq(x, y), eq(y, 3)))).toEqual([{ x: 3, y: 3 }])
  })

  it('accepts thunks that create fresh variables', () => {
    const x = lvar('x')
    expect(
      run(
        1,
        [x],
        and((y = lvar()) => eq(x, 1), (y = lvar()) => eq(y, 2)),
      ),
    ).toEqual([{ x: 1 }])
  })

  it('fails when any conjunct fails', () => {
    const x = lvar('x')
    expect(run(1, [x], and(eq(x, 1), fail()))).toEqual([])
  })
})

describe('or', () => {
  it('unions goals', () => {
    const x = lvar('x')
    expect(run([x], or(eq(x, 1), eq(x, 2)))).toEqual([{ x: 1 }, { x: 2 }])
  })

  it('supports a leading count argument', () => {
    const x = lvar('x')
    expect(run([x], or(2, eq(x, 1), eq(x, 2), eq(x, 3)))).toEqual([
      { x: 1 },
      { x: 2 },
    ])
  })

  it('skips failing branches', () => {
    const x = lvar('x')
    expect(
      run([x], or(eq(x, 1), and(eq(x, 2), fail()), eq(x, 3))),
    ).toEqual([{ x: 1 }, { x: 3 }])
  })

  it('does not leak a count between runs or invocations', () => {
    const x = lvar('x')
    const goal = or(1, eq(x, 1), eq(x, 2))
    expect(run([x], goal)).toEqual([{ x: 1 }])
    expect(run([x], goal)).toEqual([{ x: 1 }])
  })

  it('stops mid-clause when the count is reached', () => {
    const x = lvar('x')
    expect(run([x], or(2, membero(x, [1, 2, 3])))).toEqual([{ x: 1 }, { x: 2 }])
  })

  it('counts solutions across clauses', () => {
    const x = lvar('x')
    expect(run([x], or(2, eq(x, 1), eq(x, 2), eq(x, 3)))).toEqual([
      { x: 1 },
      { x: 2 },
    ])
  })

  it('treats a count of 0 as unlimited', () => {
    const x = lvar('x')
    expect(run([x], or(0, eq(x, 1), eq(x, 2)))).toEqual([{ x: 1 }, { x: 2 }])
  })
})

describe('goal argument forms', () => {
  it('accepts a plain (non-generator) goal function', () => {
    const x = lvar('x')
    const goal: Goal = (sMap) =>
      (function* () {
        yield sMap
      })()
    expect(run(1, [x], and(eq(x, 1), goal))).toEqual([{ x: 1 }])
  })

  it('accepts a zero-argument thunk returning a goal', () => {
    const x = lvar('x')
    const thunk = () => eq(x, 2)
    expect(run(1, [x], thunk)).toEqual([{ x: 2 }])
  })
})

describe('succeed, fail and anyo', () => {
  it('succeed keeps the substitution', () => {
    const x = lvar('x')
    expect(run([x], and(eq(x, 1), succeed()))).toEqual([{ x: 1 }])
  })

  it('fail produces no results', () => {
    const x = lvar('x')
    expect(run([x], and(eq(x, 1), fail()))).toEqual([])
  })

  it('anyo repeats solutions forever', () => {
    const x = lvar('x')
    expect(run(5, [x], anyo(or(eq(x, 1), eq(x, 2))))).toEqual([
      { x: 1 },
      { x: 2 },
      { x: 1 },
      { x: 2 },
      { x: 1 },
    ])
  })
})

describe('facts', () => {
  const parent = facts(
    ['Steve', 'Bob'],
    ['Steve', 'Henry'],
    ['Henry', 'Alice'],
  )

  it('queries facts by argument', () => {
    const x = lvar('x')
    expect(run(1, [x], parent(x, 'Alice'))).toEqual([{ x: 'Henry' }])
  })

  it('returns multiple matches', () => {
    const x = lvar('x')
    expect(run(2, [x], parent('Steve', x))).toEqual([
      { x: 'Bob' },
      { x: 'Henry' },
    ])
  })

  it('supports rules built on top of facts', () => {
    const x = lvar('x')
    const grandparent = (a: unknown, b: unknown) => {
      const z = lvar()
      return and(parent(a, z), parent(z, b))
    }
    expect(run(1, [x], grandparent(x, 'Alice'))).toEqual([{ x: 'Steve' }])
  })
})
