#!/usr/bin/env node
/* Kod xaritasi: qaysi funksiya qayerdan chaqiriladi, o'zgarish nimaga tegadi, qaysi test uni tekshiradi, nima endi kerak emas.
   docs/index.html ichidagi skriptni ham, modullar ((() => {…})()) ichidagi funksiyalarni ham, tugma (data-sma="go1") → amal bog'lanishini ham ko'radi.
   node tools/graf.mjs            — umumiy son
   node tools/graf.mjs topish X   — nomi X ga o'xshash funksiyalar
   node tools/graf.mjs kim X      — X ni kim chaqiradi va X kimni chaqiradi
   node tools/graf.mjs tasir X    — X o'zgarsa tegadigan hamma joy va testlar
   node tools/graf.mjs testlar X  — X ga yetadigan testlar
   node tools/graf.mjs qidir RE   — matni RE ga mos funksiyalar (masalan: 'final:q')
   node tools/graf.mjs diff [baza]— git'dagi o'zgargan funksiyalar, ta'siri va ishga tushiriladigan testlar
   node tools/graf.mjs olik       — dasturdan yetib bo'lmaydigan kod (hech kim / faqat testlar)
   node tools/graf.mjs html F     — telefonda ham ochiladigan xarita sahifasi (F fayliga)
   node tools/graf.mjs json F     — xaritani F fayliga yozish
   Cheklov: statik tahlil. o[k] kabi dinamik chaqiruvda ob'ektning hamma a'zolari «chaqirilgan» hisoblanadi, shuning uchun «o'lik» ro'yxati to'liq emas, lekin undagilar ham qo'lda tekshirilsin. */
