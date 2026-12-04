/**
 * Generate the static documentation site into `_site/`.
 *
 * The site is a self-contained set of static files, so it can be served by
 * GitHub Pages (or any static host) with no build step at request time.
 */
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHighlighter } from 'shiki'
import { displaySource, EXAMPLE_NAMES, SECTIONS } from '../docs/examples.js'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const out = resolve(root, '_site')

const PACKAGE = JSON.parse(
  (await import('node:fs')).readFileSync(resolve(root, 'package.json'), 'utf8'),
)
const VERSION = PACKAGE.version

/**
 * Highlighting happens at build time and the result is inlined as plain HTML
 * with `--shiki-dark` custom properties, so the page ships no highlighter and
 * switches theme with CSS alone.
 */
const highlighter = await createHighlighter({
  themes: ['github-light', 'github-dark'],
  langs: ['javascript', 'bash', 'html'],
})

function highlight(code, lang = 'javascript') {
  return highlighter.codeToHtml(code, {
    lang,
    themes: { light: 'github-light', dark: 'github-dark' },
  })
}

function escapeHtml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

const API_ROWS = [
  ['lvar(id?)', 'Create a logic variable.'],
  ['run(num, vars, goal) / run(vars, goal)', 'Run a goal and collect solutions.'],
  ['eq(x, y)', 'Unify two terms.'],
  ['and(...goals)', 'Conjunction: every goal must succeed.'],
  ['or(...goals) / or(count, ...goals)', 'Disjunction; an optional count caps it.'],
  ['succeed() / fail()', 'Goals that always succeed or fail.'],
  ['facts(...rows)', 'Build a relation from ground rows.'],
  ['conso(first, rest, out)', 'out is [first, ...rest].'],
  ['firsto(first, out) / resto(rest, out)', 'Head and tail of a list.'],
  ['emptyo(x)', 'x is the empty list.'],
  ['membero(x, arr)', 'x is an element of arr.'],
  ['appendo(a, b, out)', 'out is a followed by b.'],
  ['anyo(goal)', 'Repeat goal forever.'],
  ['add(a, b, c) / sub(a, b, c)', 'a + b = c, a - b = c.'],
  ['mul(a, b, c) / div(a, b, c)', 'a * b = c, a / b = c.'],
  ['lt, le, gt, ge', 'Numeric comparisons.'],
  ['numbero(x), stringo(x), arrayo(x)', 'Type constraints on the resolved value.'],
]

function renderExample(sectionId, example) {
  return `
          <article class="example" id="${escapeHtml(example.id)}">
            <h3>${escapeHtml(example.title)}</h3>
            <div class="code">
              ${highlight(displaySource(example.body))}
              <div class="code-actions">
                <button type="button" class="run" data-example="${escapeHtml(example.id)}">Run</button>
              </div>
            </div>
            <pre class="result" data-result-for="${escapeHtml(example.id)}" hidden></pre>
          </article>`
}

function renderSections() {
  return SECTIONS.map(
    (section) => `
      <section id="${escapeHtml(section.id)}">
        <h2>${escapeHtml(section.title)}</h2>
${section.examples.map((example) => renderExample(section.id, example)).join('\n')}
      </section>`,
  ).join('\n')
}

function renderNav() {
  const items = SECTIONS.map(
    (section) =>
      `        <li><a href="#${escapeHtml(section.id)}">${escapeHtml(section.title)}</a></li>`,
  ).join('\n')
  return `
        <li><a href="#overview">Overview</a></li>
        <li><a href="#core-model">Core model</a></li>
${items}
        <li><a href="#playground">Playground</a></li>
        <li><a href="#api">API</a></li>
        <li><a href="#install">Install</a></li>`
}

/**
 * The playground runs user code in a terminateable Web Worker. An unbounded
 * goal such as `anyo(eq(x, 1))` would otherwise freeze the page, so the worker
 * can be killed after a timeout and restarted for the next run.
 */
