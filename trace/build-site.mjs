// Joins the runs with the traces read back from Sentry and writes site/data.js.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { TUNES } from '../tunes/tunes.mjs';
import { grade, toothOf, BOX } from '../agent/box.mjs';
import { traceToStrip } from './strip.mjs';

const read = (p) => (existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : null);
const all = read('runs/traces.json') || {};
const n = (x) => x.toLocaleString('en-US');
const WORDS = { read_tune: 'read', punch_strip: 'punch', check_strip: 'check', arrange: 'arrange', change_notes: 'change notes', finish: 'finish' };

export function spansOf(id) {
  return (all[id] || []).map(([sid, op, tool, start, end, input, output, , finish, status]) => ({
    id: sid, op: `gen_ai.${op}`, tool, start, end, input, output, finish: finish ? JSON.parse(finish)[0] : null, failed: op === 'execute_tool' && status !== 'ok',
  })).sort((a, b) => a.start - b.start);
}

function tuneSide(t, run) {
  const g = grade(t, run.strip), mm = run.strip.mmPerBeat, last = new Map();
  const holes = run.strip.holes.map((h) => ({ mm: +(h.beat * mm).toFixed(2), tooth: toothOf(h.note) })).sort((a, b) => a.mm - b.mm);
  for (const h of holes) { if (h.tooth < 0) continue; if (last.has(h.tooth) && h.mm - last.get(h.tooth) < BOX.repeatMm - 1e-6) h.dead = true; last.set(h.tooth, h.mm); if (h.mm + BOX.leadMm > BOX.stripMm) h.dead = true; }
  const none = !holes.length;
  return { grid: mm, length: Math.min(BOX.stripMm, Math.max(0, ...holes.map((h) => h.mm)) + 24) , title: t.title, holes: holes.filter((h) => h.tooth >= 0),
    say: none ? 'Nothing punched' : g.good ? `${g.kept} of ${g.of} notes kept. It plays.` : g.playable ? `${g.kept} of ${g.of} notes kept` : `${g.kept} of ${g.of} notes kept. It jams.` };
}
function traceSide(t, run) {
  const spans = spansOf(run.traceId); if (!spans.length) return null;
  const s = traceToStrip(spans), root = spans.find((x) => x.op === 'gen_ai.invoke_agent');
  const at = (sec) => +(sec - root.start).toFixed(1);
  const chats = spans.filter((x) => x.op === 'gen_ai.chat'), tools = spans.filter((x) => x.op === 'gen_ai.execute_tool');
  const labels = [];
  const wide = (text) => text.length * 1.42 + 1.6; // mm a printed word takes up
  let free = -99;
  for (const c of chats) { const mm = at(c.start), text = `${Math.round(c.end - c.start)} s`; if (mm < free) continue; labels.push({ mm, low: true, text }); free = mm + wide(text); }
  for (const c of chats) if (c.finish === 'length') labels.push({ mm: at(c.end), text: 'cut off', bad: true });
  free = -99;
  for (const x of tools) { const mm = at(x.start) + (x.tool === 'finish' && !x.failed ? 2 : 0), text = WORDS[x.tool] || x.tool; if (mm < free) continue; labels.push({ mm, text, bad: x.failed }); free = mm + wide(text); }
  const tok = run.usage.input + run.usage.output;
  return { grid: 10, length: Math.max(60, s.mm + 24), title: `${t.title}: trace`, holes: s.holes.map((h) => ({ mm: h.mm, tooth: toothOf(h.note), id: h.span })), labels,
    waits: chats.map((c) => ({ from: at(c.start) + 7, to: at(c.end) })), say: `${Math.round(root.end - root.start)} s, ${n(tok)} tokens${run.stop === 'finished' ? '' : ', nothing handed over'}` };
}
const tunes = [];
for (const t of TUNES) {
  const takes = {};
  for (const v of ['first', 'final']) { const run = read(`runs/${v}/${t.id}.json`); if (!run?.strip) continue; const trace = traceSide(t, run); if (!trace) { console.log('no trace yet', v, t.id); continue; } takes[v] = { tune: tuneSide(t, run), trace }; }
  if (takes.final || takes.first) tunes.push({ id: t.id, title: t.title, bpm: t.bpm, takes });
}
writeFileSync('site/data.js', `window.DATA = ${JSON.stringify({ tunes })};\n`);
console.log(tunes.map((t) => `${t.id}: ${Object.keys(t.takes)}`).join('\n'));
