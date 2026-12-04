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
  // class and symbol exports checked separately below
]

/** Non-function exports that must also be present. */
const EXPECTED_VALUE_EXPORTS = ['ImmutableMap', 'LVar', 'DOT']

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
  for (const name of EXPECTED_VALUE_EXPORTS) {
    assert(logic[name] != null, `${label} is missing export ${name}`)
  }
  assert(typeof logic.DOT === 'symbol', `${label}'s DOT is not a symbol`)
  assert(typeof logic.ImmutableMap === 'function', `${label}'s ImmutableMap is not a class`)
}

/** The default export must mirror the named exports (0.0.x interop). */
function assertDefaultExport(mod, label) {
  assert(mod.default, `${label} has no default export`)
  for (const name of EXPECTED_EXPORTS) {
    assert(typeof mod.default[name] === 'function', `${label} default export is missing ${name}`)
  }
  assert(mod.default.lvar === mod.lvar, `${label} default and named lvar differ`)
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
check('CommonJS default export mirrors named exports', () =>
  assertDefaultExport(cjs, 'dist/index.cjs'),
)

// ESM
const esm = await import(resolve(root, 'dist/index.js'))
check('ESM import exposes the full API', () => assertApi(esm, 'dist/index.js'))
check('ESM import runs a query', () => assertWorks(esm, 'dist/index.js'))
check('ESM default export mirrors named exports', () =>
  assertDefaultExport(esm, 'dist/index.js'),
)

// Dual-package interop: variables and DOT must cross the ESM/CJS boundary.
check('ESM and CJS share the LVar brand', () => {
  assert(cjs.isLVar(esm.lvar('cross')), 'CJS isLVar rejected an ESM lvar')
  assert(esm.isLVar(cjs.lvar('cross')), 'ESM isLVar rejected a CJS lvar')
})
check('ESM and CJS share the DOT symbol', () => {
  assert(cjs.DOT === esm.DOT, 'DOT symbols differ between builds')
})
check('A CJS goal accepts an ESM logic variable', () => {
  const x = esm.lvar('cross')
  const result = cjs.run(1, [x], cjs.and(cjs.eq(x, 7)))
  assert(JSON.stringify(result) === JSON.stringify([{ cross: 7 }]), 'cross-build query failed')
})

// Browser IIFE global, both the readable and minified builds
function checkIIFE(file) {
  const source = readFileSync(resolve(root, file), 'utf8')
  const sandbox = { console, Symbol, Map, Array, Object, JSON, Error, TypeError }
  sandbox.window = sandbox
  sandbox.globalThis = sandbox
  vm.createContext(sandbox)
  vm.runInContext(source, sandbox, { filename: file })
  const logic = sandbox.logic ?? sandbox.window.logic
  check(`IIFE build defines a global (${file})`, () => {
    assert(logic && typeof logic === 'object', `${file} did not define global \`logic\``)
    assertApi(logic, file)
    assertWorks(logic, file)
  })
}

checkIIFE('dist/logic.global.js')
checkIIFE('dist/logic.global.min.js')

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
