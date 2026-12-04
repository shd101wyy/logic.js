import type { Goal, GoalClause } from './goal.js'
import { and, eq, or } from './goal.js'
import { isLVar, lvar } from './lvar.js'
import { DOT, type Term } from './term.js'

/**
 * `conso(first, rest, out)` succeeds when `out` is `[first, ...rest]`.
 *
 * When `rest` is a logic variable the list is constructed as an improper list
 * `[first, DOT, rest]`, which `deepwalk` expands once `rest` is bound.
 * Otherwise `rest` must be an array; any other value is a programming error
 * and throws rather than failing the goal, since it cannot be a list.
 */
export function conso(first: Term, rest: Term, out: Term): Goal {
  if (isLVar(rest)) {
    return eq([first, DOT, rest], out)
  }
  if (!Array.isArray(rest)) {
    throw new TypeError(
      `conso: rest must be an array or a logic variable, received ${describe(rest)}`,
    )
  }
  return eq([first, ...rest], out)
}

function describe(value: unknown): string {
  if (value === null) return 'null'
  if (Array.isArray(value)) return 'an array'
  return typeof value
}

/** `firsto(first, out)` succeeds when `first` is the head of `out`. */
export function firsto(first: Term, out: Term): GoalClause {
  return (rest: Term = lvar()) => conso(first, rest, out)
}

/** `resto(rest, out)` succeeds when `rest` is the tail of `out`. */
export function resto(rest: Term, out: Term): GoalClause {
  return (first: Term = lvar()) => conso(first, rest, out)
}

/** `emptyo(x)` succeeds when `x` is the empty array. */
export function emptyo(x: Term): Goal {
  return eq(x, [])
}

/** `membero(x, arr)` succeeds when `x` is an element of `arr`. */
export function membero(x: Term, arr: Term): Goal {
  return or(
    (first: Term = lvar()) => and(firsto(first, arr), eq(first, x)),
    (rest: Term = lvar()) => and(resto(rest, arr), membero(x, rest)),
  )
}

/** `appendo(seq1, seq2, out)` succeeds when `out` is `seq1` followed by `seq2`. */
export function appendo(seq1: Term, seq2: Term, out: Term): Goal {
  return or(
    and(emptyo(seq1), eq(seq2, out)),
    (first: Term = lvar(), rest: Term = lvar(), rec: Term = lvar()) =>
      and(conso(first, rest, seq1), conso(first, rec, out), appendo(rest, seq2, rec)),
  )
}

/**
 * Build a relation from ground rows.
 *
 * ```ts
 * const parent = facts(['Steve', 'Bob'], ['Henry', 'Alice'])
 * parent('Steve', lvar()) // Bob
 * ```
 */
export function facts(...rows: Term[][]): (...args: Term[]) => Goal {
  return (...args: Term[]) =>
    or(...rows.map((row) => and(...row.map((value, i) => eq(value, args[i])))))
}

/** A goal that keeps producing solutions forever. */
export function anyo(goal: GoalClause): Goal {
  return or(goal, () => anyo(goal))
}
