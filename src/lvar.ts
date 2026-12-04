/**
 * Logic variables.
 *
 * A logic variable is a placeholder that a logic program can bind to a value.
 * Two logic variables are equal only when they are the same object.
 */

let lvarCounter = 0

export class LVar<Id extends string = string> {
  readonly id: Id

  constructor(id: Id) {
    this.id = id
  }

  toString(): string {
    return this.id
  }
}

/**
 * Create a logic variable.
 *
 * @param id Optional identifier used when the variable is printed or returned
 *   from `run`. Defaults to a generated `~.<n>` id.
 */
export function lvar<Id extends string = string>(id?: Id): LVar<Id> {
  if (!id) {
    return new LVar(`~.${lvarCounter++}` as Id)
  }
  return new LVar(id)
}

export function isLVar(x: unknown): x is LVar {
  return x instanceof LVar
}

/** Reset the auto-generated id counter. Called by `run` for repeatable ids. */
export function resetLVarCounter(): void {
  lvarCounter = 0
}
