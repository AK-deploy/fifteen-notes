// Merge a JSON of traces from stdin into runs/traces.json
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
const old = existsSync('runs/traces.json') ? JSON.parse(readFileSync('runs/traces.json', 'utf8')) : {};
const add = JSON.parse(readFileSync(0, 'utf8'));
for (const [k, v] of Object.entries(add)) if (v.length > 1) old[k] = v;
writeFileSync('runs/traces.json', JSON.stringify(old));
console.log(Object.keys(old).length, 'traces');
