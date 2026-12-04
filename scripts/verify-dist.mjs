/**
 * Verify that every published entry point exposes the same API and produces
 * the expected results. Run after `npm run build`.
 */
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const EXPECTED_EXPORTS = [
  'LVar',
  'add',
  'and',
  'anyo',
  'appendo',
  'arrayo',
  'conso',
  'deepwalk',
  'div',
  'emptyo',
  'eq',
  'facts',
  'fail',
  'firsto',
  'ge',
  'gt',
  'isArray',
  'isLVar',
  'le',
  'lt',
  'lvar',
  'membero',
  'mul',
  'numbero',
  'or',
  'resto',
  'run',
  'stringo',
  'sub',
  'succeed',
  'unify',
  'walk',
]

let failures = 0

function check(label, fn) {
  try {
    fn()
    console.log(`  ok   ${label}`)
  } catch (error) {
    failures += 1
    console.error(`  FAIL ${label}`)
    console.error(`       ${error instanceof Error ? error.message : String(error)}`)
  }
}

function assert(condition, message) {
  if (!condition) throw new Error(message)
}

function assertApi(logic, label) {
  for (const name of EXPECTED_EXPORTS) {
    assert(typeof logic[name] === 'function', `${label} is missing export ${name}`)
  }
}

function assertWorks(logic, label) {
  const x = logic.lvar('x')
  assert(
    JSON.stringify(logic.run(1, [x], logic.eq(x, 1))) === JSON.stringify([{ x: 1 }]),
    `${label} run/eq returned unexpected result`,
  )
}

console.log('verifying dist entry points')

// CommonJS
const require = createRequire(import.meta.url)
const cjs = require(resolve(root, 'dist/index.cjs'))
check('CommonJS require exposes the full API', () => assertApi(cjs, 'dist/index.cjs'))
check('CommonJS require runs a query', () => assertWorks(cjs, 'dist/index.cjs'))

// ESM
const esm = await import(resolve(root, 'dist/index.js'))
check('ESM import exposes the full API', () => assertApi(esm, 'dist/index.js'))
check('ESM import runs a query', () => assertWorks(esm, 'dist/index.js'))

// Browser IIFE global
const globalSource = readFileSync(resolve(root, 'dist/logic.global.js'), 'utf8')
const sandbox = { console, Symbol, Map, Array, Object, JSON, Error, TypeError }
sandbox.window = sandbox
sandbox.globalThis = sandbox
vm.createContext(sandbox)
vm.runInContext(globalSource, sandbox, { filename: 'dist/logic.global.js' })
const globalLogic = sandbox.logic ?? sandbox.window.logic
check('IIFE build defines a global', () => {
  assert(globalLogic && typeof globalLogic === 'object', 'global `logic` was not defined')
  assertApi(globalLogic, 'logic.global.js')
  assertWorks(globalLogic, 'logic.global.js')
})

// Type declarations
const dts = readFileSync(resolve(root, 'dist/index.d.ts'), 'utf8')
check('type declarations exist', () => {
  assert(dts.length > 0, 'dist/index.d.ts is empty')
  for (const name of ['run', 'lvar', 'Goal', 'QueryResult']) {
    assert(dts.includes(name), `dist/index.d.ts does not mention ${name}`)
  }
})

if (failures) {
  console.error(`\n${failures} check(s) failed`)
  process.exit(1)
}
console.log('\nall dist checks passed')
