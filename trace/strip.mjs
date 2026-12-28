// A Sentry trace, punched as a music-box strip.
//
//   1 mm of paper  = 1 second of the run
//   a low chord    = the model starts to read; one more note per 1,000 input tokens
//   silence        = the model is writing
//   a high note    = a tool call; every tool has its own tooth
//   two neighbours = something failed (a tool error, or a reply cut off)
//   the last chord = the agent finished; if there is none, it never did
export const TOOTH = { read_tune: 'D5', read: 'D5', check_strip: 'E5', punch_strip: 'G5', arrange: 'G5', change_notes: 'A5', finish: 'C5' };
const LOW = ['C4', 'E4', 'G4', 'A4', 'B4'];

export function traceToStrip(spans) {
  const root = spans.find((s) => s.op === 'gen_ai.invoke_agent');
  const t0 = root.start;
  const holes = [];
  const put = (sec, note, span) => holes.push({ mm: Math.round((sec - t0) * 10) / 10, note, span });
  for (const s of spans) {
    if (s.op === 'gen_ai.chat') {
      const n = Math.min(LOW.length, 1 + Math.floor((s.input || 0) / 1000));
      LOW.slice(0, n).forEach((note) => put(s.start, note, s.id));
      if (s.finish === 'length') { put(s.end, 'B5', s.id); put(s.end, 'C6', s.id); }
    }
    if (s.op === 'gen_ai.execute_tool') {
      if (s.tool === 'finish' && !s.failed) ['C5', 'E5', 'G5', 'C6'].forEach((note) => put(s.start + 2, note, s.id));
      else {
        put(s.start, TOOTH[s.tool] || 'F5', s.id);
        if (s.failed) put(s.start, 'F5', s.id);
      }
    }
  }
  holes.sort((a, b) => a.mm - b.mm);
  return { mm: Math.round((root.end - t0) * 10) / 10, holes };
}
