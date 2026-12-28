// The first version, kept as it was on the night. Four plain tools:
// read the tune, punch a strip, check it, finish.
import { BOX, inspect } from '../box.mjs';

export const name = 'first';
export const maxSteps = 16;

export const system = `You arrange tunes for a small hand-cranked music box that plays a strip of punched card.

The box has only these 15 notes: ${BOX.notes.join(' ')}. There are no sharps and no flats.
The strip is ${BOX.stripMm} mm long. You choose how many mm of paper one beat takes (${BOX.minMmPerBeat} to ${BOX.maxMmPerBeat}).
The same note cannot be played twice within ${BOX.repeatMm} mm of paper, because the tooth needs time to reset.

You may move the tune to another key, move single notes to another octave, or change a note that does not fit. Keep the tune recognisable and keep every beat position.
Read the tune, punch a strip, check it, and fix what the check finds. When the check passes, call finish.`;

export function tools(state) {
  return {
    read_tune: {
      description: 'Read the melody. Returns every note with its beat.',
      parameters: { type: 'object', properties: {}, required: [] },
      run: () => ({ title: state.tune.title, beats: state.tune.beats, notes: state.tune.notes.map((n) => ({ beat: n.beat, note: n.note })) }),
    },
    punch_strip: {
      description: 'Punch a new strip. Replaces the strip punched before.',
      parameters: {
        type: 'object',
        properties: {
          mm_per_beat: { type: 'number' },
          holes: { type: 'array', items: { type: 'object', properties: { beat: { type: 'number' }, note: { type: 'string' } }, required: ['beat', 'note'] } },
        },
        required: ['mm_per_beat', 'holes'],
      },
      run: ({ mm_per_beat, holes }) => {
        state.strip = { mmPerBeat: Number(mm_per_beat), holes: holes.map((h) => ({ beat: Number(h.beat), note: String(h.note) })) };
        return { punched: holes.length };
      },
    },
    check_strip: {
      description: 'Check the strip that was punched last.',
      parameters: { type: 'object', properties: {}, required: [] },
      run: () => {
        const r = inspect(state.strip);
        return { ok: r.ok, length_mm: r.length, problems: r.problems.map((p) => p.text) };
      },
    },
    finish: {
      description: 'Hand over the strip.',
      parameters: { type: 'object', properties: { note_to_player: { type: 'string' } }, required: [] },
      run: ({ note_to_player }) => { state.done = true; state.message = note_to_player || ''; return { handed_over: true }; },
    },
  };
}
