import { add, arrayo, div, ge, gt, le, lt, mul, numbero, stringo, sub } from './arithmetic.js'
import { and, eq, fail, or, succeed } from './goal.js'
import { isLVar, lvar, LVar } from './lvar.js'
import { anyo, appendo, conso, emptyo, facts, firsto, membero, resto } from './relations.js'
import { run } from './run.js'
import { ImmutableMap } from './substitution.js'
import { DOT, deepwalk, isArray, unify, walk } from './term.js'

export type { Goal, GoalClause } from './goal.js'
export type { QueryResult, Run } from './run.js'
export type { Substitution, Term } from './term.js'

export {
  LVar,
  isLVar,
  lvar,
  run,
  and,
  or,
  eq,
  succeed,
  fail,
  facts,
  conso,
  firsto,
  resto,
  emptyo,
  membero,
  appendo,
  anyo,
  add,
  sub,
  mul,
  div,
  lt,
  le,
  gt,
  ge,
  numbero,
  stringo,
  arrayo,
  // Lower-level helpers, exported for parity with the historical module.
  ImmutableMap,
  DOT,
  isArray,
  walk,
  deepwalk,
  unify,
}
