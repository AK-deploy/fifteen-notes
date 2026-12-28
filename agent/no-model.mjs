// The same bar with no model at all: code picks key and spacing, then always takes the first tooth on the list.
//   node agent/no-model.mjs
import { TUNES } from '../tunes/tunes.mjs';
import { grade } from './box.mjs';
import * as v from './versions/fixed.mjs';

let good = 0;
for (const tune of TUNES) {
  const state = { tune }; v.prepare(state);
  const { change_notes } = v.tools(state);
  let r = change_notes.run({ changes: [] });
  for (let round = 0; !r.ok && round < 8; round++) r = change_notes.run({ changes: r.cannot_play.map((p) => ({ beat: p.beat, note: p.use[0] })) });
  const g = grade(tune, state.strip); if (g.good) good++;
  console.log(`${g.good ? 'GOOD' : ' -- '} ${tune.id.padEnd(17)} kept ${(g.share * 100).toFixed(0)}%`);
}
console.log(`${good} of ${TUNES.length} good`);
