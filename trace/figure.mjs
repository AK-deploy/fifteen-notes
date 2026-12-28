// Draws trace strips to one scale, one above the other: node trace/figure.mjs <out.png> <tune:version> ...
import { createRequire } from 'node:module';
const { chromium } = createRequire(process.env.PLAYWRIGHT || import.meta.url)('playwright-core');
const [out, ...list] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: process.env.CHROME }); const p = await b.newPage({ viewport: { width: 2000, height: 340 * list.length + 40 } });
await p.goto(process.env.PAGE || 'http://localhost:4815/'); await p.waitForTimeout(600);
await p.evaluate((list) => {
  const strips = list.map((x) => { const [id, take] = x.split(':'); return DATA.tunes.find((t) => t.id === id).takes[take].trace; });
  const k = Math.min(1900 / Math.max(...strips.map((s) => s.length + 16)), 7);
  document.body.innerHTML = ''; document.body.style.background = '#1c6b57';
  for (const s of strips) { const c = document.createElement('canvas'); c.width = 2000; c.height = 340; c.style.display = 'block'; document.body.append(c); Box.draw(c.getContext('2d'), 2000, 340, s, -16 - (50 + 600) / k, new Map(), 0, { scale: k, cx: -600, top: (340 - 41 * k) / 2 + 10 }); }
}, list);
await p.screenshot({ path: out }); await b.close();
