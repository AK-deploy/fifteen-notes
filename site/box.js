// Drawing and sound for the music box. No state of its own: the page and the
// film both call these with a position on the paper.
(() => {
  const NOTES = ['C4','D4','E4','F4','G4','A4','B4','C5','D5','E5','F5','G5','A5','B5','C6'];
  const SEMI = [0,2,4,5,7,9,11,12,14,16,17,19,21,23,24];
  const CARD_MM = 41, EDGE = 6.5, PITCH = 2, LEAD = 16;
  const C = { mat:'#1c6b57', deep:'#0f4537', card:'#f6ecd2', card2:'#e9dcb8', ink:'#2b2620', print:'#b9a679', red:'#d9442f', steel:'#cfd4d7', steel2:'#8b949b', dark:'#3b4247', yellow:'#f2c230' };

  let ctx = null, out = null;
  function audio() {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      out = ctx.createDynamicsCompressor(); out.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function pluck(tooth, when = 0, gain = 0.22) {
    const a = audio(), t = a.currentTime + when, f = 523.25 * 2 ** (SEMI[tooth] / 12);
    for (const [ratio, amp, decay] of [[1, 1, 1.9], [2.01, .16, .9], [5.4, .13, .28], [9.1, .05, .08]]) {
      const o = a.createOscillator(), g = a.createGain();
      o.frequency.value = f * ratio; if (f * ratio > 18000) continue;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain * amp, t + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
      o.connect(g).connect(out); o.start(t); o.stop(t + decay + .02);
    }
  }

  const yOf = (tooth) => EDGE + (14 - tooth) * PITCH;
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };

  // pos: mm of paper that has gone past the comb. rings: Map tooth -> seconds since plucked
  function draw(g, W, H, strip, pos, rings = new Map(), turn = 0, opt = {}) {
    const k = opt.scale || Math.min(H / 62, 9), cx = opt.cx ?? W * .5, top = opt.top ?? (H - CARD_MM * k) / 2;
    const X = (mm) => cx + (mm - pos) * k, Y = (mm) => top + mm * k;
    g.clearRect(0, 0, W, H);
    const x0 = X(-LEAD), x1 = X(strip.length);
    // card
    g.save();
    g.shadowColor = 'rgba(0,0,0,.38)'; g.shadowBlur = 2.2 * k; g.shadowOffsetY = 1.1 * k;
    g.fillStyle = C.card; rr(g, x0, Y(0), x1 - x0, CARD_MM * k, .8 * k); g.fill();
    g.restore();
    g.save(); rr(g, x0, Y(0), x1 - x0, CARD_MM * k, .8 * k); g.clip();
    // printed lines
    g.strokeStyle = C.print; g.lineWidth = Math.max(1, .13 * k);
    for (let i = 0; i < 15; i++) { g.globalAlpha = i % 7 === 0 ? .9 : .5; g.beginPath(); g.moveTo(Math.max(x0, 0), Y(yOf(i))); g.lineTo(Math.min(x1, W), Y(yOf(i))); g.stroke(); }
    const every = strip.grid || 8;
    for (let mm = 0, n = 0; mm <= strip.length; mm += every, n++) { const x = X(mm); if (x < -20 || x > W + 20) continue; g.globalAlpha = n % 4 === 0 ? .75 : .32; g.beginPath(); g.moveTo(x, Y(EDGE)); g.lineTo(x, Y(CARD_MM - EDGE)); g.stroke(); }
    g.globalAlpha = 1;
    // names at the head of the card
    g.fillStyle = C.ink; g.textBaseline = 'middle'; g.textAlign = 'center';
    g.font = `500 ${1.9 * k}px "DM Mono", monospace`;
    for (let i = 0; i < 15; i++) g.fillText('CDEFGAB'[i % 7], X(-LEAD + 3), Y(yOf(i)));
    // words printed in the margins
    g.textAlign = 'left'; g.font = `500 ${2.35 * k}px "DM Mono", monospace`;
    for (const l of strip.labels || []) { const x = X(l.mm); if (x < -260 || x > W + 40) continue; g.fillStyle = l.bad ? C.red : C.ink; g.fillText(l.text, x - .9 * k, Y(l.low ? CARD_MM - 3 : 3.1)); }
    if (strip.title) { g.save(); g.translate(X(-LEAD + 8), Y(CARD_MM / 2)); g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.font = `400 ${2.7 * k}px "Bowlby One", sans-serif`; g.fillStyle = C.red; g.fillText(strip.title, 0, 0, 30 * k); g.restore(); }
    // quiet marks between holes (model writing)
    for (const w of strip.waits || []) { const a = X(w.from) + 1.6 * k, b = X(w.to) - 1.6 * k; if (b < 0 || a > W || b <= a) continue; g.strokeStyle = C.print; g.globalAlpha = .8; g.setLineDash([.5 * k, 1.2 * k]); g.lineWidth = .35 * k; g.beginPath(); g.moveTo(a, Y(CARD_MM - 3)); g.lineTo(b, Y(CARD_MM - 3)); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
    // holes
    for (const h of strip.holes) {
      const x = X(h.mm); if (x < -20 || x > W + 20) continue;
      const y = Y(yOf(h.tooth)), r = .92 * k;
      if (h.dead) { g.strokeStyle = C.red; g.lineWidth = .35 * k; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); continue; }
      g.fillStyle = C.deep; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      g.save(); g.clip(); g.fillStyle = C.mat; g.beginPath(); g.arc(x + .22 * k, y + .32 * k, r, 0, 7); g.fill(); g.restore();
    }
    g.restore();
    // the movement: base, comb, bridge, crank
    const by = Y(-7), bh = (CARD_MM + 14) * k;
    g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 2.4 * k; g.shadowOffsetY = 1.2 * k;
    let m = g.createLinearGradient(0, by, 0, by + bh); m.addColorStop(0, '#e4e8ea'); m.addColorStop(.5, C.steel); m.addColorStop(1, '#a9b1b6');
    g.fillStyle = m; rr(g, cx - 2.6 * k, by, 5.2 * k, bh, 1.2 * k); g.fill(); g.restore();
    g.fillStyle = 'rgba(20,28,32,.9)'; rr(g, cx - .55 * k, Y(EDGE - 2), 1.1 * k, (CARD_MM - 2 * EDGE + 4) * k, .5 * k); g.fill();
    for (const y of [Y(-4.2), Y(CARD_MM + 4.2)]) { g.fillStyle = C.steel2; g.beginPath(); g.arc(cx, y, 1.25 * k, 0, 7); g.fill(); g.strokeStyle = C.dark; g.lineWidth = .3 * k; g.beginPath(); g.moveTo(cx - .8 * k, y - .4 * k); g.lineTo(cx + .8 * k, y + .4 * k); g.stroke(); }
    for (let i = 0; i < 15; i++) {
      const y = Y(yOf(i)), age = rings.get(i), len = (12.5 - i * .42) * k, on = age !== undefined && age < 1.4;
      const wob = on ? Math.sin(age * 70) * .55 * k * Math.exp(-age * 3.4) : 0;
      const tx = cx + 2.6 * k;
      g.strokeStyle = on ? mix('#ffffff', C.yellow, Math.exp(-age * 2)) : '#eef1f2'; g.lineWidth = 1.35 * k; g.lineCap = 'round';
      g.save(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = .6 * k; g.shadowOffsetY = .4 * k;
      g.beginPath(); g.moveTo(tx, y + wob); g.quadraticCurveTo(tx + len * .5, y + wob * .4, tx + len, y); g.stroke(); g.restore();
    }
    g.save(); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 1.6 * k; g.shadowOffsetY = .8 * k;
    g.fillStyle = m; g.beginPath(); g.moveTo(cx + 9 * k, Y(EDGE - 2.4)); g.lineTo(cx + 19 * k, Y(EDGE - 2.4)); g.lineTo(cx + 19 * k, Y(CARD_MM - EDGE + 2.4)); g.lineTo(cx + 14.6 * k, Y(CARD_MM - EDGE + 2.4)); g.closePath(); g.fill(); g.restore();
    for (const y of [Y(EDGE + 3), Y(CARD_MM / 2), Y(CARD_MM - EDGE - 3)]) { g.fillStyle = C.steel2; g.beginPath(); g.arc(cx + 16.8 * k, y, 1 * k, 0, 7); g.fill(); g.strokeStyle = C.dark; g.lineWidth = .28 * k; g.beginPath(); g.moveTo(cx + 16.1 * k, y); g.lineTo(cx + 17.5 * k, y); g.stroke(); }
    // crank, seen from the side: it turns over the top of the bridge
    const hy = Y(-4.2), a = turn, ax = cx + Math.cos(a) * 8.5 * k, ay = hy + Math.sin(a) * 8.5 * k * .55;
    g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 1.6 * k; g.shadowOffsetY = 1 * k;
    g.strokeStyle = '#b9c1c6'; g.lineWidth = 1.5 * k; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx, hy); g.lineTo(ax, ay); g.stroke();
    g.fillStyle = C.red; g.beginPath(); g.arc(ax, ay, 2.5 * k, 0, 7); g.fill(); g.restore();
    g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(ax - .7 * k, ay - .8 * k, .8 * k, 0, 7); g.fill();
    return { k, cx, top };
  }
  function mix(a, b, t) { const p = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)); const A = p(a), B = p(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join()})`; }
  window.Box = { NOTES, LEAD, draw, pluck, audio };
})();
