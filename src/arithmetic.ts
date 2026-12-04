import type { Goal } from './goal.js'
import { isLVar } from './lvar.js'
import { isArray, type Substitution, type Term, unify, walk } from './term.js'

function isNumber(x: Term): x is number {
  return typeof x === 'number'
}

/** Unify two terms directly against a substitution map. */
function* eqTerm(x: Term, y: Term, sMap: Substitution): Generator<Substitution | null, void, unknown> {
  yield unify(x, y, sMap)
}

/**
 * `add(a, b, c)` succeeds when `a + b === c`.
 *
 * At most one argument may be an unbound logic variable, so the relation is
 * only usable in the forward direction plus a single solve.
 */
export function add(a: Term, b: Term, c: Term): Goal {
  return function* (sMap) {
    const av = walk(a, sMap)
    const bv = walk(b, sMap)
    const cv = walk(c, sMap)

    let lvar_: Term = null
    let numOfLVars = 0

    if (isLVar(av)) {
      lvar_ = av
      numOfLVars++
    }
    if (isLVar(bv)) {
      lvar_ = bv
      numOfLVars++
    }
    if (isLVar(cv)) {
      lvar_ = cv
      numOfLVars++
    }

    if (numOfLVars === 0) {
      if (isNumber(av) && isNumber(bv) && av + bv === cv) yield sMap
      else yield null
    } else if (numOfLVars === 1) {
      if (lvar_ === av) {
        if (isNumber(cv) && isNumber(bv)) yield* eqTerm(av, cv - bv, sMap)
        else yield null
      } else if (lvar_ === bv) {
        if (isNumber(cv) && isNumber(av)) yield* eqTerm(bv, cv - av, sMap)
        else yield null
      } else {
        if (isNumber(av) && isNumber(bv)) yield* eqTerm(cv, av + bv, sMap)
        else yield null
      }
    } else {
      yield null
    }
  }
}

/** `sub(a, b, c)` succeeds when `a - b === c`. */
export function sub(a: Term, b: Term, c: Term): Goal {
  return add(b, c, a)
}

/** `mul(a, b, c)` succeeds when `a * b === c`. */
export function mul(a: Term, b: Term, c: Term): Goal {
  return function* (sMap) {
    const av = walk(a, sMap)
    const bv = walk(b, sMap)
    const cv = walk(c, sMap)

    let lvar_: Term = null
    let numOfLVars = 0

    if (isLVar(av)) {
      lvar_ = av
      numOfLVars++
    }
    if (isLVar(bv)) {
      lvar_ = bv
      numOfLVars++
    }
    if (isLVar(cv)) {
      lvar_ = cv
      numOfLVars++
    }

    if (numOfLVars === 0) {
      if (isNumber(av) && isNumber(bv) && av * bv === cv) yield sMap
      else yield null
    } else if (numOfLVars === 1) {
      if (lvar_ === av) {
        if (isNumber(cv) && isNumber(bv)) yield* eqTerm(av, cv / bv, sMap)
        else yield null
      } else if (lvar_ === bv) {
        if (isNumber(cv) && isNumber(av)) yield* eqTerm(bv, cv / av, sMap)
        else yield null
      } else {
        if (isNumber(av) && isNumber(bv)) yield* eqTerm(cv, av * bv, sMap)
        else yield null
      }
    } else {
      yield null
    }
  }
}

/** `div(a, b, c)` succeeds when `a / b === c`. */
export function div(a: Term, b: Term, c: Term): Goal {
  return mul(b, c, a)
}

/** `lt(x, y)` succeeds when `x < y`. */
export function lt(x: Term, y: Term): Goal {
  return function* (sMap) {
    const xv = walk(x, sMap)
    const yv = walk(y, sMap)
    if (isNumber(xv) && isNumber(yv) && xv < yv) yield sMap
    yield null
  }
}

/** `le(x, y)` succeeds when `x <= y`. */
export function le(x: Term, y: Term): Goal {
  return function* (sMap) {
    const xv = walk(x, sMap)
    const yv = walk(y, sMap)
    if (isNumber(xv) && isNumber(yv) && xv <= yv) yield sMap
    yield null
  }
}

/** `gt(x, y)` succeeds when `x > y`. */
export function gt(x: Term, y: Term): Goal {
  return lt(y, x)
}

/** `ge(x, y)` succeeds when `x >= y`. */
export function ge(x: Term, y: Term): Goal {
  return le(y, x)
}

/** Succeeds when `x` resolves to a string. */
export function stringo(x: Term): Goal {
  return function* (sMap) {
    const val = walk(x, sMap)
    if (typeof val === 'string') yield sMap
    yield null
  }
}

/** Succeeds when `x` resolves to a number. */
export function numbero(x: Term): Goal {
  return function* (sMap) {
    const val = walk(x, sMap)
    if (typeof val === 'number') yield sMap
    yield null
  }
}

/** Succeeds when `x` resolves to an array. */
export function arrayo(x: Term): Goal {
  return function* (sMap) {
    const val = walk(x, sMap)
    if (isArray(val)) yield sMap
    yield null
  }
}