function renderPlayground() {
  const starter = [
    "const x = lvar('x')",
    "const y = lvar('y')",
    '',
    'return run([x, y], appendo(x, y, [1, 2, 3]))',
  ].join('\n')

  return `
        <section id="playground">
          <h2>Playground</h2>
          <p>
            Write a script and run it. The last expression should be a
            <code>return</code> statement; whatever it returns is printed.
            All library exports are already in scope.
          </p>
          <div class="playground">
            <div class="playground-input">
              <label class="visually-hidden" for="playground-code">Playground script</label>
              <div class="editor">
                <pre class="editor-highlight" id="playground-highlight" aria-hidden="true"></pre>
                <textarea id="playground-code" spellcheck="false" autocomplete="off" autocapitalize="off">${escapeHtml(starter)}</textarea>
              </div>
              <div class="playground-actions">
                <button type="button" id="playground-run" class="primary">Run</button>
                <button type="button" id="playground-reset">Reset</button>
                <span class="playground-status" id="playground-status" role="status"></span>
              </div>
            </div>
            <pre class="result playground-output" id="playground-output" aria-live="polite">Press Run to execute.</pre>
          </div>
          <p class="muted">
            Runs locally in a Web Worker with a 2&nbsp;second limit, so an
            infinite goal cannot lock up the page. Nothing is uploaded.
          </p>
        </section>`
}

const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>logic.js — miniKanren in JavaScript</title>
    <meta
      name="description"
      content="A TypeScript implementation of a modified version of miniKanren, a logic programming language embedded in JavaScript."
    />
    <link rel="stylesheet" href="styles.css" />
  </head>
  <body>
    <a class="skip" href="#content">Skip to content</a>

    <header class="topbar">
      <div class="topbar-inner">
        <a class="brand" href="#top">logic.js</a>
        <span class="version">v${escapeHtml(VERSION)}</span>
        <nav class="topnav">
          <a href="https://github.com/shd101wyy/logic.js">GitHub</a>
          <a href="https://www.npmjs.com/package/logic_js">npm</a>
        </nav>
      </div>
    </header>

    <div class="layout" id="top">
      <aside class="sidebar">
        <nav aria-label="Contents">
          <ul>
${renderNav()}
          </ul>
        </nav>
      </aside>

      <main id="content">
        <h1>miniKanren in JavaScript</h1>
        <p class="lede">
          <code>logic.js</code> is a TypeScript implementation of a modified
          version of <a href="http://minikanren.org/">miniKanren</a>, a logic
          programming language embedded in JavaScript. You describe
          <em>relations</em> — what must be true — and <code>run</code> searches
          for the values that make them true.
        </p>
        <p class="hint">
          Every example below runs against the real library build. Press
          <strong>Run</strong> to execute it in your browser.
        </p>

        <section id="overview">
          <h2>Overview</h2>
          <p>
            A logic program takes an expression containing unknowns and finds
            values for those unknowns that make the expression true. For
            example, either <code>x</code> is the first element of
            <code>["banana", "orange", "apple"]</code>, or <code>x</code> is
            <code>1</code>. Both <code>"banana"</code> and <code>1</code> are
            solutions.
          </p>
          <p>
            The unknowns are <dfn>logic variables</dfn> (<code>lvar</code>s).
            The library is deliberately small: <code>eq</code>,
            <code>and</code>, <code>or</code> and <code>run</code> form the
            core, with relations for lists, arithmetic and type checks layered
            on top.
          </p>
        </section>

        <section id="core-model">
          <h2>Core model</h2>
          <p>
            While a program runs, the library records which logic variables
            have been given which values in a <dfn>substitution map</dfn>. Two
            operations drive everything:
          </p>
          <dl class="concepts">
            <dt>walk</dt>
            <dd>
              Look a term up in the substitution map, following chains of
              variable-to-variable bindings until a value or an unbound
              variable is reached.
            </dd>
            <dt>unify</dt>
            <dd>
              Extend the substitution map so that two terms become equal.
              Unification fails — and the goal produces no solution — when the
              terms cannot be made equal.
            </dd>
          </dl>
          <p>
            A <dfn>goal</dfn> is a generator that consumes a substitution map
            and yields extended maps. <code>and</code> threads each solution
            into the next goal; <code>or</code> tries each clause from the same
            starting map.
          </p>
          <table class="mapping">
            <caption>Core miniKanren and its JavaScript equivalent</caption>
            <thead>
              <tr><th>Scheme</th><th>logic.js</th></tr>
            </thead>
            <tbody>
              <tr><td><code>==</code></td><td><code>eq</code></td></tr>
              <tr><td><code>conde</code></td><td><code>or</code></td></tr>
              <tr><td><code>fresh</code></td><td>a function returning a goal</td></tr>
              <tr><td><code>run</code></td><td><code>run</code></td></tr>
            </tbody>
          </table>
        </section>

