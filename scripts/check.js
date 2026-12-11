// Sanity checks: node scripts/check.js
import assert from "node:assert/strict";
import { quotes, CATEGORIES, KINDS } from "../data/quotes.js";
import { parseOptions, selectQuotes, renderCard } from "../lib/render.js";

let failures = 0;
const test = (name, fn) => {
  try {
    fn();
    console.log("  ok  ", name);
  } catch (e) {
    failures++;
    console.log("  FAIL", name, "\n       ", e.message);
  }
};

test("between 100 and 400 quotes", () => {
  assert.ok(quotes.length >= 100 && quotes.length <= 400, `got ${quotes.length}`);
});

test("every quote has text, author, a known category and kind", () => {
  for (const q of quotes) {
    assert.ok(q.text && q.by, `quote ${q.id} missing text/author`);
    assert.ok(CATEGORIES.includes(q.category), `quote ${q.id} bad category ${q.category}`);
    assert.ok(KINDS.includes(q.kind), `quote ${q.id} bad kind ${q.kind}`);
  }
});

test("no duplicate quote texts", () => {
  const seen = new Map();
  for (const q of quotes) {
    const k = q.text.toLowerCase().replace(/[^a-z]/g, "");
    assert.ok(!seen.has(k), `duplicate: #${seen.get(k)} and #${q.id}`);
    seen.set(k, q.id);
  }
});

test("every category has at least 10 quotes", () => {
  for (const c of CATEGORIES) {
    const n = quotes.filter((q) => q.category === c).length;
    assert.ok(n >= 10, `${c} has ${n}`);
  }
});

test("options are clamped and defaulted", () => {
  const o = parseOptions({});
  assert.equal(o.interval, 10);
  assert.equal(o.count, 6);
  assert.equal(o.theme, "auto");
  const b = parseOptions({ interval: "-5", count: "999", width: "5", theme: "neon", category: "faith,bogus" });
  assert.equal(b.interval, 0);
  assert.equal(b.count, 24);
  assert.equal(b.width, 320);
  assert.equal(b.theme, "auto");
  assert.deepEqual(b.categories, ["faith"]);
});

test("category filter only returns that category", () => {
  const list = selectQuotes(parseOptions({ category: "faith", count: "24" }));
  assert.ok(list.length > 0 && list.every((q) => q.category === "faith" || q.kind === "faith"));
});

test("kind filter (film) works", () => {
  const list = selectQuotes(parseOptions({ category: "film", count: "10" }));
  assert.ok(list.length > 0 && list.every((q) => q.kind === "film"));
});

test("SVG renders for every quote and escapes markup", () => {
  for (const q of quotes) {
    const svg = renderCard([q], parseOptions({ interval: "0" }));
    assert.ok(svg.startsWith("<svg") && svg.endsWith("</svg>"));
    assert.ok(!/<text[^>]*>[^<]*[<>][^<]*<\/text>/.test(svg), `unescaped markup in #${q.id}`);
  }
});

test("rotation emits one animation per quote", () => {
  const opts = parseOptions({ count: "6" });
  const svg = renderCard(selectQuotes(opts), opts);
  assert.equal((svg.match(/@keyframes k\d+/g) || []).length, 6);
  assert.ok(svg.includes("animation:k0 3600s"), "6 quotes x 10 min = 3600 s cycle");
});

console.log(`\n${quotes.length} quotes, ${failures ? failures + " failed" : "all checks passed"}`);
for (const c of CATEGORIES) console.log(`  ${c.padEnd(11)} ${quotes.filter((q) => q.category === c).length}`);
process.exit(failures ? 1 : 0);
