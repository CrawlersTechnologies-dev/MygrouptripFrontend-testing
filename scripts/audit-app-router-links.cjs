/**
 * Two invariants for the dual-router seam between the native /app tree and the
 * react-router SPA.
 *
 * 1. No component reachable from the native /app pages navigates with
 *    react-router's useNavigate/Link/NavLink. RouteExitBridge is disarmed, so such
 *    a call changes the URL without re-rendering the page.
 * 2. `AppRouterProvider` wraps `AppProviders` in app-shell.tsx.
 *
 * The second check exists because the first one is not sufficient on its own, and
 * that gap was a live bug. Every offending call site had already been converted to
 * the `useAppNavigate`/`AppLink` shim, so check 1 reported the tree clean while
 * `WorkspaceContext` was still broken. The shim only routes to Next when
 * `isAppRouter` is true, but `AppProviders` mounts a `BrowserRouter`, so a context
 * that sits inside `AppProviders` yet outside the marker sees
 * `isAppRouter === false` *and* an available react-router navigator — and silently
 * takes the react-router branch. Nothing about the call sites can detect that; only
 * the provider order can, so it is asserted here.
 *
 * Exits non-zero on a violation so the result is usable as a gate rather than only
 * as something to read.
 */
const fs = require('node:fs');
const path = require('node:path');

const ROOT = process.cwd();
const SRC = path.join(ROOT, 'src');

function resolveSpec(fromFile, spec) {
  let base;
  if (spec.startsWith('@/')) base = path.join(SRC, spec.slice(2));
  else if (spec.startsWith('.')) base = path.resolve(path.dirname(fromFile), spec);
  else return null;
  const tries = [base, base + '.jsx', base + '.tsx', base + '.js', base + '.ts',
                 path.join(base, 'index.jsx'), path.join(base, 'index.tsx')];
  for (const t of tries) {
    try { if (fs.statSync(t).isFile()) return t; } catch {}
  }
  return null;
}