${renderSections()}

${renderPlayground()}

        <section id="api">
          <h2>API</h2>
          <p>
            See the <a href="https://github.com/shd101wyy/logic.js#api">README</a>
            for the full reference and type signatures.
          </p>
          <table class="api">
            <thead>
              <tr><th>Export</th><th>Description</th></tr>
            </thead>
            <tbody>
${API_ROWS.map(
  ([name, description]) =>
    `              <tr><td><code>${escapeHtml(name)}</code></td><td>${escapeHtml(description)}</td></tr>`,
).join('\n')}
            </tbody>
          </table>
        </section>

        <section id="install">
          <h2>Install</h2>
          <div class="snippet">${highlight('npm install logic_js', 'bash')}</div>
          <p>Node.js, both module systems:</p>
          <div class="snippet">${highlight(
            "import { lvar, run, eq } from 'logic_js'\n// or\nconst { lvar, run, eq } = require('logic_js')",
          )}</div>
          <p>In the browser, load the global build:</p>
          <div class="snippet">${highlight(
            '<script src="https://cdn.jsdelivr.net/npm/logic_js/dist/logic.global.min.js"></script>\n<script>\n  const { lvar, run, eq } = logic\n</script>',
            'html',
          )}</div>
          <p class="muted">
            Each snippet on this page is verified against this build by
            <code>npm run check:docs</code>.
          </p>
        </section>

        <footer>
          <p>
            Built from the <code>logic.js</code> source. Released under the MIT
            license.
          </p>
        </footer>
      </main>
    </div>

    <script src="logic.global.min.js"></script>
    <script src="app.js"></script>
  </body>
</html>
`

const css = `:root {
  color-scheme: light dark;
  --bg: #ffffff;
  --fg: #1b1f24;
  --muted: #5b646e;
  --border: #e3e7eb;
  --panel: #f6f8fa;
  --accent: #2563eb;
  --ok-bg: #ecfdf3;
  --ok-fg: #0d6b34;
  --err-bg: #fef2f2;
  --err-fg: #b42318;
  --mono: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace;
}
@media (prefers-color-scheme: dark) {
  :root {
    --bg: #0d1117;
    --fg: #e6edf3;
    --muted: #9aa4af;
    --border: #262d36;
    --panel: #161b22;
    --accent: #6ea8fe;
    --ok-bg: #0f2a1b;
    --ok-fg: #7ee2a8;
    --err-bg: #2d1416;
    --err-fg: #ff9b9b;
  }
}
* { box-sizing: border-box; }
html { scroll-behavior: smooth; }
body {
  margin: 0;
  background: var(--bg);
  color: var(--fg);
  font: 16px/1.65 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
}
a { color: var(--accent); }
.skip {
  position: absolute;
  left: -999px;
  top: 0;
  background: var(--bg);
  padding: .5rem 1rem;
  z-index: 10;
}
.skip:focus { left: .5rem; top: .5rem; }

.topbar {
  position: sticky;
  top: 0;
  z-index: 5;
  background: color-mix(in srgb, var(--bg) 88%, transparent);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid var(--border);
}
.topbar-inner {
  max-width: 1180px;
  margin: 0 auto;
  padding: .65rem 1.25rem;
  display: flex;
  align-items: center;
  gap: .75rem;
}
.brand {
  font-family: var(--mono);
  font-weight: 700;
  font-size: 1.05rem;
  text-decoration: none;
  color: var(--fg);
}
.version {
  font-family: var(--mono);
  font-size: .78rem;
  color: var(--muted);
  border: 1px solid var(--border);
  border-radius: 999px;
  padding: .05rem .5rem;
}
.topnav { margin-left: auto; display: flex; gap: 1rem; font-size: .9rem; }

