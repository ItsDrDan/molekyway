#!/usr/bin/env node
/* Mole-ky Way! question check (v1.26).  Usage: ~/.local/node/bin/node tools/check-bank.js [runs per template, default 1500]
   1. Loads the MWX block from index.html (between "MWX-START" and "MWX-END") and runs every new-numbers template many times:
      a right answer, 2–4 different choices, a reason for every wrong choice, a hint and a worked answer, nothing reads NaN/undefined.
   2. Checks the chemistry it can compute on its own: molar masses (own parser + questionbank/data/elements.json),
      every equation balances, covalent names follow the prefix rules, oxidation numbers, the number-display rule,
      and the arithmetic in several templates (kelvin, density, percent yield, light, gas laws, half-life).
   3. Checks that index.html registers every template in GEN and has the no-repeat memory (rcMark/fresher) wired in.
   4. Reports bank sizes per planet: shared-bank items the game can use (from a questionbank clone next to this repo, if there is one)
      plus templates and how many different questions each one makes. */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const RUNS = +process.argv[2] || 1500; let bad = 0, warn = 0;
const shown = {}; const ok = (c, m) => { if (!c) { bad++; const k = m.split(' ')[0]; shown[k] = (shown[k] || 0) + 1; if (shown[k] <= 3) console.log('FAIL  ' + m); } };
const note = m => { warn++; console.log('note  ' + m); };
const a = html.indexOf('/* MWX-START'), b = html.indexOf('/* MWX-END */');
if (a < 0 || b < 0) { console.log('FAIL  MWX block not found'); process.exit(1); }
const MWX = new Function(html.slice(a, b) + '\nreturn MWX;')();
const SLIPS = [...(/const SLIPS=\{([\s\S]*?)\};/.exec(html) || ['', ''])[1].matchAll(/(?:^|[{,]\s*)([a-zA-Z0-9]+):\[/g)].map(m => m[1]);
if (SLIPS.length < 10) { console.log('FAIL  SLIPS list not found'); process.exit(1); }
const strip = s => String(s).replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim();
const num = s => { const t = strip(s).replace(/,/g, '').replace(/−/g, '-'), m = /(-?\d*\.?\d+)(?: × 10(-?\d+))?/.exec(t.replace(/× 10\s*/, '× 10')); return m ? +m[1] * Math.pow(10, +(m[2] || 0)) : NaN; };
const close = (x, y, tol) => Math.abs(x - y) <= Math.abs(y) * (tol || 0.006) + 1e-12;

/* ---------- 1. every template ---------- */
const report = {};
for (const ch of Object.keys(MWX.G)) for (const [key] of MWX.G[ch]) {
  const nm = key.slice(3), fn = MWX.T[nm]; ok(typeof fn === 'function', key + ' missing'); if (!fn) continue;
  const prompts = new Set(); let made = 0, nulls = 0;
  for (let i = 0; i < RUNS; i++) {
    const mode = fn.s && i % 3 === 0 ? 's' : '';
    let o; try { o = fn(mode); } catch (e) { ok(false, key + ' throws: ' + e.message); break; }
    if (!o) { nulls++; continue; } made++;
    const tag = key + ' #' + i + ' (' + strip(o.q).slice(0, 70) + ')';
    ok(o.q && o.h && o.w, tag + ': needs a prompt, a hint and a worked answer');
    ok(Array.isArray(o.c) && o.c.length >= 2 && o.c.length <= 4, tag + ': 2–4 choices');
    ok(new Set(o.c.map(strip)).size === o.c.length, tag + ': two choices read the same: ' + o.c.map(strip).join(' | '));
    ok(o.x.length === o.c.length && o.s.length === o.c.length && o.x[0] === '' && o.x.slice(1).every(t => t && t.length > 8), tag + ': every wrong choice needs a reason');
    ok(o.s.every(t => !t || SLIPS.indexOf(t) >= 0), tag + ': slip tag not in SLIPS: ' + o.s.join(','));
    const all = [o.q, o.h, o.w].concat(o.c, o.x).join(' ');
    ok(!/\bNaN\b|undefined|Infinity|\bnull\b|\[object/.test(strip(all)), tag + ': text has NaN/undefined/null');
    ok(strip(o.w).toLowerCase().indexOf(strip(o.c[0]).slice(0, 12).toLowerCase()) >= 0 || o.setup, tag + ': the worked answer should show the right answer (' + strip(o.c[0]) + ')');
    ok(!/\(\?<[=!]/.test(fn.toString()), key + ': no regex lookbehind (old iOS)');
    prompts.add(strip(o.q) + (o.setup ? ' [setup]' : '') + ' | ' + o.c.map(strip).sort().join(' | '));
  }
  ok(made >= RUNS * 0.5, key + ': returns a question only ' + made + ' of ' + RUNS + ' times');
  (report[ch] = report[ch] || []).push([nm, prompts.size, nulls]);
}

/* ---------- 2. chemistry ---------- */
const parse = f => { const o = {}, add = (e, n) => o[e] = (o[e] || 0) + n; let s = f.replace(/\(([^)]+)\)(\d*)/g, (m, g, k) => { (g.match(/[A-Z][a-z]?\d*/g) || []).forEach(t => add(t.replace(/\d+/, ''), +(k || 1) * +(t.match(/\d+/) || [1])[0])); return ''; }); (s.match(/[A-Z][a-z]?\d*/g) || []).forEach(t => add(t.replace(/\d+/, ''), +(t.match(/\d+/) || [1])[0])); return o; };
/* molar masses against the shared element table */
let EL = null; const qbDir = path.join(ROOT, '..', 'questionbank');
try { const e = JSON.parse(fs.readFileSync(path.join(qbDir, 'data', 'elements.json'), 'utf8')); EL = {}; (Array.isArray(e) ? e : e.elements || Object.values(e)).forEach(x => EL[x.symbol] = x.mass); } catch (e) { note('questionbank clone not found next to this repo: molar masses checked against known values only'); }
if (EL) Object.keys(MWX.AM).forEach(s => ok(Math.abs(+MWX.AM[s] - EL[s]) < 0.006, 'atomic mass ' + s + ' ' + MWX.AM[s] + ' vs elements.json ' + EL[s]));
const KNOWN = { H2O: 18.015, CO2: 44.009, NaCl: 58.44, CaCO3: 100.09, 'Ca(NO3)2': 164.09, C6H12O6: 180.16, NH3: 17.031, H2SO4: 98.08, 'Al2(SO4)3': 342.13, '(NH4)3PO4': 149.09, KMnO4: 158.04 };
Object.keys(KNOWN).forEach(f => { const m = MWX.mm(f)[0]; ok(Math.abs(m - KNOWN[f]) < 0.02, 'molar mass ' + f + ' = ' + m + ', expected about ' + KNOWN[f]); });
Object.keys(KNOWN).forEach(f => { const c = parse(f), d = MWX.cnt(f); ok(JSON.stringify(Object.keys(c).sort().map(k => [k, c[k]])) === JSON.stringify(Object.keys(d).sort().map(k => [k, d[k]])), 'atom count of ' + f); });
/* every equation balances, in lowest whole numbers */
const gcd = (x, y) => y ? gcd(y, x % y) : x;
MWX.EQ.forEach(e => { const side = L => { const t = {}; L.forEach(([k, f]) => { const c = parse(f); Object.keys(c).forEach(x => t[x] = (t[x] || 0) + k * c[x]); }); return t; }, l = side(e[0]), r = side(e[1]);
  const keys = new Set(Object.keys(l).concat(Object.keys(r))), txt = e[0].map(x => x.join(' ')).join(' + ') + ' → ' + e[1].map(x => x.join(' ')).join(' + ');
  ok([...keys].every(k => l[k] === r[k]), 'equation does not balance: ' + txt);
  ok(e[0].concat(e[1]).map(x => x[0]).reduce(gcd) === 1, 'equation not in lowest whole numbers: ' + txt); });
/* number display rule */
[[490, 3, '490.'], [1200, 3, '1.20 × 10<sup>3</sup>'], [6000, 2, '6.0 × 10<sup>3</sup>'], [0.00052, 2, '5.2 × 10<sup>−4</sup>'], [2500, 2, '2,500'], [123456, 3, '1.23 × 10<sup>5</sup>'], [0.0125, 3, '0.0125'], [12.0, 3, '12.0'], [380, 3, '380.'], [1234, 4, '1,234']]
  .forEach(([x, sf, want]) => ok(MWX.fm(x, sf) === want, 'fm(' + x + ', ' + sf + ') = ' + MWX.fm(x, sf) + ', want ' + want));
/* template arithmetic, re-done from the prompt text */
const runT = (nm, n, f) => { for (let i = 0; i < n; i++) { const o = MWX.T[nm](''); if (o) f(o, strip(o.q), strip(o.c[0])); } };
runT('kelvin', 400, (o, q, r) => { const t = num(q.split('at ')[1]); if (/kelvin\?/.test(q)) ok(close(num(r), t + 273.15, 0.0005), 'kelvin: ' + q + ' → ' + r); else ok(Math.abs(num(r) - (t - 273.15)) < 0.051, 'kelvin: ' + q + ' → ' + r); });
runT('densitycalc', 400, (o, q, r) => { const m = num(q.split('mass of ')[1]), v = num(q.split('volume of ')[1]); ok(close(num(r), m / v), 'density: ' + q + ' → ' + r); });
runT('pctyield', 400, (o, q, r) => { const th = num(q.split('make ')[1]), ac = num(q.split('collect ')[1]); ok(close(num(r), ac / th * 100), 'percent yield: ' + q + ' → ' + r); });
runT('fracleft', 200, (o, q, r) => { const n = num(q.split('after ')[1]), v = /%/.test(r) ? num(r) / 100 : 1 / num(r.split('/')[1]); ok(close(v, Math.pow(2, -n), 0.002), 'half-lives: ' + q + ' → ' + r); });
runT('light', 400, (o, q, r) => { if (/frequency of light/.test(q)) { const l = num(q.split('wavelength of ')[1]) * 1e-9; ok(close(num(r), 2.998e8 / l), 'light ν: ' + q + ' → ' + r); } else { const nu = num(q.split('frequency of ')[1]); ok(close(num(r) * 1e-9, 2.998e8 / nu), 'light λ: ' + q + ' → ' + r); } });
runT('photonE', 300, (o, q, r) => { const l = num(q.split('wavelength of ')[1]) * 1e-9; ok(close(num(r), 6.626e-34 * 2.998e8 / l), 'photon energy: ' + q + ' → ' + r); });
runT('gas1', 600, (o, q, r) => { const ns = (q.match(/-?\d+\.?\d*/g) || []).map(Number);
  if (/new volume\?/.test(q) && /atm/.test(q) && /fills/.test(q)) ok(close(num(r), ns[0] * ns[1] / ns[2]), 'Boyle: ' + q + ' → ' + r);
  else if (/balloon/.test(q)) { const T = strip(q).replace(/−/g, '-').match(/(-?\d+) °C/g).map(t => parseFloat(t) + 273.15); ok(close(num(r), num(q.split('holds ')[1]) * T[1] / T[0]), 'Charles: ' + q + ' → ' + r); }
  else if (/sealed can/.test(q)) { const T = strip(q).replace(/−/g, '-').match(/(-?\d+) °C/g).map(t => parseFloat(t) + 273.15); ok(close(num(r), num(q.split('is at ')[1]) * T[1] / T[0]), 'Gay-Lussac: ' + q + ' → ' + r); } });
runT('sciform', 300, (o, q, r) => { const v = num(q.split('Write ')[1]); ok(close(num(r), v, 1e-9), 'sci notation: ' + q + ' → ' + r); const w = o.c.map(strip).find((c, i) => o.x[i] && /between 1 and 10/.test(o.x[i])); if (w) ok(close(num(w), v, 1e-9), 'sci notation, not-between-1-and-10 choice should equal the number: ' + q + ' → ' + w); });
runT('massnum', 200, (o, q, r) => { const z = num(q.split('has ')[1]), n = num(q.split('and ')[1]); ok(num(r) === z + n, 'mass number: ' + q + ' → ' + r); });
runT('phasen2', 300, (o, q, r) => { const g = num(q.split(/ g of (?:water|ice)/)[0].split(' ').pop()), dH = /vap/.test(q) ? 40.7 : 6.02; ok(close(Math.abs(num(r)), g / 18.02 * dH), 'q = n·ΔH: ' + q + ' → ' + r); ok(/freeze|condense/.test(q) === /^−/.test(r), 'q sign: ' + q + ' → ' + r); });
/* v1.28 (Fable review 2026-12-18) */
runT('phasen2', 300, (o, q) => { ok(!/melt [\d.]+ g of water/.test(q) && !/How much heat is released/.test(q), 'phasen2 wording: ' + q); });
runT('tfinal', 300, (o, q) => { ok(!/ of ice /.test(q), 'tfinal uses ice above 0 °C: ' + q); });
runT('kelvin', 600, (o, q, r) => { const t = num(q.replace(/<[^>]+>/g, '').match(/at (−?[\d.]+) /)[1].replace('−', '-')), toK = / K\b/.test(r) && /°C\?|°C</.test(q) || /in kelvin/.test(q);
  const h = Math.round(t * 10) * 10 + (toK ? 27315 : -27315), want = (Math.sign(h) * Math.round(Math.abs(h) / 10) / 10).toFixed(1); ok(num(r.replace('−', '-')) === Number(want), 'kelvin rounding: ' + q + ' → ' + r + ' (want ' + want + ')'); });
runT('addsub', 600, (o, q, r) => { const m = q.replace(/<[^>]+>/g, '').match(/([\d.]+) \S+ ([+−]) ([\d.]+)/), h = Math.round(num(m[1]) * 100) + (m[2] === '+' ? 1 : -1) * Math.round(num(m[3]) * 100), want = (Math.round(h / 10) / 10).toFixed(1); ok(r.split(' ')[0] === want, 'addsub rounding: ' + q + ' → ' + r + ' (want ' + want + ')'); });
{ const ENV = { H: 2.1, Li: 1.0, Be: 1.5, B: 2.0, C: 2.5, N: 3.0, O: 3.5, F: 4.0, Na: 0.9, Mg: 1.2, Al: 1.5, Si: 1.8, P: 2.1, S: 2.5, Cl: 3.0, K: 0.8, Ca: 1.0, Ga: 1.6, Ge: 1.8, As: 2.0, Se: 2.4, Br: 2.8, Rb: 0.8, Sr: 1.0, Sn: 1.8, I: 2.5, Cs: 0.7, Ba: 0.9 };
  runT('trend', 1500, (o, q, r) => { const s = [...q.matchAll(/\((\w+)\)/g)].map(m => m[1]), w = r.match(/\((\w+)\)/)[1], l = s.find(x => x !== w);
    if (/electronegativity/.test(q)) ok(ENV[w] > ENV[l], 'trend EN vs his table: ' + q + ' → ' + r);
    if (/ionization/.test(q)) ok(s.sort().join() !== 'Al,Ga', 'trend Al/Ga IE asked: ' + q); }); }
runT('ioncharge', 400, (o, q, r) => { ok(!/\(B\)/.test(q), 'ioncharge asks boron: ' + q); });
{ let an = 0; runT('ioncharge', 400, (o, q, r) => { if (/−/.test(r)) an++; }); ok(an > 0, 'ioncharge never asks an anion'); }
runT('oxnum', 400, (o, q, r) => { /* own rules: O −2 (−1 in H2O2), H +1 (−1 in NaH), K/Na +1; the asked element balances the charge */
  const el = /oxidation number of (\w+)/.exec(strip(o.q))[1], fh = (o.q.match(/<\/b> in (.*?)\?/) || [])[1] || '', sup = (fh.match(/<sup>(.*?)<\/sup>/) || [])[1] || '';
  const formula = strip(fh.replace(/<sup>.*?<\/sup>/, '')), q2 = sup ? (/\+$/.test(sup) ? 1 : -1) * (+sup.slice(0, -1) || 1) : 0, c = parse(formula);
  const known = { O: formula === 'H2O2' ? -1 : -2, H: formula === 'NaH' ? -1 : 1, K: 1, Na: 1 }; let s = q2; Object.keys(c).forEach(x => { if (x !== el) s -= c[x] * known[x]; });
  const want = s / c[el]; ok(num(r) === want || (want === 0 && r === '0'), 'oxidation number: ' + q + ' → ' + r + ' (own rules give ' + want + ')'); });
/* covalent names built by rule = the written name */
{ const src = html.slice(a, b), m = /const COV=(\[[\s\S]*?\]\]),/.exec(src); const COV = m ? eval(m[1]) : [];
  ok(COV.length > 20, 'COV list found'); let seen = 0; for (let i = 0; i < 4000; i++) { const o = MWX.T.covname(''); if (o && /name of the molecular/.test(o.q)) { const f = strip(o.q).match(/compound (\S+)\?/)[1], row = COV.find(x => x[0] === f); if (row) { seen++; ok(strip(o.c[0]) === row[3], 'covalent name of ' + f + ': ' + strip(o.c[0]) + ' vs ' + row[3]); } } } ok(seen > 100, 'covalent names were checked'); }

/* ---------- 3. wiring in the page ---------- */
Object.keys(MWX.G).forEach(ch => MWX.G[ch].forEach(([k]) => ok(new RegExp("GEN\\[c\\]|MWX\\.G").test(html), 'GEN registration')));
ok(/function rcMark\(/.test(html) && /function fresher\(/.test(html), 'no-repeat memory (rcMark, fresher) is in the page');
ok(/rcMark\(q\.id\)/.test(html) || /rcSeen\(q\)/.test(html), 'nextQ marks each question it shows');
ok(!/\(\?<[=!]/.test(html.slice(a, b)), 'MWX block has no regex lookbehind (old iOS)');

/* ---------- 4. bank sizes ---------- */
let bank = null;
try { const idx = JSON.parse(fs.readFileSync(path.join(qbDir, 'index.json'), 'utf8')), cache = {};
  const NEEDS_VISUAL = /((in|from|use|using) the (table|graph|figure|diagram|image)\b|schematic graph|the (table|graph|figure|diagram|image) (shows|below|above)|shown (above|below)|\bthe box\b)/i;
  const usable = q => { const p = String((q.html && q.html.prompt) || q.prompt || ''); if (!p.trim()) return false; if (q.type === 'finalboss-mc') { if (!(q.data && !q.data.cs && (q.data.f || q.data.s))) return false; } else if (NEEDS_VISUAL.test(p) && !/<(table|svg|img)/i.test(p)) return false;
    if (q.type === 'mc' || q.type === 'finalboss-mc') return Array.isArray(q.choices) && q.choices.length >= 2 && q.choices.length <= 5 && q.choices.indexOf(q.answer) >= 0; return q.type === 'number' || q.type === 'text'; };
  bank = {}; for (let ch = 1; ch <= 14; ch++) { const c = '3A-' + ch, files = Object.keys(idx.banks).filter(x => idx.chapters[c] && idx.chapters[c][x]);
    const all = [].concat(...files.map(f => cache[f] || (cache[f] = JSON.parse(fs.readFileSync(path.join(qbDir, 'bank', f + '.json'), 'utf8'))))).filter(q => q.courses.includes('3A') && q.chapters.includes(c) && ['mc', 'number', 'text', 'finalboss-mc'].includes(q.type)).filter(usable);
    bank[ch] = { n: all.length, mc: all.filter(q => q.type !== 'number' && q.type !== 'text').length }; } } catch (e) { note('no questionbank clone next to this repo: bank sizes skipped'); }
const oldGen = { 1: 2, 2: 3, 3: 3, 4: 2, 5: 2, 6: 2, 7: 3, 8: 3, 9: 3, 10: 2, 11: 3, 12: 3, 13: 2, 14: 3 };
console.log('\nPlanet  shared bank (MC)   templates before → now   new templates (different questions each makes in ' + RUNS + ' runs)');
for (let ch = 1; ch <= 14; ch++) { const r = report[ch] || [], B = bank ? (bank[ch].n + ' (' + bank[ch].mc + ' MC)').padEnd(16) : '—'.padEnd(16);
  console.log(String(ch).padStart(4) + '    ' + B + '   ' + String(oldGen[ch]).padStart(2) + ' → ' + String(oldGen[ch] + r.length).padEnd(4) + '            ' + r.map(x => x[0] + ' ' + (x[1] >= RUNS * 0.9 ? x[1] + '+' : x[1])).join(', ')); }
if (bad) console.log('\nProblems by check: ' + Object.keys(shown).map(k => k + ' ' + shown[k]).join(', '));
console.log('\n' + (bad ? bad + ' problem(s)' : 'All checks pass') + (warn ? ' (' + warn + ' note(s))' : '') + '.');
process.exit(bad ? 1 : 0);
