// B10: run with `node tests/in_app_navigation_sanitize.test.js` (uses jsdom if available).
import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
let JSDOM;
try { ({ JSDOM } = await import("jsdom")); } catch { console.log("jsdom not installed; skipped"); process.exit(0); }
const dom = new JSDOM("");
global.DOMParser = dom.window.DOMParser;
const here = path.dirname(fileURLToPath(import.meta.url));
const src = fs.readFileSync(path.join(here, "../src/components/map/InAppNavigation.jsx"), "utf8");
const start = src.indexOf("const ALLOWED_TAGS");
const end = src.indexOf("return walk(doc.body);\n}") + "return walk(doc.body);\n}".length;
const sanitize = new Function(src.slice(start, end) + "\nreturn sanitize;")();
assert.strictEqual(sanitize("Turn <b>left</b> onto <b>MG Road</b>"), "Turn <b>left</b> onto <b>MG Road</b>");
assert.ok(!/onmouseover/.test(sanitize('<b onmouseover="alert(1)">x</b>')));
assert.ok(!/<img/i.test(sanitize('<img src=x onerror=alert(1)>hi')));
assert.ok(!/<script/i.test(sanitize("<script>alert(1)</script>ok")));
assert.strictEqual(sanitize("a < b"), "a &lt; b");
console.log("in_app_navigation_sanitize: ok");