.layout {
  max-width: 1180px;
  margin: 0 auto;
  padding: 0 1.25rem;
  display: grid;
  grid-template-columns: 220px minmax(0, 1fr);
  gap: 2.5rem;
  align-items: start;
}
.sidebar {
  position: sticky;
  top: 3.6rem;
  max-height: calc(100vh - 4.5rem);
  overflow-y: auto;
  padding: 2rem 0;
  font-size: .92rem;
}
.sidebar ul { list-style: none; margin: 0; padding: 0; }
.sidebar li { margin: .1rem 0; }
.sidebar a {
  display: block;
  padding: .3rem .6rem;
  border-radius: 6px;
  color: var(--muted);
  text-decoration: none;
}
.sidebar a:hover { background: var(--panel); color: var(--fg); }

main { padding: 2rem 0 4rem; min-width: 0; }
h1 { font-size: 2.1rem; line-height: 1.2; letter-spacing: -.02em; margin: 0 0 1rem; }
h2 {
  font-size: 1.35rem;
  margin: 2.75rem 0 .85rem;
  padding-top: .5rem;
  border-top: 1px solid var(--border);
  letter-spacing: -.01em;
}
section:first-of-type h2 { border-top: 0; padding-top: 0; }
h3 { font-size: 1rem; margin: 1.75rem 0 .5rem; }
.lede { font-size: 1.08rem; color: var(--muted); }
.hint {
  border-left: 3px solid var(--accent);
  background: var(--panel);
  padding: .7rem .95rem;
  border-radius: 0 6px 6px 0;
  font-size: .93rem;
}
code {
  font-family: var(--mono);
  font-size: .9em;
  background: var(--panel);
  border-radius: 4px;
  padding: .1em .32em;
}
pre {
  font-family: var(--mono);
  font-size: .85rem;
  line-height: 1.55;
  background: var(--panel);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: .9rem 1rem;
  overflow-x: auto;
  margin: .5rem 0;
}
pre code { background: none; padding: 0; font-size: inherit; }
.code { position: relative; }
.code-actions {
  position: absolute;
  top: .5rem;
  right: .5rem;
}
.run {
  font: inherit;
  font-size: .78rem;
  font-weight: 600;
  padding: .25rem .7rem;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: var(--bg);
  color: var(--fg);
  cursor: pointer;
}
.run:hover { border-color: var(--accent); color: var(--accent); }
.run:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.result { white-space: pre-wrap; }
.result.ok { background: var(--ok-bg); border-color: transparent; color: var(--ok-fg); }
.result.err { background: var(--err-bg); border-color: transparent; color: var(--err-fg); }
.example { margin: 1.25rem 0 1.75rem; }
.concepts { margin: 0; }
.concepts dt { font-family: var(--mono); font-weight: 700; margin-top: .75rem; }
.concepts dd { margin: .15rem 0 0 1.25rem; color: var(--muted); }
table { border-collapse: collapse; width: 100%; font-size: .92rem; margin: .75rem 0; }
caption { text-align: left; color: var(--muted); font-size: .85rem; padding-bottom: .4rem; }
th, td { text-align: left; padding: .5rem .65rem; border-bottom: 1px solid var(--border); vertical-align: top; }
th { font-size: .82rem; text-transform: uppercase; letter-spacing: .04em; color: var(--muted); }
.snippet { background: var(--panel); }
.muted { color: var(--muted); font-size: .92rem; }

/* Shiki emits inline light colors plus --shiki-dark custom properties. */
.shiki span { color: var(--shiki-light); }
@media (prefers-color-scheme: dark) {
  .shiki,
  .shiki span {
    color: var(--shiki-dark) !important;
    background-color: var(--shiki-dark-bg) !important;
  }
}
.shiki {
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: .9rem 1rem;
  overflow-x: auto;
  font-size: .85rem;
  line-height: 1.55;
  margin: .5rem 0;
}
.snippet .shiki { margin: 0; }

/* Editor token colors, sampled from Shiki's github-light / github-dark so
   the overlay matches the static code blocks exactly. */
