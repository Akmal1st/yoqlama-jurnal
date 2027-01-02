import test from "node:test"; import assert from "node:assert/strict"; import {build, up} from "../tools/graf.mjs";
const app = (src, tst = "") => build([{file: "docs/a.js", src, off: 0}, ...(tst ? [{file: "tests/a.test.mjs", src: tst, off: 0, test: true}] : [])]), inn = (G, id) => [...G.N.get(id).in].sort();
test("graf: modul a'zosi, ichki funksiya va bir xil nomli ichki o'zgaruvchi", () => {
  const G = app(`const M = (() => { const a = () => 1; function b() { return a(); } function c(a) { return a(); } return {b, c: c}; })(); function x() { return M.b(); } x();`);
  assert.deepEqual(inn(G, "M.a"), ["M.b"]); assert.deepEqual(inn(G, "M.b"), ["x"]); assert.equal(G.N.get("M.a").live, true); assert.equal(G.N.get("M.c").live, false);
});
test("graf: tugma (data-sma) → amal, dinamik chaqiruv o'lik hisoblanmaydi", () => {
  const G = app("const M = (() => { const ACT = {go: () => z(), no() {}}; const z = () => 1; function on(b) { ACT[b.dataset.sma](); } const html = () => `<b data-sma=\"go\">`; return {on, html}; })(); M.on(); M.html();");
  assert.ok(inn(G, "M.ACT.go").includes("M.html")); assert.equal(G.N.get("M.z").live, true); assert.equal(G.N.get("M.ACT.no").live, true);
});
test("graf: faqat test ishlatadigan kod va test bog'lanishi", () => {
  const G = app("function old() { return dep(); } function dep() {} function non() {}", `import test from "node:test"; test("eski", async () => { await page.evaluate(() => old()); });`);
  assert.deepEqual(["old", "dep", "non"].map((x) => [G.N.get(x).live, G.N.get(x).tested]), [[false, true], [false, true], [false, false]]); assert.ok(up(G, ["dep"]).has("test: eski"));
});