const IMPORT_RE = /(?:import\s[^'"]*from\s*|import\s*|export\s[^'"]*from\s*)['"]([^'"]+)['"]/g;
const REACT_ROUTER_RE = /from\s*["']react-router-dom["']/;
const APP_NAV_RE =
  /(\bto\s*=\s*\{\s*[`'"]\/app|\bto\s*=\s*["']\/app|navigate\(\s*[`'"]\/app|\bnav\(\s*[`'"]\/app|router\.(?:push|replace)\(\s*[`'"]\/app|useNavigate)/;

// Seeds: every native page + its client wrapper in the /app group.
// Seed with EVERY source file in the group, not just page.tsx. Seeding only the
// pages misses layout.tsx -> app-shell.tsx -> AppLayout -> AppProviders, which is
// where the shared nav components live.
const groupDir = path.join(SRC, 'app', '(app)', 'app');
const seeds = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const full = path.join(d, e.name);
    if (e.isDirectory()) walk(full);
    else if (/\.(tsx|ts|jsx|js)$/.test(e.name)) seeds.push(full);
  }
})(groupDir);

const reachable = new Set();
const queue = [...seeds];
while (queue.length) {
  const file = queue.pop();
  if (reachable.has(file)) continue;
  reachable.add(file);
  let src;
  try { src = fs.readFileSync(file, 'utf8'); } catch { continue; }
  // dynamic(() => import('...')) too
  const specs = [...src.matchAll(IMPORT_RE)].map((m) => m[1]);
  for (const m of src.matchAll(/import\(\s*['"]([^'"]+)['"]\s*\)/g)) specs.push(m[1]);
  for (const spec of specs) {
    const r = resolveSpec(file, spec);
    if (r && !reachable.has(r)) queue.push(r);
  }
}

// A file is only an offender if it still pulls `useNavigate` / `Link` / `NavLink`
// out of react-router. Those that go through the dual-mode shim in
// components/AppRouter.tsx import `useAppNavigate` / `AppLink` instead, and
// keeping `useLocation` / `useParams` / `useSearchParams` is harmless: they read,
// they do not navigate.
const RR_NAV_IMPORT_RE =
  /import\s*\{[^}]*\b(useNavigate|Link|NavLink)\b[^}]*\}\s*from\s*["']react-router-dom["']/;

/**
 * TripOverview mounts under both routers on purpose: the SPA instances are real
 * react-router <Route> elements. It selects its param source and its navigation
 * source from an explicit `router` prop instead of the shim, so flagging it would
 * make the offender count permanently non-zero and teach everyone to ignore it.
 */
const KNOWN_DUAL_ROUTER_FILES = new Set(['src/screens/TripOverview.jsx']);

const offenders = [];
for (const file of reachable) {
  if (!/\.(jsx|tsx|js|ts)$/.test(file)) continue;
  const src = fs.readFileSync(file, 'utf8');
  if (!REACT_ROUTER_RE.test(src)) continue;
  if (!RR_NAV_IMPORT_RE.test(src)) continue;
  const lines = src.split('\n');
  lines.forEach((line, i) => {
    if (line.trim().startsWith('//') || line.trim().startsWith('*')) return;
    if (APP_NAV_RE.test(line)) {
      offenders.push({ file: path.relative(ROOT, file), line: i + 1, text: line.trim() });
    }
  });
}

const byFile = new Map();
for (const o of offenders) {
  if (!byFile.has(o.file)) byFile.set(o.file, []);
  byFile.get(o.file).push(o);
}

// Split expected dual-router usage from genuine regressions before reporting.
const unexpected = new Map();
for (const [file, list] of byFile) {
  if (!KNOWN_DUAL_ROUTER_FILES.has(file)) unexpected.set(file, list);
}

console.log(`reachable from native /app pages: ${reachable.size} files\n`);

const expectedCount = offenders.length - [...unexpected.values()].reduce((n, l) => n + l.length, 0);
console.log(`react-router navigations to /app inside that tree: ${offenders.length}`);
console.log(`  expected dual-router usage (allowlisted): ${expectedCount}`);
console.log(`  UNEXPECTED (regressions):                  ${unexpected.size ? [...unexpected.values()].reduce((n, l) => n + l.length, 0) : 0}\n`);

for (const [file, list] of [...unexpected].sort()) {
  console.log(`  ${file}  (${list.length})`);
  for (const o of list) console.log(`     ${o.line}: ${o.text.slice(0, 110)}`);
}
if (!unexpected.size) console.log('  none');

// ---------------------------------------------------------------------------
// Invariant 2: the marker must wrap AppProviders, not sit inside it.
// ---------------------------------------------------------------------------
const APP_SHELL = path.join(SRC, 'app', '(app)', 'app', 'app-shell.tsx');
let orderOk = true;
try {
  const shell = fs.readFileSync(APP_SHELL, 'utf8');
  const markerAt = shell.indexOf('<AppRouterProvider');
  const providersAt = shell.indexOf('<AppProviders');
  if (markerAt === -1 || providersAt === -1) {
    console.log('\n[FAIL] could not find both providers in app-shell.tsx');
    orderOk = false;
  } else if (markerAt > providersAt) {
    console.log(
      '\n[FAIL] AppRouterProvider is nested INSIDE AppProviders in app-shell.tsx.\n' +
      '       AppProviders mounts a BrowserRouter, so its contexts see a react-router\n' +
      '       navigator while isAppRouter is false, and useAppNavigate silently falls\n' +
      '       back to react-router. AppRouterProvider must be the outer element.'
    );
    orderOk = false;
  } else {
    console.log('\n[OK] AppRouterProvider wraps AppProviders');
  }
} catch (err) {
  console.log(`\n[FAIL] could not read app-shell.tsx: ${err.message}`);
  orderOk = false;
}

// ---- also compute reachability from the SPA entry (src/App.jsx) ----
const spaReachable = new Set();
const q2 = [path.join(SRC, 'App.jsx')];
while (q2.length) {
  const file = q2.pop();
  if (spaReachable.has(file)) continue;
  spaReachable.add(file);
  let src;
  try { src = fs.readFileSync(file, 'utf8'); } catch { continue; }
  const specs = [...src.matchAll(IMPORT_RE)].map((m) => m[1]);
  for (const m of src.matchAll(/import\(\s*['"]([^'"]+)['"]\s*\)/g)) specs.push(m[1]);
  for (const spec of specs) {
    const r = resolveSpec(file, spec);
    if (r && !spaReachable.has(r)) q2.push(r);
  }
}

const shared = [], exclusive = [];
for (const [file] of unexpected) {
  const abs = path.join(ROOT, file);
  (spaReachable.has(abs) ? shared : exclusive).push(file);
}
console.log('\n=================== SPLIT ===================');
console.log(`EXCLUSIVE to the native /app tree (safe to convert): ${exclusive.length}`);
for (const f of exclusive.sort()) console.log('  ' + f);
console.log(`\nSHARED with the SPA (need a dual-mode shim): ${shared.length}`);
for (const f of shared.sort()) console.log('  ' + f);

if (unexpected.size || !orderOk) {
  console.log('\nRESULT: FAIL');
  process.exitCode = 1;
} else {
  console.log('\nRESULT: PASS');
}
