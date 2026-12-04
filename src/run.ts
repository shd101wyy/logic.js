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

  const queryVars = isLVar(vars) ? [vars] : vars
  const results: QueryResult[] = []

  const sMap = new ImmutableMap<LVar, unknown>()
  const gen = resolveGoal(goal)(sMap)

  while (num !== 0) {
    const res = gen.next()
    if (res.done) break
    const next = res.value
    if (next) {
      if (num > 0) num--
      const result: QueryResult = {}
      for (const v of queryVars) {
        result[v.id] = deepwalk(v, next)
      }
      results.push(result)
    }
  }

  return results
}

export { lvar }
export type { Goal }
