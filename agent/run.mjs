// node agent/run.mjs first auld-lang-syne            one tune
// node agent/run.mjs first work|held|all  [label]    a whole set, one after another
import * as Sentry from '@sentry/node';
import { mkdirSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { TUNES, tune } from '../tunes/tunes.mjs';
import { arrange } from './arranger.mjs';

const [versionName = 'first', which = 'auld-lang-syne', label = versionName] = process.argv.slice(2);
const version = await import(`./versions/${versionName}.mjs`);
const model = process.env.MODEL || 'gemma4:e4b';
const list = which === 'all' ? TUNES : ['work', 'held'].includes(which) ? TUNES.filter((t) => t.set === which) : which.split(',').map(tune);
const quiet = list.length > 1;
mkdirSync(`runs/${label}`, { recursive: true });

let good = 0;
for (const t of list) {
  const r = await Sentry.withIsolationScope(() => arrange({
    version, tune: t, model, conversation: `${label}-${t.id}-${randomUUID().slice(0, 8)}`,
    onStep: quiet ? undefined : ({ step, reply, usage, finish }) => {
      const calls = (reply.tool_calls || []).map((c) => `${c.function.name}(${c.function.arguments.slice(0, 160)})`).join(' + ');
      console.log(`${step}  in ${usage?.prompt_tokens} out ${usage?.completion_tokens}  ${finish}  ${calls || JSON.stringify((reply.content || '').slice(0, 200))}`);
    },
  }).catch((e) => ({ tune: t.id, version: version.name, model, stop: `error: ${e.message}`, usage: {}, grade: { good: false, share: 0, problems: [] } })));
  if (r.grade.good) good++;
  writeFileSync(`runs/${label}/${t.id}.json`, JSON.stringify(r, null, 1));
  console.log(`${r.grade.good ? 'GOOD' : ' -- '} ${t.id.padEnd(17)} kept ${(r.grade.share * 100).toFixed(0).padStart(3)}%  problems ${String(r.grade.problems.length).padStart(2)}  calls ${r.usage.calls}  in ${r.usage.input}  out ${r.usage.output}  ${r.seconds?.toFixed(0)}s  ${r.stop}  ${r.traceId}`);
}
console.log(`${good} of ${list.length} good`);
await Sentry.flush(10_000);
