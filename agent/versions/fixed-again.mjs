// The version after reading the second round of traces.
//   a note that already plays cannot be moved    on tunes that fitted as they were, it moved good notes anyway
//   a strip with nothing wrong only offers finish    on Twinkle it asked for changes nine times, then never handed over
import * as before from './fixed.mjs';
import { inspect } from '../box.mjs';

export const name = 'fixed-again';
export const { maxSteps, request, system, keyTable, prepare, ask } = before;

export function tools(state) {
  const { change_notes, finish } = before.tools(state);
  if (inspect(state.strip).ok) return { finish };
  return {
    change_notes: {
      ...change_notes,
      run: ({ changes }) => {
        const stuck = new Set(inspect(state.strip).problems.map((p) => p.beat));
        const leave = (changes || []).filter((c) => !stuck.has(Number(c.beat)));
        const answer = change_notes.run({ changes: (changes || []).filter((c) => stuck.has(Number(c.beat))) });
        return { ...answer, ...(leave.length ? { left_alone: leave.map((c) => c.beat) } : {}) };
      },
    },
    finish,
  };
}
