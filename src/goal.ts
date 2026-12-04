import { type Substitution, unify } from './term.js'

/**
 * A goal consumes a substitution map and yields zero or more extended
 * substitution maps. Yielding `null` (or `undefined`) signals failure.
 */
export type Goal = (sMap: Substitution) => Generator<Substitution | null, void, unknown>

/**
 * A goal can be supplied directly or wrapped in a thunk. Thunks let callers
 * create fresh logic variables for each evaluation.
 */
export type GoalClause = Goal | (() => Goal)

/**
 * Internal helper: functions are either goals (generator functions) or thunks.
 * We cannot rely on `constructor.name` because bundlers and minifiers rename
 * functions, so check whether the function is a generator function by calling
 * it and inspecting the result.
 */
function isGeneratorFunction(fn: unknown): boolean {
  if (typeof fn !== 'function') return false
  // `GeneratorFunction.prototype[Symbol.toStringTag]` is "GeneratorFunction"
  return Object.prototype.toString.call(fn) === '[object GeneratorFunction]'
}

/**
 * Normalize a clause into a goal. Generator-function goals are used directly;
 * anything else (including thunks) is called to produce a goal.
 */
export function resolveGoal(clause: GoalClause): Goal {
  if (isGeneratorFunction(clause)) {
    return clause as Goal
  }
  return (clause as () => Goal)()
}

/** A goal that always succeeds with the current substitution. */
export function succeed(): Goal {
  return function* (sMap) {
    yield sMap
  }
}

/** A goal that always fails. */
export function fail(): Goal {
  return function* () {
    yield null
  }
}

/**
 * Conjunction: all clauses must succeed. Solutions are produced lazily and
 * left-to-right.
 */
export function and(...clauses: GoalClause[]): Goal {
  return function* (sMap) {
    function* helper(offset: number, current: Substitution): Generator<Substitution | null, void, unknown> {
      if (offset === clauses.length) return

      const gen = resolveGoal(clauses[offset])(current)
      while (true) {
        const res = gen.next()
        if (res.done) break
        const next = res.value as Substitution | null
        if (next) {
          if (offset === clauses.length - 1) {
            yield next
          } else {
            yield* helper(offset + 1, next)
          }
        } else {
          yield null
        }
      }
    }

    yield* helper(0, sMap)
  }
}

/**
 * Disjunction: try each clause in turn.
 *
 * An optional leading number limits the number of solutions produced by this
 * `or` goal, mirroring the `count` extension in the original library.
 */
export function or(...clauses: GoalClause[]): Goal
export function or(count: number, ...clauses: GoalClause[]): Goal
export function or(...args: Array<number | GoalClause>): Goal {
  let count: number | false = false
  if (typeof args[0] === 'number') {
    count = args[0]
    args.shift()
  }
  const clauses = args as GoalClause[]

  return function* (sMap) {
    function* helper(
      offset: number,
      current: Substitution,
      solNum: number,
    ): Generator<Substitution | null, void, unknown> {
      if (offset === clauses.length) return

      const gen = resolveGoal(clauses[offset])(current)
      while (true) {
        const res = gen.next()
        if (res.done) break
        const next = res.value as Substitution | null
        if (next) {
          yield next
          solNum++
          if (count && solNum >= count) return
        }
      }

      yield* helper(offset + 1, current, solNum)
    }

    yield* helper(0, sMap, 0)
  }
}

/** Unify `x` and `y`. */
export function eq(x: unknown, y: unknown): Goal {
  return function* (sMap) {
    yield unify(x, y, sMap)
  }
}
