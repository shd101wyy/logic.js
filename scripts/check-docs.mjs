/**
 * Execute every documentation example against the built library.
 *
 * This keeps the docs honest: if a snippet on the site stops matching the
 * library's behavior, `npm run check:docs` fails.
 */
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { compileExample, SECTIONS } from '../docs/examples.js'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(import.meta.url)
const logic = require(resolve(root, 'dist/index.cjs'))

let checked = 0
const failures = []

for (const section of SECTIONS) {
  for (const example of section.examples) {
    checked += 1
    let actual
    try {
      actual = compileExample(example.body)(logic)
    } catch (error) {
      failures.push({
        id: example.id,
        message: `threw ${error instanceof Error ? error.constructor.name : 'error'}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      })
      continue
    }

    const actualJson = JSON.stringify(actual)
    const expectedJson = JSON.stringify(example.expected)
    if (actualJson !== expectedJson) {
      failures.push({
        id: example.id,
        message: `output mismatch\n         expected: ${expectedJson}\n         actual:   ${actualJson}`,
      })
    }
  }
}

if (failures.length) {
  console.error(`check-docs: ${failures.length} of ${checked} examples failed`)
  for (const failure of failures) {
    console.error(`  FAIL ${failure.id}`)
    console.error(`       ${failure.message}`)
  }
  process.exit(1)
}

console.log(`check-docs: all ${checked} examples match the build`)
