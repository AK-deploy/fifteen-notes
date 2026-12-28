(() => {
  const { NOTES, LEAD, draw, pluck, audio } = window.Box, DATA = window.DATA;
  const $ = (id) => document.getElementById(id), view = $('view'), g = view.getContext('2d');
  const s = { tune: DATA.tunes[0].id, side: 'tune', take: DATA.tunes[0].takes.final ? 'final' : 'first', pos: -3, run: false, turn: 0.6 };
  const rings = new Map(); let W = 0, H = 0, last = 0, drag = null, scale = 8;

  const tune = () => DATA.tunes.find((t) => t.id === s.tune);
  const strip = () => tune().takes[s.take][s.side];
  const speed = () => (s.side === 'trace' ? 11 : tune().bpm * strip().grid / 60);

  function size() {
    const d = Math.min(devicePixelRatio || 1, 2), w = view.clientWidth || innerWidth, h = Math.max(300, Math.min(innerHeight * .56, w * .62, 560));
    view.style.height = h + 'px'; view.width = w * d; view.height = h * d; W = view.width; H = view.height;
  }
  function advance(mm) {
    const from = s.pos, st = strip(); s.pos = Math.max(-LEAD + 2, Math.min(st.length, from + mm));
    if (s.pos > from) for (const h of st.holes) if (h.mm > from && h.mm <= s.pos && !h.dead) { pluck(h.tooth, 0, s.side === 'trace' ? .2 : .24); rings.set(h.tooth, 0); }
    s.turn += (s.pos - from) * .16;
    if (s.pos >= st.length) stop();
  }
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    for (const [k, v] of rings) v > 2 ? rings.delete(k) : rings.set(k, v + dt);
    if (s.run) advance(speed() * dt);
    const o = draw(g, W, H, strip(), s.pos, rings, s.turn, { cx: W * (W > H * 1.6 ? .42 : .3), scale: Math.min(H / 62, 9 * Math.min(devicePixelRatio || 1, 2)) }); scale = o.k;
    requestAnimationFrame(frame);
  }
  function stop() { s.run = false; paint(); }
  function start() { audio(); if (s.pos >= strip().length - 1) s.pos = -3; s.run = true; paint(); }
  function paint() {
    $('crank').textContent = s.run ? 'Stop' : 'Crank';
    for (const k of ['tune', 'trace']) $('side-' + k).setAttribute('aria-pressed', s.side === k);
    for (const k of ['first', 'final']) $('take-' + k).setAttribute('aria-pressed', s.take === k);
    for (const b of $('tunes').children) b.setAttribute('aria-pressed', b.dataset.id === s.tune);
    for (const k of ['first', 'final']) $('take-' + k).disabled = !tune().takes[k];
    $('say').textContent = strip().say;
  }
  function set(patch) { const was = s.run; Object.assign(s, patch, { pos: -3 }); if (!tune().takes[s.take]) s.take = Object.keys(tune().takes)[0]; paint(); if (was) start(); }

  for (const t of DATA.tunes) { const b = document.createElement('button'); b.textContent = t.title; b.dataset.id = t.id; b.onclick = () => set({ tune: t.id }); $('tunes').append(b); }
  $('side-tune').onclick = () => set({ side: 'tune' }); $('side-trace').onclick = () => set({ side: 'trace' });
  $('take-first').onclick = () => set({ take: 'first' }); $('take-final').onclick = () => set({ take: 'final' });
  $('crank').onclick = () => (s.run ? stop() : start());
  addEventListener('keydown', (e) => { if (e.code === 'Space' && e.target.tagName !== 'BUTTON') { e.preventDefault(); $('crank').click(); } });
  view.addEventListener('pointerdown', (e) => { audio(); drag = e.clientX; stop(); view.setPointerCapture(e.pointerId); });
  view.addEventListener('pointermove', (e) => { if (drag === null) return; const d = Math.min(devicePixelRatio || 1, 2); advance((drag - e.clientX) * d / scale); drag = e.clientX; });
  view.addEventListener('pointerup', () => { drag = null; }); view.addEventListener('pointercancel', () => { drag = null; });
  addEventListener('resize', size); size(); paint(); document.fonts?.ready.then(paint); requestAnimationFrame(frame);
  window.__app = { s, set, start, stop };
})();
