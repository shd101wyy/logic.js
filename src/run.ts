import { resolveGoal, type Goal, type GoalClause } from './goal.js'
import { isLVar, lvar, resetLVarCounter, type LVar } from './lvar.js'
import { ImmutableMap } from './substitution.js'
import { deepwalk } from './term.js'

/** Result of a query, keyed by each queried logic variable's id. */
export type QueryResult = Record<string, unknown>

export interface Run {
  /** Collect every solution. */
  (vars: LVar | LVar[], goal: GoalClause): QueryResult[]
  /** Collect at most `num` solutions. */
  (num: number, vars: LVar | LVar[], goal: GoalClause): QueryResult[]
}

/**
 * Run a logic program.
 *
 * ```ts
 * const x = lvar('x')
 * run(1, [x], eq(x, 1))    // [{ x: 1 }]
 * run([x], eq(x, 1))       // [{ x: 1 }]
 * ```
 */
export const run: Run = (...args: unknown[]): QueryResult[] => {
  resetLVarCounter()

  let num: number
  let vars: LVar | LVar[]
  let goal: GoalClause

  if (args.length === 2) {
    goal = args[1] as GoalClause
    vars = args[0] as LVar | LVar[]
    num = -1 // collect all solutions
  } else {
    num = args[0] as number
    vars = args[1] as LVar | LVar[]
    goal = args[2] as GoalClause
  }

  // `num` caps the result count. `0`, `NaN` and `undefined` yield no
  // solutions, matching the original `while (num)` loop. The two-argument
  // form passes -1 to mean "collect all", as does any negative value.
  let remaining: number
  if (num === -1 || num < 0) remaining = -1
  else if (Number.isFinite(num) && num > 0) remaining = num
  else remaining = 0

  // Accept a single variable or any non-array value, matching the original
  // `if (!(vars instanceof Array)) vars = [vars]` behavior.
  const queryVars = Array.isArray(vars) ? vars : [vars]
  const results: QueryResult[] = []

  const sMap = new ImmutableMap<LVar, unknown>()
  const gen = resolveGoal(goal)(sMap)

  while (remaining !== 0) {
    const res = gen.next()
    if (res.done) break
    const next = res.value
    if (next) {
      if (remaining > 0) remaining--
      // A null prototype avoids collisions with keys such as `__proto__`.
      const result: QueryResult = Object.create(null)
      for (const v of queryVars) {
        // The original keyed results with `r[v]`, which stringifies a non-LVar
        // query such as `run(1, 5, goal)` to `{ "5": ... }`.
        const key = isLVar(v) ? v.id : String(v)
        result[key] = deepwalk(v, next)
      }
      results.push(result)
    }
  }

  return results
}

export { lvar }
export type { Goal }
