// The version after reading the traces. What changed, and what the traces showed:
//   the tune comes already punched in its best key   it punched Twinkle from memory, and it wrote every
//                                                    note out again on each punch
//   every problem arrives with the teeth that work   it moved a repeated F to G, not to the other F
//   the check answers every change                   it punched three times in a row without looking
//   finish refuses a strip that jams                 nothing stopped it handing over a wrong strip
//   no hidden thinking                               runs ended mid-thought at 4,096 tokens
import { BOX, TEETH, inspect, toMidi, toName, toothOf } from '../box.mjs';

export const name = 'fixed';
export const maxSteps = 12;
export const request = { reasoning_effort: 'none' };

export const system = `You arrange tunes for a small hand-cranked music box that plays a strip of punched card.
The tune is already punched in the key that fits best. Some notes still cannot play. For each one, pick a tooth from its list, the one that keeps the melody closest, and send them all in one change_notes call.
When the answer says ok, call finish.`;

const fold = (m) => { while (m < TEETH[0]) m += 12; while (m > TEETH.at(-1)) m -= 12; return m; };
const holesFor = (tune, shift) => tune.notes.map((n) => ({ beat: n.beat, note: toName(fold(toMidi(n.note) + shift)) }));

// Which key and spacing fit best is arithmetic. Code tries all of them before the first model call.
export function keyTable(tune) {
  const rows = [];
  for (let shift = -6; shift <= 5; shift++) for (const mm of [6, 7, 8, 10, 12, 14, 16]) {
    const r = inspect({ mmPerBeat: mm, holes: holesFor(tune, shift) });
    if (r.problems.some((p) => p.kind === 'too-long')) continue;
    rows.push({ key_shift: shift, mm_per_beat: mm, no_tooth: r.problems.filter((p) => p.kind === 'no-tooth').length, too_soon: r.problems.filter((p) => p.kind === 'jam').length });
  }
  return rows.sort((a, b) => (a.no_tooth * 2 + a.too_soon) - (b.no_tooth * 2 + b.too_soon) || a.mm_per_beat - b.mm_per_beat || Math.abs(a.key_shift) - Math.abs(b.key_shift));
}

// The teeth that would play at this beat without jamming a neighbour.
function options(strip, p) {
  const free = (note) => strip.holes.every((h) => h.beat === p.beat || h.note !== note || Math.abs(h.beat - p.beat) * strip.mmPerBeat >= BOX.repeatMm);
  const m = toMidi(p.note), letter = p.note.replace(/[#b\d-]/g, '');
  const list = p.kind === 'jam' ? BOX.notes.filter((n) => n.startsWith(letter) && n !== p.note && free(n)) : [];
  if (!list.length) list.push(...[...BOX.notes].filter((n) => n !== p.note && free(n)).sort((a, b) => Math.abs(toMidi(a) - m) - Math.abs(toMidi(b) - m)).slice(0, 2));
  return list;
}
const show = (strip) => {
  const r = inspect(strip);
  if (r.ok) return { ok: true, length_mm: r.length };
  return { ok: false, cannot_play: r.problems.filter((p) => p.note).map((p) => ({ beat: p.beat, note: p.note, why: p.kind === 'jam' ? 'too soon' : 'no tooth', use: options(strip, p) })) };
};

export function prepare(state) {
  const best = keyTable(state.tune)[0];
  state.strip = { mmPerBeat: best.mm_per_beat, holes: holesFor(state.tune, best.key_shift) };
}
export const ask = (tune, state) => `Put "${tune.title}" on the box.\n${JSON.stringify(show(state.strip))}`;

export function tools(state) {
  return {
    change_notes: {
      description: 'Move single notes to another tooth. Answers with whatever still cannot play.',
      parameters: { type: 'object', properties: { changes: { type: 'array', items: { type: 'object', properties: { beat: { type: 'number' }, note: { type: 'string', enum: BOX.notes } }, required: ['beat', 'note'] } } }, required: ['changes'] },
      run: ({ changes }) => {
        const missed = [];
        for (const c of changes || []) { const h = state.strip.holes.find((x) => Math.abs(x.beat - Number(c.beat)) < 0.01); if (h && toothOf(c.note) >= 0) h.note = String(c.note); else missed.push(c.beat); }
        return { ...show(state.strip), ...(missed.length ? { no_note_at: missed } : {}) };
      },
    },
    finish: {
      description: 'Hand over the strip. Only works when the answer said ok.',
      parameters: { type: 'object', properties: { note_to_player: { type: 'string', description: 'One short line for the person turning the crank.' } }, required: [] },
      run: ({ note_to_player }) => {
        const r = inspect(state.strip);
        if (!r.ok) throw new Error(`not yet: ${r.problems[0].text}`);
        state.done = true; state.message = note_to_player || ''; return { handed_over: true };
      },
    },
  };
}
