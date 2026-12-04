import { isLVar, type LVar } from './lvar.js'
import { ImmutableMap } from './substitution.js'

/**
 * Any value that can take part in a logic program.
 *
 * Terms are dynamic by nature: relation arguments may be logic variables,
 * primitives, arrays, or values still to be resolved through a substitution.
 */
export type Term = unknown

/** A substitution map from logic variables to terms. */
export type Substitution = ImmutableMap<LVar, Term>

/**
 * Marks the tail of an improper list such as `[1, dot, rest]`.
 *
 * Registered symbols are shared across module instances, so lists built by
 * one copy of this package (for example the CJS build) unify correctly when
 * read by another (the ESM build).
 */
export const DOT: symbol = Symbol.for('logic.js/dot')

export function isArray(x: Term): x is Term[] {
  return Array.isArray(x)
}

/**
 * Resolve a term through a substitution map.
 *
 * ```
 * walk(x, {x => 12})       // 12
 * walk(x, {x => y})        // y
 * walk(x, {x => y, y => 13}) // 13
 * walk(x, {y => 12})       // x
 * ```
 */
export function walk(key: Term, sMap: Substitution): Term {
  if (isLVar(key)) {
    if (!sMap.has(key)) return key
    return walk(sMap.get(key), sMap)
  }
  return key
}

/**
 * Like `walk`, but also descends into arrays and expands improper-list tails.
 */
export function deepwalk(key: Term, sMap: Substitution): Term {
  const val = walk(key, sMap)
  if (!isArray(val)) return val

  let out: Term[] = []
  for (let i = 0; i < val.length; i++) {
    const x = val[i]
    if (x === DOT) {
      const rest = deepwalk(val[i + 1], sMap)
      out = out.concat(rest as Term[])
      break
    }
    out.push(deepwalk(x, sMap))
  }
  return out
}

/**
 * Unify `x` and `y` under `sMap`, returning an extended substitution map or
 * `null` when the terms cannot be unified.
 */
export function unify(x: Term, y: Term, sMap: Substitution): Substitution | null {
  x = walk(x, sMap)
  y = walk(y, sMap)

  if (x === y) {
    return sMap
  } else if (isLVar(x)) {
    return sMap.set(x, y)
  } else if (isLVar(y)) {
    return sMap.set(y, x)
  } else if (isArray(x) && isArray(y)) {
    return unifyArray(x, y, sMap)
  } else {
    return null
  }
}

function unifyArray(x: Term[], y: Term[], sMap: Substitution): Substitution | null {
  if (!x.length && !y.length) return sMap
  if (x[0] === DOT) {
    return unify(x[1], y, sMap)
  } else if (y[0] === DOT) {
    return unify(y[1], x, sMap)
  } else if ((x.length && !y.length) || (!x.length && y.length)) {
    return null
  }

  const s = unify(x[0], y[0], sMap)
  return s && unify(x.slice(1), y.slice(1), s)
}
