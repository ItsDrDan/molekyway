#!/usr/bin/env node
/* Mole-ky Way!: writes the small offline copy of questions (BANK_SNAPSHOT) into the game file.
   Usage:  ~/.local/node/bin/node tools/build-snapshot.js [path to the questionbank clone] [path to the games clone]
   Takes 5 multiple-choice items per CHEM 3A chapter from questionbank/bank/final-exam-3a.json (easy and medium,
   with a reason for every wrong choice, no figure needed) and the first lesson video of each chapter from
   games/data/hub.js. The game uses this copy only when the live bank can't be reached. Same picks every run. */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const GH = fs.existsSync(path.join(ROOT, '..', 'questionbank')) ? path.join(ROOT, '..') : path.join(ROOT, '..', 'github');
const QB = process.argv[2] || path.join(GH, 'questionbank'), GAMES = process.argv[3] || path.join(GH, 'games');
const file = fs.readdirSync(ROOT).filter(f => /^(index|molekyway-game-v\d+)\.html$/.test(f)).sort().pop();
const bank = JSON.parse(fs.readFileSync(path.join(QB, 'bank', 'final-exam-3a.json'), 'utf8'));
const NEEDS_VISUAL = /((in|from|use|using) the (table|graph|figure|diagram|image)\b|schematic graph|the (table|graph|figure|diagram|image) (shows|below|above)|shown (above|below))/i;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const items = [];
for (let ch = 1; ch <= 14; ch++) {
  const ok = bank.filter(q => q.type === 'mc' && q.chapters.includes('3A-' + ch) && q.choices.length === 4 && q.difficulty <= 2 && q.hint && q.explain &&
    Array.isArray(q.why) && q.why.filter(Boolean).length === 3 && !NEEDS_VISUAL.test(q.prompt) && !/<(svg|table|img)/.test(JSON.stringify(q.html || '')));
  const bySkill = {}; ok.forEach(q => (bySkill[q.skill] = bySkill[q.skill] || []).push(q));
  const keys = Object.keys(bySkill).sort(), take = []; let i = 0;
  while (take.length < 5 && keys.some(k => bySkill[k].length)) { const l = bySkill[keys[i++ % keys.length]]; if (l.length) take.push(l.shift()); }
  if (take.length < 5) throw new Error('Chapter ' + ch + ': only ' + take.length + ' usable items');
  for (const q of take) {
    const o = { id: q.id, skill: q.skill, chapters: q.chapters, type: 'mc', difficulty: q.difficulty, calc: q.calc, prompt: q.prompt, choices: q.choices, answer: q.answer, hint: q.hint, explain: q.explain, why: q.why };
    if (q.html) { const h = {}; for (const k of ['prompt', 'choices', 'hint', 'explain', 'why']) if (q.html[k] != null && !same(q.html[k], q[k])) h[k] = q.html[k]; if (Object.keys(h).length) { if (h.choices || h.why) { h.choices = q.html.choices; h.why = q.html.why; } o.html = h; } }
    items.push(o);
  }
}
global.window = {}; require(path.join(GAMES, 'data', 'hub.js'));
const H = window.HUB_DATA, c3a = H.courses.find(c => c.id === '3A'), vids = {};
for (const ch of c3a.chapters) { if (!/^\d+$/.test(String(ch.id))) continue; const v = (ch.videos || []).map(id => H.videos.find(x => x.id === id)).find(Boolean); if (v) vids[ch.id] = [v.id, v.title]; }
const block = '/*BANK-SNAPSHOT-START (written by tools/build-snapshot.js; do not edit by hand)*/\nwindow.BANK_SNAPSHOT=' + JSON.stringify({ videos: vids, items }).replace(/<\/script/gi, '<\\/script') + ';\n/*BANK-SNAPSHOT-END*/';
const p = path.join(ROOT, file), html = fs.readFileSync(p, 'utf8'), re = /\/\*BANK-SNAPSHOT-START[\s\S]*?\/\*BANK-SNAPSHOT-END\*\//;
if (!re.test(html)) throw new Error('snapshot markers not found in ' + file);
fs.writeFileSync(p, html.replace(re, () => block));
console.log(`${file}: ${items.length} snapshot items, ${Object.keys(vids).length} chapter videos, ${(block.length / 1024).toFixed(0)} KB`);
