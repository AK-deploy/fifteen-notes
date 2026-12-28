import test from 'node:test';
import assert from 'node:assert/strict';
import { inspect, kept, grade, toMidi, toName, TEETH } from '../agent/box.mjs';
import { TUNES, tune } from '../tunes/tunes.mjs';
import { keyTable, tools, prepare } from '../agent/versions/fixed.mjs';
import { traceToStrip } from '../trace/strip.mjs';

test('fifteen white-key teeth', () => { assert.equal(TEETH.length, 15); assert.ok(TEETH.every((m) => !toName(m).includes('#'))); assert.equal(toMidi('C4'), 60); assert.equal(toMidi('Bb4'), 70); });
test('a note repeated within 8 mm jams, at 8 mm it plays', () => {
  assert.equal(inspect({ mmPerBeat: 7, holes: [{ beat: 0, note: 'C4' }, { beat: 1, note: 'C4' }] }).problems[0].kind, 'jam');
  assert.ok(inspect({ mmPerBeat: 8, holes: [{ beat: 0, note: 'C4' }, { beat: 1, note: 'C4' }] }).ok);
});
test('sharps have no tooth, and the paper ends', () => {
  assert.equal(inspect({ mmPerBeat: 8, holes: [{ beat: 0, note: 'C#4' }] }).problems[0].kind, 'no-tooth');
  assert.equal(inspect({ mmPerBeat: 8, holes: [{ beat: 80, note: 'C4' }] }).problems[0].kind, 'too-long');
});
test('kept ignores key and octave, not wrong notes', () => {
  const t = { notes: [{ beat: 0, note: 'D4' }, { beat: 1, note: 'E4' }] };
  assert.equal(kept(t, { holes: [{ beat: 0, note: 'C5' }, { beat: 1, note: 'D4' }] }).share, 1);
  assert.equal(kept(t, { holes: [{ beat: 0, note: 'C5' }, { beat: 1, note: 'F4' }] }).share, .5);
});
test('every tune reads, starts at beat 0 and stays in order', () => {
  assert.equal(TUNES.length, 16);
  for (const t of TUNES) { assert.equal(t.notes[0].beat, 0); t.notes.forEach((n, i) => { assert.ok(toMidi(n.note) !== null); if (i) assert.ok(n.beat > t.notes[i - 1].beat); }); }
});
test('Auld Lang Syne opens C F F F A', () => assert.deepEqual(tune('auld-lang-syne').notes.slice(0, 5).map((n) => n.note), ['C4', 'F4', 'F4', 'F4', 'A4']));
test('finish refuses a strip that jams', () => {
  const state = { tune: tune('auld-lang-syne') }; prepare(state);
  const t = tools(state);
  assert.throws(() => t.finish.run({}), /not yet/);
  const left = t.change_notes.run({ changes: [] }).cannot_play;
  assert.deepEqual(left[0].use, ['F5']);
  assert.equal(t.change_notes.run({ changes: left.map((p) => ({ beat: p.beat, note: p.use[0] })) }).ok, true);
  assert.ok(t.finish.run({}).handed_over);
});
test('key table never offers paper that is too long', () => { for (const t of TUNES) for (const r of keyTable(t).slice(0, 6)) assert.ok(inspect({ mmPerBeat: r.mm_per_beat, holes: t.notes }).length <= 480, t.id); });
test('one second of trace is one millimetre of card', () => {
  const s = traceToStrip([{ id: 'r', op: 'gen_ai.invoke_agent', start: 100, end: 190 }, { id: 'a', op: 'gen_ai.chat', start: 100, end: 184, input: 2100, finish: 'length' }]);
  assert.equal(s.mm, 90); assert.equal(s.holes.filter((h) => h.mm === 0).length, 3); assert.equal(s.holes.filter((h) => h.mm === 84).length, 2);
});
test('grade needs both: it plays and it is still the tune', () => { const t = tune('twinkle'); assert.ok(grade(t, { mmPerBeat: 8, holes: t.notes }).good); assert.ok(!grade(t, { mmPerBeat: 8, holes: t.notes.slice(0, 20) }).good); });

test('the third version leaves notes that already play alone', async () => {
  const v = await import('../agent/versions/fixed-again.mjs');
  const fits = { tune: tune('frere-jacques') }; v.prepare(fits);
  assert.deepEqual(Object.keys(v.tools(fits)), ['finish']);
  const state = { tune: tune('auld-lang-syne') }; v.prepare(state);
  const before = JSON.stringify(state.strip.holes[0]);
  assert.deepEqual(v.tools(state).change_notes.run({ changes: [{ beat: state.strip.holes[0].beat, note: 'B5' }] }).left_alone, [state.strip.holes[0].beat]);
  assert.equal(JSON.stringify(state.strip.holes[0]), before);
});

test('the prompt never names a tool that is not offered', async () => {
  const v = await import('../agent/versions/final.mjs');
  for (const t of TUNES) {
    const state = { tune: t }; v.prepare(state);
    const offered = Object.keys(v.tools(state)), said = v.system(state);
    for (const n of ['change_notes', 'finish', 'arrange', 'read_tune', 'punch_strip', 'check_strip']) if (said.includes(n)) assert.ok(offered.includes(n), `${t.id}: ${n}`);
  }
});
