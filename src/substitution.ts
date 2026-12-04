/**
 * A persistent map used for substitution maps.
 *
 * `set` returns a new map and never mutates the receiver, so goals can branch
 * from the same substitution without sharing mutable state.
 */
export class ImmutableMap<K = unknown, V = unknown> {
  readonly data: readonly (readonly [K, V])[]

  constructor(data: readonly (readonly [K, V])[] = []) {
    this.data = data
  }

  set(key: K, val: V): ImmutableMap<K, V> {
    const data: [K, V][] = []
    for (const pair of this.data) {
      if (key !== pair[0]) {
        data.push([pair[0], pair[1]])
      }
    }
    data.push([key, val])
    return new ImmutableMap(data)
  }

  get(key: K): V | undefined {
    for (const pair of this.data) {
      if (key === pair[0]) return pair[1]
    }
    return undefined
  }

  /**
   * Whether `key` has an entry. Unlike `get`, this distinguishes a missing key
   * from a key bound to `undefined`.
   */
  has(key: K): boolean {
    return this.data.some((pair) => key === pair[0])
  }

  toMap(): Map<K, V> {
    return new Map(this.data)
  }

  pprint(): void {
    console.log(this.toMap())
  }

  toString(): string {
    return this.toMap().toString()
  }
}