.editor-highlight .tok-comment { color: #6a737d; font-style: italic; }
.editor-highlight .tok-keyword { color: #d73a49; }
.editor-highlight .tok-string { color: #032f62; }
.editor-highlight .tok-number { color: #005cc5; }
.editor-highlight .tok-call { color: #6f42c1; }
@media (prefers-color-scheme: dark) {
  .editor-highlight .tok-comment { color: #6a737d; }
  .editor-highlight .tok-keyword { color: #f97583; }
  .editor-highlight .tok-string { color: #9ecbff; }
  .editor-highlight .tok-number { color: #79b8ff; }
  .editor-highlight .tok-call { color: #b392f0; }
}

/* Playground */
.playground {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
  gap: 1rem;
  align-items: start;
}
.playground-input { display: flex; flex-direction: column; gap: .5rem; }
/* Editor: a highlighted <pre> sits behind a transparent textarea. Both use
   identical box metrics, font and padding so the caret lines up with the
   painted tokens. */
.editor {
  position: relative;
  display: block;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--panel);
  overflow: hidden;
}
.editor:focus-within { border-color: var(--accent); }
.editor-highlight,
#playground-code {
  margin: 0;
  padding: .9rem 1rem;
  border: 0;
  font-family: var(--mono);
  font-size: .85rem;
  line-height: 1.55;
  letter-spacing: normal;
  tab-size: 2;
  white-space: pre;
  overflow-wrap: normal;
  word-break: normal;
  box-sizing: border-box;
}
.editor-highlight {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: auto;
  color: var(--fg);
  background: transparent;
  border-radius: 0;
}
#playground-code {
  position: relative;
  display: block;
  width: 100%;
  min-height: 15rem;
  resize: vertical;
  background: transparent;
  color: transparent;
  caret-color: var(--fg);
  overflow: auto;
}
/* Keep the selection readable while the text itself is invisible. */
#playground-code::selection { background: color-mix(in srgb, var(--accent) 35%, transparent); }
#playground-code:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 1px;
}
.playground-actions { display: flex; align-items: center; gap: .5rem; flex-wrap: wrap; }
.playground-actions button {
  font: inherit;
  font-size: .82rem;
  font-weight: 600;
  padding: .35rem .85rem;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: var(--bg);
  color: var(--fg);
  cursor: pointer;
}
.playground-actions button.primary {
  background: var(--accent);
  border-color: var(--accent);
  color: #fff;
}
.playground-actions button:disabled { opacity: .55; cursor: progress; }
.playground-actions button:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}
.playground-status { font-size: .82rem; color: var(--muted); }
.playground-output {
  margin: 0;
  min-height: 15rem;
  max-height: 26rem;
  overflow: auto;
}
.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
}
@media (max-width: 860px) {
  .playground { grid-template-columns: 1fr; }
}
footer {
  margin-top: 3rem;
  padding-top: 1rem;
  border-top: 1px solid var(--border);
  color: var(--muted);
  font-size: .88rem;
}
@media (max-width: 860px) {
  .layout { grid-template-columns: 1fr; gap: 0; }
  .sidebar {
    position: static;
    max-height: none;
    border-bottom: 1px solid var(--border);
    padding: 1rem 0;
  }
  .sidebar ul { display: flex; flex-wrap: wrap; gap: .25rem; }
}
`

const app = `(function () {
  'use strict'

  var NAMES = ${JSON.stringify(EXAMPLE_NAMES)}
  var DESTRUCTURE = 'const { ' + NAMES.join(', ') + ' } = logic\\n'

  var EXAMPLES = ${JSON.stringify(
    Object.fromEntries(
      SECTIONS.flatMap((section) =>
        section.examples.map((example) => [example.id, example.body]),
      ),
    ),
  )}

  function compile(body) {
    // eslint-disable-next-line no-new-func
    return new Function('logic', DESTRUCTURE + body)
  }

  function format(value) {
    return JSON.stringify(value, null, 2)
  }

  document.querySelectorAll('button.run').forEach(function (button) {
    button.addEventListener('click', function () {
      var id = button.getAttribute('data-example')
      var output = document.querySelector('[data-result-for="' + id + '"]')
      var body = EXAMPLES[id]
      output.hidden = false
      try {
        var fn = compile(body)
        output.textContent = format(fn(window.logic))
        output.className = 'result ok'
      } catch (error) {
        output.textContent = 'Error: ' + (error && error.message ? error.message : error)
        output.className = 'result err'
      }
    })
  })

  // ---- Playground -------------------------------------------------------
  // User code runs in a dedicated worker so an unbounded goal can be killed
  // without freezing the page.
  var LIMIT_MS = 2000
  var codeEl = document.getElementById('playground-code')
  var highlightEl = document.getElementById('playground-highlight')
  var runEl = document.getElementById('playground-run')
  var resetEl = document.getElementById('playground-reset')
  var statusEl = document.getElementById('playground-status')
  var outputEl = document.getElementById('playground-output')
  var starterSource = codeEl.value
  var worker = null
  var timer = null

  /**
   * Small JavaScript highlighter for the editor overlay.
   *
   * This is intentionally not a full parser: it tokenizes comments, strings,
   * numbers, keywords and identifiers well enough to mirror the static
   * blocks, in a few hundred bytes. Prism or Shiki would add a runtime
   * dependency to an otherwise dependency-free page.
   */
  var KEYWORDS = [
    'const', 'let', 'var', 'function', 'return', 'if', 'else', 'for', 'while',
    'do', 'break', 'continue', 'new', 'class', 'extends', 'super', 'this',
    'typeof', 'instanceof', 'in', 'of', 'try', 'catch', 'finally', 'throw',
    'switch', 'case', 'default', 'delete', 'void', 'yield', 'await', 'async',
    'true', 'false', 'null', 'undefined',
  ]

  // Small JavaScript highlighter for the editor overlay. It tokenizes
  // comments, strings, numbers, keywords and call sites rather than parsing,
  // which is enough to mirror the static blocks. Prism or Shiki would add a
  // runtime dependency to an otherwise dependency-free page.
  var KEYWORDS = [
    'const', 'let', 'var', 'function', 'return', 'if', 'else', 'for', 'while',
    'do', 'break', 'continue', 'new', 'class', 'extends', 'super', 'this',
    'typeof', 'instanceof', 'in', 'of', 'try', 'catch', 'finally', 'throw',
    'switch', 'case', 'default', 'delete', 'void', 'yield', 'await', 'async',
    'true', 'false', 'null', 'undefined',
  ]

  var TOKEN = new RegExp(
    [
      // line comment
      '(\\\\/\\\\/[^\\\\n]*)',
      // block comment
      '(\\\\/\\\\*[\\\\s\\\\S]*?\\\\*\\\\/)',
      // string literal
      '(\\u0027(?:[^\\u0027\\\\\\n]|\\\\.)*\\u0027|\\u0022(?:[^\\u0022\\\\\\n]|\\\\.)*\\u0022)',
      // number
      '(\\\\b\\\\d+(?:\\\\.\\\\d+)?\\\\b)',
      // keyword
      '(\\\\b(?:' + KEYWORDS.join('|') + ')\\\\b)',
      // identifier immediately followed by (
      '(\\\\b[A-Za-z_$][\\\\w$]*(?=\\\\s*\\\\())',
    ].join('|'),
    'g',
  )

  function escapeHtml(text) {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
  }

  function classify(match, comment, block, string, number, keyword, call) {
    if (comment || block) return 'tok-comment'
    if (string) return 'tok-string'
    if (number) return 'tok-number'
    if (keyword) return 'tok-keyword'
    if (call) return 'tok-call'
    return ''
  }

  function highlight(source) {
    var out = ''
    var last = 0
    var match
    TOKEN.lastIndex = 0
    while ((match = TOKEN.exec(source))) {
      out += escapeHtml(source.slice(last, match.index))
      var cls = classify.apply(null, match)
      var text = escapeHtml(match[0])
      out += cls ? '<span class="' + cls + '">' + text + '</span>' : text
      last = match.index + match[0].length
      // Guard against a zero-length match looping forever.
      if (match[0].length === 0) TOKEN.lastIndex++
    }
    out += escapeHtml(source.slice(last))
    // A trailing newline keeps the highlighted block as tall as the textarea.
    return out + '\\n'
  }

  function syncHighlight() {
    highlightEl.innerHTML = highlight(codeEl.value)
    highlightEl.scrollTop = codeEl.scrollTop
    highlightEl.scrollLeft = codeEl.scrollLeft
  }

  codeEl.addEventListener('input', syncHighlight)
  codeEl.addEventListener('scroll', function () {
    highlightEl.scrollTop = codeEl.scrollTop
    highlightEl.scrollLeft = codeEl.scrollLeft
  })
  syncHighlight()

  function disposeWorker() {
    if (worker) {
      worker.terminate()
      worker = null
    }
    if (timer) {
      clearTimeout(timer)
      timer = null
    }
  }

  function setStatus(text) {
    statusEl.textContent = text || ''
  }

  function finish(className, text) {
    disposeWorker()
    outputEl.textContent = text
    outputEl.className = 'result playground-output ' + className
    runEl.disabled = false
    setStatus('')
  }

  runEl.addEventListener('click', function () {
    var source = codeEl.value
    disposeWorker()
    runEl.disabled = true
    setStatus('running…')
    outputEl.className = 'result playground-output'
    outputEl.textContent = 'Running…'

    worker = new Worker('playground-worker.js')
    worker.onmessage = function (event) {
      var data = event.data
      if (data.ok) {
        finish('ok', data.text)
      } else {
        finish('err', data.text)
      }
    }
    worker.onerror = function (event) {
      finish('err', 'Error: ' + (event.message || 'worker failed'))
    }
    worker.postMessage({ source: source })
    timer = setTimeout(function () {
      finish('err', 'Stopped: exceeded ' + LIMIT_MS + ' ms.\\nAn unbounded goal such as anyo(eq(x, 1)) never finishes.')
    }, LIMIT_MS)
  })

  resetEl.addEventListener('click', function () {
    disposeWorker()
    codeEl.value = starterSource
    syncHighlight()
    outputEl.textContent = 'Press Run to execute.'
    outputEl.className = 'result playground-output'
    runEl.disabled = false
    setStatus('')
  })

  // Ctrl/Cmd+Enter runs the playground from the textarea.
  codeEl.addEventListener('keydown', function (event) {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault()
      runEl.click()
    }
  })
})()
`

/**
 * Worker body: compile and execute the user's script with the library in
 * scope. Kept as a separate file so GitHub Pages serves it as its own asset.
 */
const worker = `'use strict'

var NAMES = ${JSON.stringify(EXAMPLE_NAMES)}
var DESTRUCTURE = 'const { ' + NAMES.join(', ') + ' } = logic\\n'
var logic = null

function format(value) {
  if (value === undefined) return 'undefined'
  try {
    return JSON.stringify(value, null, 2)
  } catch (error) {
    return String(value)
  }
}

self.onmessage = function (event) {
  var source = event.data.source

  // The worker loads the IIFE build, which assigns a global; inside a worker
  // that global object is 'self', so read it from there.
  if (!logic) {
    logic = self.logic
  }

  try {
    // eslint-disable-next-line no-new-func
    var fn = new Function('logic', DESTRUCTURE + source)
    self.postMessage({ ok: true, text: format(fn(logic)) })
  } catch (error) {
    self.postMessage({
      ok: false,
      text: 'Error: ' + (error && error.message ? error.message : String(error)),
    })
  }
}

importScripts('logic.global.min.js')
`

rmSync(out, { recursive: true, force: true })
mkdirSync(out, { recursive: true })
writeFileSync(resolve(out, 'index.html'), html)
writeFileSync(resolve(out, 'styles.css'), css)
writeFileSync(resolve(out, 'app.js'), app)
writeFileSync(resolve(out, 'playground-worker.js'), worker)
cpSync(
  resolve(root, 'dist/logic.global.min.js'),
  resolve(out, 'logic.global.min.js'),
)
writeFileSync(resolve(out, '.nojekyll'), '')

console.log(`site generated in ${out}`)
console.log(`  examples: ${SECTIONS.reduce((n, s) => n + s.examples.length, 0)}`)
