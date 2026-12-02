import assert from "node:assert";
import { safeJsonLd } from "../src/lib/seo/jsonLd.js";

// B1: JSON-LD must not allow breaking out of <script type="application/ld+json">.
const payload = { name: "</script><script>alert(1)</script>", desc: "a & b > c" };
const out = safeJsonLd(payload);
assert.ok(!out.includes("<"), "no raw < in output");
assert.ok(!out.includes(">"), "no raw > in output");
assert.deepStrictEqual(JSON.parse(out), payload, "escaped JSON parses back to the same data");
assert.strictEqual(safeJsonLd(undefined), "null");
console.log("json_ld_escaping: all assertions passed");
