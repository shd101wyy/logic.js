/**
 * Runnable examples for the documentation site.
 *
 * Each `body` is executable JavaScript that receives the `logic` exports in
 * scope and must end with a `return`. The page renders the body with the
 * trailing `return` hidden, and runs it against the real browser build.
 *
 * `scripts/check-docs.mjs` imports this file and executes every example
 * against `dist/`, comparing the result with `expected`, so the site cannot
 * silently drift from the library.
 */

const lvar = 'const x = lvar(\'x\')\n'

export const SECTIONS = [
  {
    id: 'variables',
    title: 'Logic variables',
    examples: [
      {
        id: 'define-lvars',
        title: 'Logic variables are placeholders',
        body:
          "const q = lvar('q')\n" +
          'const a = lvar()\n' +
          'const b = lvar()\n' +
          'return [q.toString(), a.toString(), b.toString()]',
        expected: ['q', '~.0', '~.1'],
      },
    ],
  },
  {
    id: 'core',
    title: 'Core operators',
    examples: [
      {
        id: 'eq',
        title: 'eq unifies two terms',
        body: lvar + 'return run(1, [x], eq(x, 1))',
        expected: [{ x: 1 }],
      },
      {
        id: 'fresh',
        title: 'Fresh variables: a function returning a goal',
        body:
          lvar +
          'return run(1, [x], (y = lvar()) => and(eq(y, 1), eq(x, y)))',
        expected: [{ x: 1 }],
      },
      {
        id: 'or',
        title: 'or produces alternatives',
        body: lvar + 'return run([x], or(eq(x, 1), eq(x, 2)))',
        expected: [{ x: 1 }, { x: 2 }],
      },
      {
        id: 'and-fails',
        title: 'and fails when terms conflict',
        body: lvar + 'return run(1, [x], and(eq(x, 5), eq(x, 6)))',
        expected: [],
      },
      {
        id: 'count',
        title: 'run caps the number of solutions',
        body:
          lvar +
          'return run(2, [x], or(eq(x, 1), eq(x, 2), eq(x, 3)))',
        expected: [{ x: 1 }, { x: 2 }],
      },
      {
        id: 'triangular',
        title: 'Substitutions chain through variables',
        body:
          "const x = lvar('x')\n" +
          "const y = lvar('y')\n" +
          'return run(1, [x], and(eq(x, y), eq(y, 3)))',
        expected: [{ x: 3 }],
      },
    ],
  },
  {
    id: 'relations',
    title: 'Facts and rules',
    examples: [
      {
        id: 'facts',
        title: 'Build a relation from facts',
        body:
          "const parent = facts(\n" +
          "  ['Steve', 'Bob'],\n" +
          "  ['Steve', 'Henry'],\n" +
          "  ['Henry', 'Alice'],\n" +
          ')\n' +
          lvar +
          "return run(1, [x], parent(x, 'Alice'))",
        expected: [{ x: 'Henry' }],
      },
      {
        id: 'rules',
        title: 'A rule is a function that builds a goal',
        body:
          "const parent = facts(\n" +
          "  ['Steve', 'Bob'],\n" +
          "  ['Steve', 'Henry'],\n" +
          "  ['Henry', 'Alice'],\n" +
          ')\n' +
          'const grandparent = (a, b) => {\n' +
          '  const z = lvar()\n' +
          '  return and(parent(a, z), parent(z, b))\n' +
          '}\n' +
          lvar +
          "return run(1, [x], grandparent(x, 'Alice'))",
        expected: [{ x: 'Steve' }],
      },
    ],
  },
  {
    id: 'lists',
    title: 'Lists',
    examples: [
      {
        id: 'membero',
        title: 'membero enumerates list elements',
        body: lvar + 'return run([x], membero(x, [1, 2, 3]))',
        expected: [{ x: 1 }, { x: 2 }, { x: 3 }],
      },
      {
        id: 'conso',
        title: 'conso splits a list into head and tail',
        body:
          "const x = lvar('x')\n" +
          "const y = lvar('y')\n" +
          'return run(1, [x, y], conso(x, y, [1, 2, 3]))',
        expected: [{ x: 1, y: [2, 3] }],
      },
      {
        id: 'firsto-resto',
        title: 'firsto, resto and emptyo',
        body:
          "const x = lvar('x')\n" +
          'return [\n' +
          '  run(1, [x], firsto(x, [1, 2, 3])),\n' +
          '  run(1, [x], resto(x, [1, 2, 3])),\n' +
          '  run(1, [x], emptyo(x)),\n' +
          ']',
        expected: [[{ x: 1 }], [{ x: [2, 3] }], [{ x: [] }]],
      },
      {
        id: 'appendo',
        title: 'appendo works in every direction',
        body:
          "const x = lvar('x')\n" +
          "const y = lvar('y')\n" +
          'return run([x, y], appendo(x, y, [1, 2]))',
        expected: [
          { x: [], y: [1, 2] },
          { x: [1], y: [2] },
          { x: [1, 2], y: [] },
        ],
      },
      {
        id: 'length',
        title: 'Relations are programs: list length',
        body:
          'const length = (arr, n) => or(\n' +
          '  and(emptyo(arr), eq(n, 0)),\n' +
          '  (head = lvar(), rest = lvar(), n1 = lvar()) =>\n' +
          '    and(conso(head, rest, arr), length(rest, n1), add(n1, 1, n)),\n' +
          ')\n' +
          lvar +
          'return run(1, [x], length([1, 2, 3], x))',
        expected: [{ x: 3 }],
      },
    ],
  },
  {
    id: 'arithmetic',
    title: 'Arithmetic and comparison',
    examples: [
      {
        id: 'add',
        title: 'add solves for any one unknown',
        body:
          "const x = lvar('x')\n" +
          'return [\n' +
          '  run(1, [x], add(x, 2, 5)),\n' +
          '  run(1, [x], add(2, x, 5)),\n' +
          '  run(1, [x], add(2, 3, x)),\n' +
          ']',
        expected: [[{ x: 3 }], [{ x: 3 }], [{ x: 5 }]],
      },
      {
        id: 'mul-div',
        title: 'mul and div',
        body:
          "const x = lvar('x')\n" +
          'return [run(1, [x], mul(2, x, 7)), run(1, [x], div(12, x, 3))]',
        expected: [[{ x: 3.5 }], [{ x: 4 }]],
      },
      {
        id: 'compare',
        title: 'Comparisons filter solutions',
        body:
          "const x = lvar('x')\n" +
          'return [\n' +
          '  run([x], and(eq(x, 2), gt(x, 1))),\n' +
          '  run([x], and(eq(x, 2), lt(x, 1))),\n' +
          ']',
        expected: [[{ x: 2 }], []],
      },
    ],
  },
  {
    id: 'types',
    title: 'Type constraints',
    examples: [
      {
        id: 'stringo',
        title: 'stringo checks the resolved type',
        body:
          "const x = lvar('x')\n" +
          'return [\n' +
          "  run(1, [x], and(eq(x, 'hello'), stringo(x))),\n" +
          '  run(1, [x], and(eq(x, 1), stringo(x))),\n' +
          ']',
        expected: [[{ x: 'hello' }], []],
      },
    ],
  },
  {
    id: 'control',
    title: 'Control',
    examples: [
      {
        id: 'succeed-fail',
        title: 'succeed and fail',
        body:
          lvar +
          'return [\n' +
          '  run([x], and(eq(x, 1), succeed())),\n' +
          '  run([x], and(eq(x, 1), fail())),\n' +
          ']',
        expected: [[{ x: 1 }], []],
      },
      {
        id: 'anyo',
        title: 'anyo repeats a goal forever',
        body:
          lvar +
          'return run(4, [x], anyo(or(eq(x, 1), eq(x, 2))))',
        expected: [{ x: 1 }, { x: 2 }, { x: 1 }, { x: 2 }],
      },
    ],
  },
]

/** Names destructured into every example's scope. */
export const EXAMPLE_NAMES = [
  'lvar',
  'run',
  'and',
  'or',
  'eq',
  'facts',
  'conso',
  'firsto',
  'resto',
  'emptyo',
  'membero',
  'appendo',
  'anyo',
  'add',
  'sub',
  'mul',
  'div',
  'lt',
  'le',
  'gt',
  'ge',
  'numbero',
  'stringo',
  'arrayo',
  'succeed',
  'fail',
]

/** Compile an example body into a function of the `logic` module object. */
export function compileExample(body) {
  const destructure = `const { ${EXAMPLE_NAMES.join(', ')} } = logic\n`
  // eslint-disable-next-line no-new-func
  return new Function('logic', destructure + body)
}

/** The exact text to display: the body without its final `return`. */
export function displaySource(body) {
  const trimmed = body.replace(/\s+$/, '')
  if (trimmed.startsWith('return ')) {
    return trimmed.slice('return '.length)
  }
  const marker = '\nreturn '
  const idx = trimmed.lastIndexOf(marker)
  if (idx === -1) return trimmed
  return trimmed.slice(0, idx) + '\n' + trimmed.slice(idx + marker.length)
}
