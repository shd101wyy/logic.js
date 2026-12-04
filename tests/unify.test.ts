import { describe, expect, it } from 'vitest'
import {
  deepwalk,
  DOT,
  ImmutableMap,
  lvar,
  unify,
  walk,
  type LVar,
  type Substitution,
} from '../src/index.js'

function emptyMap(): Substitution {
  return new ImmutableMap<LVar, unknown>()
}

describe('ImmutableMap', () => {
  it('is persistent: set returns a new map', () => {
    const empty = emptyMap()
    const one = empty.set(lvar('x'), 1)
    expect(empty.toMap().size).toBe(0)
    expect(one.toMap().size).toBe(1)
  })

  it('replaces an existing key', () => {
    const x = lvar('x')
    const map = emptyMap().set(x, 1).set(x, 2)
    expect(map.toMap().size).toBe(1)
    expect(map.get(x)).toBe(2)
  })

  it('distinguishes a missing key from a key bound to undefined', () => {
    const x = lvar('x')
    const map = emptyMap().set(x, undefined)
    expect(map.get(x)).toBeUndefined()
    expect(map.has(x)).toBe(true)
    expect(map.has(lvar('y'))).toBe(false)
  })
})

describe('walk', () => {
  it('returns a primitive unchanged', () => {
    expect(walk(12, emptyMap())).toBe(12)
  })

  it('returns an unbound variable itself', () => {
    const x = lvar('x')
    expect(walk(x, emptyMap())).toBe(x)
  })

  it('resolves a bound variable', () => {
    const x = lvar('x')
    expect(walk(x, emptyMap().set(x, 12))).toBe(12)
  })

  it('follows chains of variables', () => {
    const x = lvar('x')
    const y = lvar('y')
    const sMap = emptyMap().set(x, y).set(y, 13)
    expect(walk(x, sMap)).toBe(13)
  })

  it('resolves a variable bound to undefined', () => {
    const x = lvar('x')
    expect(walk(x, emptyMap().set(x, undefined))).toBeUndefined()
  })
})

describe('deepwalk', () => {
  it('resolves variables inside arrays', () => {
    const x = lvar('x')
    const sMap = emptyMap().set(x, 1)
    expect(deepwalk([x, 2], sMap)).toEqual([1, 2])
  })

  it('expands an improper list whose tail is bound', () => {
    const tail = lvar('tail')
    const sMap = emptyMap().set(tail, [2, 3])
    expect(deepwalk([1, DOT, tail], sMap)).toEqual([1, 2, 3])
  })

  it('expands an improper list whose tail is a single value', () => {
    const tail = lvar('tail')
    const sMap = emptyMap().set(tail, 2)
    expect(deepwalk([1, DOT, tail], sMap)).toEqual([1, 2])
  })

  it('leaves a plain array without DOT untouched', () => {
    expect(deepwalk([0], emptyMap())).toEqual([0])
  })
})

describe('unify', () => {
  it('binds a variable to a value', () => {
    const x = lvar('x')
    const sMap = unify(x, 'banana', emptyMap())
    expect(sMap).not.toBeNull()
    expect(walk(x, sMap!)).toBe('banana')
  })

  it('binds symmetrically', () => {
    const x = lvar('x')
    const sMap = unify('banana', x, emptyMap())
    expect(sMap).not.toBeNull()
    expect(walk(x, sMap!)).toBe('banana')
  })

  it('unifies two variables', () => {
    const x = lvar('x')
    const y = lvar('y')
    const sMap = unify(x, y, emptyMap())
    expect(sMap).not.toBeNull()
    expect(walk(x, sMap!)).toBe(y)
  })

  it('succeeds when already equal', () => {
    const x = lvar('x')
    const sMap = emptyMap().set(x, 12)
    expect(unify(x, 12, sMap)).toBe(sMap)
  })

  it('fails on conflicting bindings', () => {
    const x = lvar('x')
    const sMap = emptyMap().set(x, 2)
    expect(unify(x, 1, sMap)).toBeNull()
  })

  it('unifies empty arrays', () => {
    expect(unify([], [], emptyMap())).not.toBeNull()
  })

  it('unifies arrays element-wise', () => {
    const x = lvar('x')
    const sMap = unify([1, x, 3], [1, 2, 3], emptyMap())
    expect(sMap).not.toBeNull()
    expect(walk(x, sMap!)).toBe(2)
  })

  it('fails on arrays of different lengths', () => {
    expect(unify([1, 2], [1, 2, 3], emptyMap())).toBeNull()
    expect(unify([1, 2, 3], [1, 2], emptyMap())).toBeNull()
  })

  it('fails on mismatched primitives', () => {
    expect(unify(1, 2, emptyMap())).toBeNull()
    expect(unify('a', 1, emptyMap())).toBeNull()
  })

  it('treats an explicit undefined binding as bound', () => {
    const x = lvar('x')
    const sMap = unify(x, undefined, emptyMap())
    expect(sMap).not.toBeNull()
    expect(walk(x, sMap!)).toBeUndefined()
    // Because `x` is bound to undefined, it no longer unifies with 1.
    expect(unify(x, 1, sMap!)).toBeNull()
  })

  it('unifies an improper list against a concrete list (x-side DOT)', () => {
    const rest = lvar('rest')
    const sMap = unify([1, DOT, rest], [1, 2, 3], emptyMap())
    expect(sMap).not.toBeNull()
    expect(deepwalk(rest, sMap!)).toEqual([2, 3])
  })

  it('unifies a concrete list against an improper list (y-side DOT)', () => {
    const rest = lvar('rest')
    const sMap = unify([1, 2, 3], [1, DOT, rest], emptyMap())
    expect(sMap).not.toBeNull()
    expect(deepwalk(rest, sMap!)).toEqual([2, 3])
  })

  it('unifies an empty improper tail', () => {
    const rest = lvar('rest')
    const sMap = unify([1, DOT, rest], [1], emptyMap())
    expect(sMap).not.toBeNull()
    expect(deepwalk(rest, sMap!)).toEqual([])
  })
})
