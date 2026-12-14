# Mole-ky Way! (CHEM 3A space-shooter review)

Arcade review game for all of CHEM 3A (LibreTexts *Introductory Chemistry, Atoms First for FCC*, Chapters 1–14). Live at https://itsdrdan.github.io/molekyway/

Current version: 1.1

- v1.1: new in-game art, all drawn in code (no image files). Five kinds of Scrambler (blob, squid, crab, ghost, bug; the mix changes with the chapter) that blink and watch the ship, plus a helmeted armored one for typed answers. Shaded flask ship with engine glow and sparks. Each planet has its own surface below the ship (ice spikes on Glacia, crystals on Ionia, volcanoes on Combustia, cloud bands on Nimbus, waves on Aquaria …), with a nebula in the planet's colors, a far moon, sparkling stars and shooting stars. Laser with a glow and muzzle flash; explosions with shock rings. Lord Entropy has an aura, a second spike ring, glowing eyes, atoms in orbit, and cracks as he weakens. Flight School is a space-station deck. The still part of the scene is painted once per mission (`paintBg`), so phones only redraw what moves. Reduced motion still freezes all of it. `ART-BRIEF.md` holds the ChatGPT prompts for the painted art (logo, map tiles, 14 planets, badges).
- v1.0.1: the first-time tour no longer opens over a mission started by a deep link (`?planet=`, `?boss=1`, `?school=1`); bank questions that point at Sticky Molecules' particle box ("what will the box show") are skipped, since that box is not on this page.

- `index.html`: the whole game (standalone). Built from `Study Games/game-template.html`; loads the shared `chemparse.v2.js`, `tour.v2.js`, `questionbank/qb.js`, `games/track.js`, `present.js`, `icons.js`, `embed.js` (Canvas height + `ddView`) and `party.v1.js`.
- Story: Lord Entropy scrambled the chemistry of 14 planets. Fly the S.S. Avogadro (a flask-shaped rocket) and free them.
- Modes, in learning order:
  - 🎓 **Flight School** (Learn): 5 easy targets, no timer, no damage. Teaches the controls.
  - 🪐 **14 planets** (Practice), one per chapter: Metrica (1), Nucleon (2), Photonia (3), Ionia (4), Avogadro Prime (5), Vespera (6), Glacia (7), Nimbus (8), Aquaria (9), Combustia (10), Stoichion (11), Acidia (12), Equilibra (13), Isotopia (14). Each mission is 8 Scramblers. Multiple choice: tap the answer (or the Scrambler carrying its number) to aim, then tap it again or tap 🚀 Fire! Number and name questions: one armored Scrambler with a code lock; type the answer. 5 shields; a wrong shot or a Scrambler that lands costs one; three right in a row recharges one. Stars: 1 for freeing the planet, 2 for 5 first-try hits, 3 for 7. Freeing a planet opens the next one.
  - 👾 **Lord Entropy** (Test yourself): final boss, 24 hit points, 6 shields, questions from all chapters. A first-try hit does 2 damage. Opens when all 14 planets are free.
- 🔓 **Open all planets** unlocks every planet and the boss (for students reviewing mid-semester). ⏱ **Timer off** makes Scramblers wait. 🔊 **Sound off** mutes the effects (a tiny built-in synth, no audio files).
- Questions are **not written here**. They come live from the shared question bank: `QB.get({course:'3A', chapters:['3A-<n>'], types:['mc','number','text']})`, graded with `QB.check` (sig-fig slips count with a "fix your sig figs" note). Flight School and the boss use the Final Boss 3A items (`bank/final-exam-3a`). Every item keeps its hint, explanation and reason for each wrong choice. A mission uses at most 3 typed answers out of 8 and spreads questions across skills; recently seen questions are skipped.
- `BANK_SNAPSHOT` in `index.html` is a small offline copy (5 Final Boss multiple-choice items per chapter, plus the first lesson video of each chapter), used only when the bank can't be reached. Rebuild it with `node tools/build-snapshot.js` when the Final Boss 3A bank changes.
- Deep links: `?planet=6` starts that chapter's mission (use on Canvas chapter pages), `?boss=1`, `?school=1`.
- Keys: 1–5 aim, Enter fires or goes on.
- Stats: one `ddTrack` per question (mode Flight School / Planet mission / Boss battle, topic = chapter). Bank multiple choice sends the bank item id with pick/key in the bank's stored order and the same wording fingerprint as Daily 5, so item stats line up across games.
- 🧭 First-time tour (shared `tour.v2.js`, id `molekyway`). 📺 Present to class: `?present` or Shift+P.
- Progress (stars, rank, badges, settings) stays in the browser (`localStorage`, keys `itsdrdan-molekyway-*`).
- Tests: `node tools/check.js` (static: scripts parse, 14 planets in order, snapshot items complete, tour wired, no `scrollIntoView`, no regex lookbehind).

An original game. Game design and chemistry by ItsDrDan. Code written with AI assistance (Claude) and checked by the author. © ItsDrDan, all rights reserved; free to play, reuse by permission only (see LICENSE).
