#!/usr/bin/env node
/* Mole-ky Way! static check (no browser, no network).  Usage: ~/.local/node/bin/node tools/check.js
   Checks: the page's scripts parse; 14 planets, one per CHEM 3A chapter, in order; the offline snapshot has at least
   5 good multiple-choice items and a video for every chapter; the tour is wired the way catalog/tools/check-tours.js
   wants; every tour target exists; the page never calls scrollIntoView (ddView only) and uses no regex lookbehind (old iOS). */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), file = fs.readdirSync(ROOT).filter(f => /^(index|molekyway-game-v\d+)\.html$/.test(f)).sort().pop();
const html = fs.readFileSync(path.join(ROOT, file), 'utf8'); let bad = 0;
const ok = (c, m) => { if (!c) { bad++; console.log('FAIL  ' + m); } };
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
ok(scripts.length === 2, 'expected 2 inline scripts, found ' + scripts.length);
scripts.forEach((s, i) => { try { new Function(s); } catch (e) { ok(false, 'script ' + i + ' does not parse: ' + e.message); } });
const win = {}; try { new Function('window', scripts[0])(win); } catch (e) { ok(false, 'snapshot script throws: ' + e.message); }
const snap = win.BANK_SNAPSHOT || { items: [], videos: {} };
const planets = [...html.matchAll(/\{ch:(\d+),name:'([^']+)',title:'([^']+)'/g)].map(m => ({ ch: +m[1], name: m[2] }));
ok(planets.length === 14 && planets.every((p, i) => p.ch === i + 1), 'PLANETS must list chapters 1 to 14 in order (found ' + planets.map(p => p.ch).join(',') + ')');
ok(new Set(planets.map(p => p.name)).size === 14, 'planet names must be different');
for (let ch = 1; ch <= 14; ch++) {
  const it = snap.items.filter(q => q.chapters.includes('3A-' + ch));
  ok(it.length >= 5, 'snapshot: chapter ' + ch + ' has ' + it.length + ' items (need 5)');
  ok(snap.videos[ch] && /^[\w-]{11}$/.test(snap.videos[ch][0]), 'snapshot: chapter ' + ch + ' has no video');
}
for (const q of snap.items) {
  ok(q.type === 'mc' && q.choices.length === 4 && new Set(q.choices).size === 4 && q.choices.includes(q.answer), q.id + ': choices/answer');
  ok(q.hint && q.explain && Array.isArray(q.why) && q.why.length === 4 && q.why[q.choices.indexOf(q.answer)] === '' && q.why.filter(Boolean).length === 3, q.id + ': hint, explanation and a reason for each wrong choice');
  if (q.html && q.html.choices) ok(q.html.choices.length === 4 && q.html.why.length === 4, q.id + ': html choices line up');
}
ok(/<script[^>]+src="[^"]*tour\.v2\.js"/.test(html), 'loads tour.v2.js');
ok(/ddTour\.init\(\s*\{\s*id\s*:\s*'molekyway'\s*,\s*button\s*:\s*'#tourSlot'\s*,\s*steps\s*:/.test(html) && /id="tourSlot"/.test(html), 'ddTour.init({id:\'molekyway\', button:\'#tourSlot\', steps})');
ok(/html\s*\{[^}]*touch-action\s*:\s*manipulation/.test(html), 'CSS has html{touch-action:manipulation}');
const steps = (html.match(/const TOUR_STEPS=\[([\s\S]*?)\];/) || [])[1] || '';
for (const m of steps.matchAll(/\['#([\w-]+)'/g)) ok(html.includes('id="' + m[1] + '"') || /^p-(school|boss|daily|exam|\d+)$/.test(m[1]), 'tour target #' + m[1] + ' is not in the page');
ok(!/scrollIntoView/.test(scripts[1] || ''), 'never call scrollIntoView (use ddView)');
ok(!/\(\?<[=!]/.test(scripts[1] || ''), 'no regex lookbehind (old iOS Safari)');
ok(/questionbank\/qb\.js/.test(html), 'loads the shared question bank (qb.js)');
for (const k of ['daily', 'defend', 'rogue', 'exam']) ok(new RegExp(k + ":'[^']+'").test((html.match(/const KIND=\{[^}]+\}/) || [''])[0]) && new RegExp(k + ':\\d+').test((html.match(/const SHIELDS=\{[^}]+\}/) || [''])[0]), 'mission kind ' + k + ' needs a stats name (KIND) and shields (SHIELDS)');
ok(/TOUR_STEPS=\[[\s\S]*?'#p-daily'/.test(html), 'the tour covers the Daily Mission');
for (const t of ['#p-exam', '#setBtn', '#howBtn', '#boardPanel']) ok(new RegExp("TOUR_STEPS=\\[[\\s\\S]*?'" + t + "'").test(html), 'the tour covers ' + t);
for (const id of ['musicBtn', 'setBtn', 'howBtn', 'setPanel', 'howPanel', 'calmBtn', 'easyBtn', 'soundBtn', 'cineBtn', 'crtBtn', 'fzBtn', 'scBtn', 'hangar', 'report', 'boardPanel', 'lbBody']) ok(html.includes('id="' + id + '"'), 'page has #' + id);
const art = ['logo', 'mode-school', 'mode-boss'].concat(planets.map(p => 'planet-' + p.ch), ((html.match(/const BADGE_ART='([^']+)'/) || [])[1] || '').split(' ').map(b => 'ach-' + b), ['ach-guardian']);
for (const k of (((html.match(/const STORY_ART='([^']+)'/) || [])[1] || '').split(' '))) art.push('story-' + k);
ok(art.length === 3 + 14 + 17 + 1 + 15, 'expected 50 pictures, found ' + art.length);
ok(/drill:'[^']+'/.test((html.match(/const KIND=\{[^}]+\}/) || [''])[0]) && /drill:\d+/.test((html.match(/const SHIELDS=\{[^}]+\}/) || [''])[0]), 'the skill drill needs a stats name (KIND) and shields (SHIELDS)');
for (const a of art) ok(fs.existsSync(path.join(ROOT, 'assets', a + '.webp')), 'missing picture assets/' + a + '.webp');
ok(fs.existsSync(path.join(ROOT, 'assets', 'share.jpg')), 'missing assets/share.jpg');
for (const w of ['const LASERS=', 'const FLAMES=', 'function missionReport', 'function examPick', 'id="examAll"', 'cap=2', 'const METHODS=', 'const GEN=', 'const MW=', 'const SLIPS=', 'function slipOf', 'function startDrill', 'data-drill', 'mw:halflife', 'function genQ', 'function similar', 'brand/methods.v1.js', 'const SETUP_P=', 'CINE=(()=>', 'const CHIP=', 'id="cineBtn"', 'api.travel=', 'api.results=', 'HIT COMBO', 'api.ending=', 'id="crtBtn"', 'const POR_ART=', 'data-cine="end"', 'const CAPS=', 'function hsAdd(', 'function revMark(', 'function renderGallery(', 'function lastStand(', 'class="wex"', 'function fracs(', 'ACT.chain=', 'function mkSeq(', 'function nuc(h)', 'const EXSETS=', 'function figHTML(q)', 'let EXONLY=-1', 'function richBox(el)', 'function startBlitz()', 'id="p-blitz"', "['#p-blitz',", 'function exSect(q)', 'ACT.particles=', 'ACT.orbitals=', 'ACT.molechain=', 'ACT.valtally=', 'ACT.heatsteps=', 'ACT.gaslaw=', 'ACT.molarchain=', 'ACT.kexpr=', 'ACT.halving=', 'const Calc=(()=>{', 'id="calcDock"', 'function openCalc(', 'ACT.gramchain=', 'ACT.balshot=', 'ACT.ionbuild=', 'ACT.sweep=', 'function multiFire(', 'function chainStep(', 'id="chainBox"', "['chain:chain','meas.chain']", "['chain:sweep','acid.strong']", 'o.prompt=fracs(o.prompt)', 'class="dd-fr cu"', 'brand/mathfmt.v1.js', 'T.limiting=', 'options${q.setup', 'function acePick', 'function renderProof', 'function pfRead', 'function teamHTML', 'id="proof"', 'function teachHTML', 'function storyHTML', 'const STORY=', 'function sayQ', 'id="easyBtn"', 'id="storyLog"']) ok(html.includes(w), 'v1.6 piece missing: ' + w);
console.log(bad ? `${bad} problem(s) in ${file}` : `OK · ${file}: 14 planets, ${snap.items.length} snapshot items, ${Object.keys(snap.videos).length} videos, tour wired`);
process.exit(bad ? 1 : 0);
