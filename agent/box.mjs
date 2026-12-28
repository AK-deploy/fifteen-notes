// The instrument. A 15-note hand-crank movement: two octaves of white keys,
// a card strip 41 mm wide, and teeth that need the paper to move on before
// they can be plucked again.

export const BOX = {
  notes: ['C4','D4','E4','F4','G4','A4','B4','C5','D5','E5','F5','G5','A5','B5','C6'],
  stripMm: 480,      // one blank strip from the kit
  leadMm: 16,        // blank paper before the first hole, so the rollers can grip
  repeatMm: 8,       // a tooth plucked again sooner than this stays silent
  minMmPerBeat: 4,
  maxMmPerBeat: 16,
};

const STEP = { C:0, D:2, E:4, F:5, G:7, A:9, B:11 };
const NAMES = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];

export function toMidi(name) {
  const m = /^([A-Ga-g])([#b]?)(-?\d)$/.exec(String(name).trim());
  if (!m) return null;
  const acc = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0;
  return STEP[m[1].toUpperCase()] + acc + (Number(m[3]) + 1) * 12;
}
export const toName = (midi) => NAMES[((midi % 12) + 12) % 12] + (Math.floor(midi / 12) - 1);

export const TEETH = BOX.notes.map(toMidi);
export const toothOf = (name) => { const m = toMidi(name); return m === null ? -1 : TEETH.indexOf(m); };

const round = (x) => Math.round(x * 1000) / 1000;

// Everything that would stop this strip playing on the real box.
export function inspect(strip) {
  const problems = [];
  const mm = strip.mmPerBeat;
  if (!(mm >= BOX.minMmPerBeat && mm <= BOX.maxMmPerBeat))
    problems.push({ kind: 'spacing', text: `mm_per_beat must be ${BOX.minMmPerBeat} to ${BOX.maxMmPerBeat}, got ${mm}` });
  const last = new Map();
  let end = 0;
  for (const h of [...strip.holes].sort((a, b) => a.beat - b.beat)) {
    const tooth = toothOf(h.note);
    end = Math.max(end, h.beat * mm);
    if (tooth < 0) { problems.push({ kind: 'no-tooth', beat: h.beat, note: h.note, text: `beat ${h.beat}: ${h.note} is not on the box` }); continue; }
    const at = h.beat * mm;
    if (last.has(tooth)) {
      const gap = round(at - last.get(tooth));
      if (gap < BOX.repeatMm - 1e-6)
        problems.push({ kind: 'jam', beat: h.beat, note: h.note, text: `beat ${h.beat}: ${h.note} repeats after ${gap} mm, needs ${BOX.repeatMm} mm` });
    }
    last.set(tooth, at);
  }
  const length = round(BOX.leadMm + end + BOX.repeatMm);
  if (length > BOX.stripMm) problems.push({ kind: 'too-long', text: `strip is ${length} mm, the paper is ${BOX.stripMm} mm` });
  if (!strip.holes.length) problems.push({ kind: 'empty', text: 'no holes punched' });
  return { ok: problems.length === 0, length, problems };
}

// How much of the tune is left. One shift for the whole tune, octaves free:
// a note counts as kept when a hole with its pitch class sits on its beat.
export function kept(tune, strip) {
  let best = { shift: 0, kept: 0 };
  const at = new Map();
  for (const h of strip.holes) {
    const m = toMidi(h.note); if (m === null) continue;
    const k = round(h.beat); if (!at.has(k)) at.set(k, new Set());
    at.get(k).add(((m % 12) + 12) % 12);
  }
  for (let shift = -6; shift <= 5; shift++) {
    let n = 0;
    for (const x of tune.notes) if (at.get(round(x.beat))?.has((((toMidi(x.note) + shift) % 12) + 12) % 12)) n++;
    if (n > best.kept) best = { shift, kept: n };
  }
  return { ...best, of: tune.notes.length, share: tune.notes.length ? best.kept / tune.notes.length : 0 };
}

// The bar, written down before the first run: it plays, and four notes in five survive.
export const BAR = 0.8;
export function grade(tune, strip) {
  const report = inspect(strip), k = kept(tune, strip);
  return { good: report.ok && k.share >= BAR, playable: report.ok, problems: report.problems, length: report.length, ...k };
}
