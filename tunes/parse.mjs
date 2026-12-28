// A small reader for LilyPond's relative pitch notation: enough for one melody line.
import { toName } from '../agent/box.mjs';

const STEP = { c:0, d:2, e:4, f:5, g:7, a:9, b:11 };
const LETTERS = 'cdefgab';

export function parse(source, start = 'c\'') {
  let [, l, o] = /^([a-g])([',]*)$/.exec(start);
  let prev = { letter: LETTERS.indexOf(l), octave: 3 + [...o].reduce((s, c) => s + (c === "'" ? 1 : -1), 0) };
  let dur = 1, beat = 0, tie = null;
  const notes = [];
  for (const tok of source.replace(/\|/g, ' ').trim().split(/\s+/)) {
    const m = /^([a-grs])((?:is|es)?)([',]*)(\d+)?(\.*)(~?)$/.exec(tok.replace(/^([ae])s(?=[^a-z]|$)/, '$1es'));
    if (!m) throw new Error(`cannot read "${tok}"`);
    if (m[4]) { const b = 4 / Number(m[4]); dur = b * (2 - 0.5 ** m[5].length); }
    if (m[1] === 'r' || m[1] === 's') { beat += dur; tie = null; continue; }
    const letter = LETTERS.indexOf(m[1]);
    // relative mode: the nearest octave of this letter, counted in staff steps
    let octave = prev.octave;
    const d = letter - prev.letter;
    if (d > 3) octave--; else if (d < -3) octave++;
    for (const c of m[3]) octave += c === "'" ? 1 : -1;
    prev = { letter, octave };
    const midi = STEP[m[1]] + (m[2] === 'is' ? 1 : m[2] === 'es' ? -1 : 0) + (octave + 1) * 12;
    if (tie === midi) notes.at(-1).beats += dur;
    else notes.push({ beat: beat, note: toName(midi), beats: dur });
    tie = m[6] ? midi : null;
    beat += dur;
  }
  return { notes: notes.map((n) => ({ beat: +n.beat.toFixed(3), note: n.note, beats: +n.beats.toFixed(3) })), beats: +beat.toFixed(3) };
}