import {readFileSync, readdirSync, writeFileSync} from "node:fs";
import {execFileSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import {parse} from "acorn";

const ROOT = fileURLToPath(new URL("..", import.meta.url)), FN = /^(Arrow)?Function(Expression|Declaration)$/;
const isFn = (n) => !!n && FN.test(n.type);

export function build(files) {   // files: [{file, src, off (qator siljishi), test}]
  const N = new Map(), E = new Map(), globals = new Map(), mem = new Map(), calls = [], P = [], handlers = new Map(), strs = [];
  const add = (id, o) => { if (N.has(id)) { let k = 2; while (N.has(`${id}#${k}`)) k++; id = `${id}#${k}`; } const n = {id, out: new Set(), in: new Set(), ...o}; N.set(id, n); return n; };
  const edge = (a, b, how) => { if (!a || !b || a === b) return; a.out.add(b.id); b.in.add(a.id); const k = a.id + "\0" + b.id; if (!E.has(k)) E.set(k, {how, n: 0}); E.get(k).n++; };
  const pos = (f, n) => ({file: f.file, line: n.loc.start.line + f.off, end: n.loc.end.line + f.off, a: n.start, b: n.end});
  const names = (p, out = []) => { if (!p) return out; if (p.type === "Identifier") out.push(p.name); else if (p.type === "ObjectPattern") p.properties.forEach((x) => names(x.value || x.argument, out)); else if (p.type === "ArrayPattern") p.elements.forEach((x) => names(x, out)); else if (p.type === "AssignmentPattern") names(p.left, out); else if (p.type === "RestElement") names(p.argument, out); return out; };
  const scope = (up) => ({up, v: new Map()});
  const find = (s, n) => { for (; s; s = s.up) if (s.v.has(n)) return s.v.get(n); return undefined; };
  const iife = (n) => n && n.type === "CallExpression" && isFn(n.callee) && n.callee.body.type === "BlockStatement" ? n.callee : null;
  const kids = (n) => { const o = []; for (const k in n) { if (k === "loc" || k === "type") continue; const v = n[k]; if (Array.isArray(v)) v.forEach((x) => x && x.type && o.push(x)); else if (v && typeof v.type === "string") o.push(v); } return o; };

  // e'lonlar: gn — graf tuguni (yuqori daraja yoki modul ichi), aks holda null (ichki o'zgaruvchi)
  function declare(f, body, sc, pre, kind) {
    const obj = (node, id, init) => { if (init && init.type === "ObjectExpression") { const M = mem.get(node.id) || new Map(); for (const p of init.properties) if (p.key && !p.computed && isFn(p.value)) { const nm = p.key.name ?? String(p.key.value); const k = add(`${id}.${nm}`, {...pos(f, p), kind: "amal", par: node.id}); M.set(nm, k); p.value._g = k; } if (M.size) mem.set(node.id, M); } };
    for (let st of body) {
      if (/^Export(Named|Default)/.test(st.type) && st.declaration) st = st.declaration;
      if (st.type === "ImportDeclaration") st.specifiers.forEach((x) => sc.v.set(x.local.name, null));
      else if (st.type === "FunctionDeclaration" || st.type === "ClassDeclaration") { if (!st.id) continue; const g = add(pre + st.id.name, {...pos(f, st), kind: st.type[0] === "C" ? "klass" : "funksiya"}); sc.v.set(st.id.name, g); st._g = g; }
      else if (st.type === "VariableDeclaration") for (const d of st.declarations) {
        const ns = names(d.id);
        if (d.id.type === "Identifier") {
          const m = iife(d.init), g = add(pre + d.id.name, {...pos(f, d), line: (st.declarations.length > 1 ? d : st).loc.start.line + f.off, kind: m && !pre ? "modul" : isFn(d.init) ? "funksiya" : "qiymat"});
          sc.v.set(d.id.name, g); d._g = g; if (m && !pre) { m._mod = g; } else obj(g, g.id, d.init);
        } else { const g = add(pre + "{" + ns.join(",") + "}", {...pos(f, d), kind: "qiymat"}); d._g = g; ns.forEach((x) => sc.v.set(x, g)); }
      }
    }
  }
  const APP = scope(null);
  for (const f of files) {
    f.ast = parse(f.src, {ecmaVersion: "latest", sourceType: f.test ? "module" : "script", locations: true, allowHashBang: true, allowReturnOutsideFunction: true});
    f.sc = f.test ? scope(null) : APP; f.root = add(f.file, {file: f.file, line: 1, end: f.src.split("\n").length + f.off, a: 0, b: f.src.length, kind: "fayl", test: f.test});
    declare(f, f.ast.body, f.sc, f.test ? f.file.replace(/^tests\//, "") + ":" : "", "");
  }
  function hoist(fn, sc) { (function w(n) { if (n !== fn && (isFn(n) || n.type === "ClassBody")) return; if (n.type === "VariableDeclaration" && n.kind === "var") n.declarations.forEach((d) => names(d.id).forEach((x) => sc.v.has(x) || sc.v.set(x, null))); kids(n).forEach(w); })(fn.body); }
  const blockDecl = (body, sc) => body.forEach((st) => { if ((st.type === "FunctionDeclaration" || st.type === "ClassDeclaration") && st.id) sc.v.set(st.id.name, null); else if (st.type === "VariableDeclaration") st.declarations.forEach((d) => names(d.id).forEach((x) => sc.v.set(x, null))); });
  const nameOf = (n, src) => n && (n.type === "Literal" ? String(n.value) : src.slice(n.start, n.end).replace(/^`|`$/g, ""));

  function walk(f, n, sc, cur, par) {
    if (n._g) cur = n._g;
    if (isFn(n)) {
      const s = scope(sc); if (n.id && n.type === "FunctionExpression") s.v.set(n.id.name, null); n.params.forEach((p) => names(p).forEach((x) => s.v.set(x, null))); if (n.type !== "ArrowFunctionExpression") s.v.set("arguments", null);
      hoist(n, s);
      if (n._mod) {
        const g = n._mod; declare(f, n.body.body, s, g.id + ".", ""); cur = g; const X = mem.get(g.id) || new Map(); mem.set(g.id, X);
        for (const st of n.body.body) if (st.type === "ReturnStatement" && st.argument && st.argument.type === "ObjectExpression") for (const p of st.argument.properties) {
          if (!p.key || p.computed) continue; const nm = p.key.name ?? String(p.key.value);
          if (p.value.type === "Identifier" && s.v.get(p.value.name)) { X.set(nm, s.v.get(p.value.name)); p._exp = true; }
          else { const k = add(`${g.id}.${nm}`, {...pos(f, p), kind: isFn(p.value) ? "funksiya" : "qiymat"}); X.set(nm, k); p._g = k; }
        }
      } else if (n.body.type === "BlockStatement") blockDecl(n.body.body, s);
      n.params.forEach((p) => walk(f, p, s, cur, n));
      if (n.body.type === "BlockStatement") n.body.body.forEach((x) => walk(f, x, s, cur, n.body)); else walk(f, n.body, s, cur, n);
      return;
    }
    switch (n.type) {
      case "BlockStatement": { const s = scope(sc); blockDecl(n.body, s); n.body.forEach((x) => walk(f, x, s, cur, n)); return; }
      case "ForStatement": case "ForInStatement": case "ForOfStatement": { const s = scope(sc), d = n.init || n.left; if (d && d.type === "VariableDeclaration") blockDecl([d], s); kids(n).forEach((x) => walk(f, x, s, cur, n)); return; }
      case "SwitchStatement": { const s = scope(sc); n.cases.forEach((c) => blockDecl(c.consequent, s)); kids(n).forEach((x) => walk(f, x, s, cur, n)); return; }
      case "CatchClause": { const s = scope(sc); names(n.param).forEach((x) => s.v.set(x, null)); kids(n).forEach((x) => walk(f, x, s, cur, n)); return; }
      case "Property": if (n._exp) return; if (n.computed) walk(f, n.key, sc, cur, n); walk(f, n.value, sc, cur, n); return;
      case "MemberExpression": {
        const nm = !n.computed ? n.property.name : n.property.type === "Literal" ? String(n.property.value) : null;
        if (nm === "dataset" && par && par.type === "MemberExpression" && !par.computed) { const k = par.property.name, top = cur.id.split(".")[0]; if (!handlers.has(k)) handlers.set(k, new Set()); handlers.get(k).add(top); }
        if (n.object.type === "Identifier") {
          const o = find(sc, n.object.name);
          if (o === undefined && /^(window|globalThis|self)$/.test(n.object.name) && nm) { calls.push([cur, nm, "window", f]); return; }
          if (o) { calls.push([cur, o, nm, f]); if (n.computed) walk(f, n.property, sc, cur, n); return; }
          if (o === undefined && !N.has(n.object.name) || (o === null && f.test)) { calls.push([cur, n.object.name, nm, f, "glob"]); if (n.computed) walk(f, n.property, sc, cur, n); return; }
        } else if (f.test && nm) calls.push([cur, "", nm, f, "glob"]);
        walk(f, n.object, sc, cur, n); if (n.computed) walk(f, n.property, sc, cur, n); return;
      }
      case "Identifier": { const o = find(sc, n.name); if (o) calls.push([cur, o, null, f]); else if (o === undefined) calls.push([cur, n.name, null, f, "glob"]); return; }
      case "Literal": if (typeof n.value === "string") strs.push([cur, n.value, f]); return;
      case "TemplateElement": strs.push([cur, n.value.cooked || "", f]); return;
      case "LabeledStatement": walk(f, n.body, sc, cur, n); return; case "BreakStatement": case "ContinueStatement": return;
      case "MethodDefinition": case "PropertyDefinition": if (n.computed) walk(f, n.key, sc, cur, n); if (n.value) walk(f, n.value, sc, cur, n); return;
      case "CallExpression":
        if (f.test && n.callee.type === "Identifier" && n.callee.name === "test" && n.arguments[0]) cur = n._g = add(`test: ${nameOf(n.arguments[0], f.src)}`, {...pos(f, n), kind: "test", test: true});
    }
    kids(n).forEach((x) => walk(f, x, sc, cur, n));
  }
  for (const f of files) for (const st of f.ast.body) walk(f, st, f.sc, f.root, f.ast);

  // bog'lanishlar: a'zo (SMV.wname → modul qaytargan funksiya), global, tugma → amal
  const all = (g) => { const M = mem.get(g.id); return M ? [...M.values()] : []; };
  const link = (a, g, m, f) => { const M = mem.get(g.id); if (m && M && M.has(m)) { edge(a, g, "a'zo"); edge(a, M.get(m), "chaqiruv"); } else { edge(a, g, "chaqiruv"); if (!m && M && a.id.split(".")[0] !== g.id) all(g).forEach((x) => edge(a, x, "dinamik")); } };
  for (const [a, o, m, f, gl] of calls) {
    if (typeof o === "object") { link(a, o, m, f); continue; }
    if (m === "window") { const g = APP.v.get(o); if (g) link(a, g, null, f); continue; }
    const g = APP.v.get(o); if (g) link(a, g, m, f); else if (f.test && m && APP.v.get(m)) edge(a, APP.v.get(m), "test");   // birlik testlar: A.quarterResult
  }
  for (const [a, s, f] of strs) {
    for (const [, k, v] of s.matchAll(/data-([a-z][\w-]*)=\\?["']?([\w-]+)/g)) { const ds = k.replace(/-(\w)/g, (_, c) => c.toUpperCase()); for (const top of handlers.get(ds) || []) for (const [id, M] of mem) if (id.startsWith(top + ".") && M.has(v)) edge(a, M.get(v), "tugma"); }
    if (/\bon[a-z]+\s*=/.test(s)) for (const [, v] of s.matchAll(/([A-Za-z_$][\w$]*)\s*[.(]/g)) if (APP.v.get(v)) edge(a, APP.v.get(v), "onclick");
  }
  for (const n of N.values()) { const f = files.find((x) => x.file === n.file); n.src = f ? f.src : ""; n.in.delete(n.id); }
  // yetib borish: fayl yuklanganda bajariladigan kod va modullar tanasidan
  const reach = (starts) => { const S = new Set(starts.map((x) => x.id)), Q = [...S]; while (Q.length) for (const t of N.get(Q.pop()).out) if (!S.has(t)) { S.add(t); Q.push(t); } return S; };
  const L = [...N.values()], live = reach(L.filter((n) => !n.test && (n.kind === "fayl" || n.kind === "modul"))), tst = reach(L.filter((n) => n.test && (n.kind === "test" || n.kind === "fayl")));
  for (const n of L) { n.live = live.has(n.id); n.tested = tst.has(n.id); n.app = files.find((x) => x.file === n.file)?.test !== true; }
  return {N, E};
}

export function load(root = ROOT) {
  const rd = (p) => readFileSync(root + "/" + p, "utf8"), files = [];
  for (const x of readdirSync(root + "/docs").filter((x) => x.endsWith(".js") && x !== "sw.js").sort()) files.push({file: "docs/" + x, src: rd("docs/" + x), off: 0});
  const h = rd("docs/index.html"); let k = 0; for (const m of h.matchAll(/<script>([\s\S]*?)<\/script>/g)) files.push({file: "docs/index.html" + (k++ ? "#" + k : ""), src: m[1], off: h.slice(0, m.index + 8).split("\n").length - 1});
  for (const x of readdirSync(root + "/tests").filter((x) => x.endsWith(".mjs")).sort()) files.push({file: "tests/" + x, src: rd("tests/" + x), off: 0, test: true});
  return build(files);
}
export function up(G, ids) {   // kim chaqiradi — oxirigacha; qiymat — masofa
  const D = new Map(ids.map((x) => [x, 0])), Q = [...ids];
  const d0 = (n) => n.in.size >= 45;   // render, toast kabi umumiy tugunlardan nariga o'tilmaydi — aks holda «hammasi hammasiga» bog'lanadi
  while (Q.length) { const id = Q.shift(), n = G.N.get(id); for (const p of n.in) { if (D.has(p)) continue; if (G.E.get(p + "\0" + id).how === "dinamik") continue; if (d0(n) && D.get(id)) continue; D.set(p, D.get(id) + 1); if (!/^(fayl|modul|test)$/.test(G.N.get(p).kind)) Q.push(p); } }
  return D;
}
export const pick = (G, q) => { const L = [...G.N.values()]; let r = L.filter((n) => n.id === q); if (!r.length) r = L.filter((n) => n.app && n.id.split(".").pop() === q); return r; };

/* ───────── buyruqlar ───────── */
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [cmd = "", q = ""] = process.argv.slice(2), G = load(), L = [...G.N.values()], at = (n) => `${n.id}  ${n.file.replace(/#\d+$/, "")}:${n.line}`, p = console.log;
  const need = () => { const r = pick(G, q); if (!r.length) { const s = L.filter((n) => n.app && n.id.toLowerCase().includes(q.toLowerCase())).slice(0, 15); p(`«${q}» topilmadi.${s.length ? " O'xshashlari:" : ""}`); s.forEach((n) => p("  " + at(n))); process.exit(1); } return r; };
  const impact = (ids) => {
    const D = up(G, ids), A = [...D].filter(([id, d]) => d && G.N.get(id).app), T = [...D.keys()].map((id) => G.N.get(id)).filter((n) => n.kind === "test"), by = {};
    A.sort((a, b) => a[1] - b[1]).forEach(([id, d]) => { const n = G.N.get(id); (by[n.file] = by[n.file] || []).push(`${id}${d > 1 ? `·${d}` : ""}`); });
    p(`\nTa'sir: ${A.length} joy, ${Object.keys(by).length} fayl (·N — necha qadam uzoqda)`); for (const [f, x] of Object.entries(by)) p(`  ${f}: ${x.slice(0, 25).join(", ")}${x.length > 25 ? ` … yana ${x.length - 25}` : ""}`);
    p(`\nTo'g'ridan-to'g'ri yetadigan testlar: ${T.length}`); T.slice(0, 40).forEach((n) => p(`  ${n.file}:${n.line}  ${n.id.slice(6, 130)}`)); return T;
  };
  if (!cmd) { const a = L.filter((n) => n.app), k = (x) => a.filter((n) => n.kind === x).length; p(`${a.length} tugun (${k("funksiya")} funksiya, ${k("amal")} amal, ${k("modul")} modul, ${k("qiymat")} qiymat), ${G.E.size} bog'lanish, ${L.filter((n) => n.kind === "test").length} test`); }
  else if (cmd === "topish") L.filter((n) => n.app && n.id.toLowerCase().includes(q.toLowerCase())).slice(0, 60).forEach((n) => p(`${at(n)}  [${n.kind}] ← ${n.in.size}`));
  else if (cmd === "kim") for (const n of need()) { p(`${at(n)}  [${n.kind}]${n.live ? "" : "  ⚠ dasturdan yetib bo'lmaydi"}`); p("  chaqiradi uni:"); [...n.in].map((x) => G.N.get(x)).filter((x) => x.app).forEach((x) => p(`    ${at(x)}  (${G.E.get(x.id + "\0" + n.id).how} ×${G.E.get(x.id + "\0" + n.id).n})`)); p("  u chaqiradi: " + ([...n.out].join(", ") || "—")); }
  else if (cmd === "tasir") { const r = need(); r.forEach((n) => p(at(n))); impact(r.map((n) => n.id)); }
  else if (cmd === "testlar") { const D = up(G, need().map((n) => n.id)); [...D.keys()].map((x) => G.N.get(x)).filter((n) => n.kind === "test").forEach((n) => p(`${n.file}:${n.line}  ${n.id.slice(6)}`)); }
  else if (cmd === "qidir") { const re = new RegExp(q); const H = new Map(); const S = L.filter((n) => n.app).sort((a, b) => (a.b - a.a) - (b.b - b.a)); for (const f of new Set(L.filter((n) => n.app && n.kind === "fayl").map((n) => n.id))) { const s = G.N.get(f).src; for (const m of s.matchAll(new RegExp(re.source, "g"))) { const n = S.find((x) => x.file === f && x.a <= m.index && m.index < x.b); H.set(n.id, (H.get(n.id) || 0) + 1); } } for (const [id, k] of H) p(`${at(G.N.get(id))}  ×${k}${G.N.get(id).live ? "" : "  ⚠ o'lik"}`); }
  else if (cmd === "diff") {
    const d = execFileSync("git", ["diff", "-U0", q || "origin/main", "--", "docs"], {cwd: ROOT, encoding: "utf8", maxBuffer: 1e9}), ch = new Map(); let f = "";
    const S = L.filter((n) => n.app && n.kind !== "fayl").sort((a, b) => (a.b - a.a) - (b.b - b.a));
    for (const l of d.split("\n")) { if (l.startsWith("+++ b/")) f = l.slice(6); const m = /^@@ .*\+(\d+)(?:,(\d+))? @@/.exec(l); if (!m) continue; const a = +m[1], b = a + Math.max(1, +(m[2] ?? 1)) - 1; for (let i = a; i <= b; i++) { const n = S.find((x) => x.file.replace(/#\d+$/, "") === f && x.line <= i && i <= x.end); if (n) ch.set(n.id, n); } }
    p(`O'zgargan: ${ch.size} funksiya`); [...ch.values()].forEach((n) => p("  " + at(n))); if (ch.size) impact([...ch.keys()].filter((x) => G.N.get(x).kind !== "modul"));
  }
  else if (cmd === "olik") { const D = L.filter((n) => n.app && !n.live && n.kind !== "fayl"); for (const [t, x] of [["Hech kim ishlatmaydi", D.filter((n) => !n.tested)], ["Faqat testlar ishlatadi", D.filter((n) => n.tested)]]) { p(`\n${t}: ${x.length} ta, ~${x.reduce((a, n) => a + n.b - n.a, 0)} belgi`); x.sort((a, b) => (b.b - b.a) - (a.b - a.a)).forEach((n) => p(`  ${at(n)}  ${n.b - n.a}`)); } }
  else if (cmd === "json") { writeFileSync(q, JSON.stringify({n: L.map((n) => ({i: n.id, f: n.file, l: n.line, e: n.end, k: n.kind, z: n.b - n.a, v: n.live ? 1 : 0, t: n.tested ? 1 : 0, o: [...n.out]}))})); p("yozildi: " + q); }
  else if (cmd === "html") {
    const ix = new Map(L.map((n, i) => [n.id, i])), fl = [...new Set(L.map((n) => n.file))], kd = ["fayl", "modul", "funksiya", "amal", "qiymat", "klass", "test"];
    const g = {v: (/VERSION = "jurnal-(v\d+)"/.exec(readFileSync(ROOT + "/docs/sw.js", "utf8")) || [])[1], f: fl.map((x) => x.replace(/#\d+$/, "")), k: kd, n: L.map((n) => [n.id, fl.indexOf(n.file), n.line, kd.indexOf(n.kind), n.b - n.a, n.live ? 1 : 0, n.tested ? 1 : 0, [...n.out].filter((x) => G.E.get(n.id + "\0" + x).how !== "dinamik").map((x) => ix.get(x))])};
    writeFileSync(q, readFileSync(ROOT + "/tools/graf.html", "utf8").replace("/*DATA*/null", () => JSON.stringify(g).replace(/</g, "\\u003c"))); p("yozildi: " + q);
  }
  else p("Buyruqlar: topish, kim, tasir, testlar, qidir, diff, olik, html, json");
}
