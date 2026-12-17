// Scroll By Scroll render engine: Galatians-style night palette, word-timed captions.
const W = 720, H = 1280;
const C = {
  skyTop: '#0d1e33', skyMid: '#0a1626', skyBot: '#04080f',
  ink: '#060b13', rim: 'rgba(150,200,240,0.35)',
  text: '#eef3f8', hi: '#a6d9f2', dim: 0.22,
};
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ease = x => { x = clamp(x); return x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; };
const ramp = (t, a, b) => clamp((t - a) / (b - a));
const fadeWin = (t, a, b, f = 0.5) => Math.min(ramp(t, a - f, a), 1 - ramp(t, b, b + f));

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const STARS = (() => { const r = rng(7); return Array.from({ length: 160 }, () => ({ x: r() * W, y: r() * H, s: r() * 1.4 + 0.3, p: r() * 6.28, sp: 0.5 + r() * 1.5 })); })();

function sky(ctx, t, o = {}) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, o.top || C.skyTop); g.addColorStop(0.55, o.mid || C.skyMid); g.addColorStop(1, C.skyBot);
  ctx.fillStyle = g; ctx.fillRect(-W, -H, W * 3, H * 3);
  stars(ctx, t, o.starAlpha ?? 1, o.starMaxY ?? H);
}
function stars(ctx, t, a = 1, maxY = H, drift = 0) {
  for (const s of STARS) {
    if (s.y > maxY) continue;
    const tw = 0.45 + 0.55 * Math.sin(t * s.sp + s.p);
    ctx.fillStyle = `rgba(220,235,255,${a * tw * 0.8})`;
    ctx.beginPath(); ctx.arc((s.x + drift * t * s.s) % W, s.y, s.s, 0, 6.28); ctx.fill();
  }
}
function glow(ctx, x, y, r, color, a) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color.replace('A', a)); g.addColorStop(1, color.replace('A', 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.28); ctx.fill();
}
function moon(ctx, x, y, r, a = 1) {
  glow(ctx, x, y, r * 6, 'rgba(120,175,230,A)', 0.35 * a);
  glow(ctx, x, y, r * 2.2, 'rgba(190,225,255,A)', 0.5 * a);
  const g = ctx.createRadialGradient(x - r * .3, y - r * .3, 0, x, y, r);
  g.addColorStop(0, `rgba(240,248,255,${a})`); g.addColorStop(1, `rgba(185,220,250,${a})`);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.28); ctx.fill();
}
function fog(ctx, t, y0, y1, a = 0.25, speed = 6) {
  for (let i = 0; i < 7; i++) {
    const y = y0 + (y1 - y0) * (i / 6), x = ((i * 233 + t * speed * (1 + i % 3 * .4)) % (W + 600)) - 300;
    ctx.save(); ctx.translate(x, y); ctx.scale(3.2, 1);
    glow(ctx, 0, 0, 110, 'rgba(120,160,205,A)', a * 0.35); ctx.restore();
  }
}
// Robed silhouette (Galatians style): feet at (x,y), height h.
function figure(ctx, x, y, h, o = {}) {
  const w = h * 0.34, hr = h * 0.11, lean = o.lean || 0;
  ctx.save(); ctx.translate(x, y); ctx.rotate(lean);
  ctx.fillStyle = o.fill || C.ink;
  ctx.beginPath();
  ctx.moveTo(-w / 2, 0); ctx.lineTo(-w * 0.36, -h * 0.72);
  ctx.quadraticCurveTo(-w * 0.34, -h * 0.84, 0, -h * 0.85);
  ctx.quadraticCurveTo(w * 0.34, -h * 0.84, w * 0.36, -h * 0.72);
  ctx.lineTo(w / 2, 0); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -h * 0.85 - hr * 0.8 + (o.headDrop || 0), hr, 0, 6.28); ctx.fill();
  if (o.arm) { ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = h * 0.06; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(o.arm * w * 0.2, -h * 0.68); ctx.lineTo(o.arm * w * 1.25, -h * 0.74); ctx.stroke(); }
  if (o.rim) { ctx.strokeStyle = `rgba(170,215,250,${o.rim})`; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(w / 2, 0); ctx.lineTo(w * 0.36, -h * 0.72); ctx.quadraticCurveTo(w * 0.34, -h * 0.84, 0, -h * 0.85); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -h * 0.85 - hr * 0.8 + (o.headDrop || 0), hr, -1.6, 0.6); ctx.stroke(); }
  ctx.restore();
}
function cypress(ctx, x, y, h) { ctx.fillStyle = C.ink; ctx.beginPath(); ctx.moveTo(x, y - h);
  ctx.quadraticCurveTo(x + h * .14, y - h * .4, x + h * .06, y); ctx.lineTo(x - h * .06, y); ctx.quadraticCurveTo(x - h * .14, y - h * .4, x, y - h); ctx.fill(); }
function roundTree(ctx, x, y, h) { ctx.fillStyle = C.ink; ctx.fillRect(x - 3, y - h * .55, 6, h * .55);
  for (const [dx, dy, r] of [[0, -.72, .26], [-.22, -.6, .2], [.22, -.6, .2]]) { ctx.beginPath(); ctx.ellipse(x + dx * h, y + dy * h, r * h * 1.2, r * h * .8, 0, 0, 6.28); ctx.fill(); } }
function vignette(ctx, a = 0.7) {
  const g = ctx.createRadialGradient(W / 2, H * .45, H * .25, W / 2, H * .45, H * .8);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${a})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}

// ---------- text ----------
// Segment: {text:'Have you *ever* felt', start, end, words?:[t...]} ; *word* = italic highlight
function parseSeg(seg) {
  if (seg._w) return seg._w;
  const toks = seg.text.split(/\s+/).filter(Boolean).map(s => {
    const hi = /^\*.*\*[.,?!:;]*$/.test(s); return { s: s.replace(/\*/g, ''), hi };
  });
  const n = toks.length, span = seg.end - seg.start;
  toks.forEach((k, i) => k.t = seg.words ? seg.words[i] : seg.start + span * i / n);
  return (seg._w = toks);
}
function fontFor(k, size) { return k.hi ? `italic ${C.capW || 600} ${size}px "Cormorant Garamond"` : `${C.capW || 500} ${size}px "Cormorant Garamond"`; }
function layout(ctx, toks, size, maxW) {
  const lines = [[]]; let lw = 0; ctx.font = fontFor({}, size); const sp = ctx.measureText(' ').width;
  for (const k of toks) { ctx.font = fontFor(k, size); k.w = ctx.measureText(k.s).width;
    if (lw + k.w > maxW && lines.at(-1).length) { lines.push([]); lw = 0; }
    lines.at(-1).push(k); lw += k.w + sp; }
  return { lines, sp };
}
function caption(ctx, seg, t, cy, o = {}) {
  const size = (o.size || 46) * (C.capScale || 1), lh = size * 1.2, toks = parseSeg(seg);
  const a = o.alpha ?? fadeWin(t, seg.start - 0.15, seg.hold ?? seg.end + 0.6, 0.3);
  if (a <= 0) return;
  const { lines, sp } = layout(ctx, toks, size, (o.maxW || 560) * (C.capScale ? 1.12 : 1));
  let y = cy - (lines.length - 1) * lh / 2;
  ctx.save(); ctx.textBaseline = 'middle'; ctx.shadowColor = 'rgba(0,0,0,0.85)'; ctx.shadowBlur = 14;
  for (const ln of lines) {
    const tw = ln.reduce((s, k) => s + k.w, 0) + sp * (ln.length - 1); let x = W / 2 - tw / 2;
    for (const k of ln) {
      const r = ramp(t, k.t - 0.05, k.t + 0.25), wa = C.dim + (1 - C.dim) * r;
      ctx.globalAlpha = a * wa; ctx.font = fontFor(k, size); ctx.fillStyle = k.hi ? (C.capHi || C.hi) : C.text;
      const yy = y + (C.dim < 1 ? (1 - r) * 4 : 0);
      if (C.capStroke) { ctx.save(); ctx.shadowBlur = 0; ctx.lineWidth = C.capStroke; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.strokeText(k.s, x, yy); ctx.restore(); }
      ctx.fillText(k.s, x, yy); x += k.w + sp;
    }
    y += lh;
  }
  ctx.restore();
}
function spaced(ctx, txt, x, y, size, o = {}) {
  ctx.save(); ctx.font = `${o.weight || 600} ${size}px Cinzel`; ctx.letterSpacing = `${o.ls ?? size * 0.28}px`;
  ctx.textAlign = o.align || 'center'; ctx.textBaseline = 'middle'; ctx.globalAlpha = o.a ?? 1;
  if (o.glow) { ctx.shadowColor = o.glow; ctx.shadowBlur = o.blur || 24; }
  ctx.fillStyle = o.color || C.text; ctx.fillText(txt, x, y); ctx.restore();
}
function ornament(ctx, y, a = 1, w = 120) {
  ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = 'rgba(166,217,242,0.55)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(W / 2 - w, y); ctx.lineTo(W / 2 - 12, y); ctx.moveTo(W / 2 + 12, y); ctx.lineTo(W / 2 + w, y); ctx.stroke();
  ctx.fillStyle = C.hi; ctx.translate(W / 2, y); ctx.rotate(Math.PI / 4); ctx.fillRect(-3, -3, 6, 6); ctx.restore();
}
function cornerLabel(ctx, book, part, a = 1) {
  spaced(ctx, book, 44, 112, 21, { align: 'left', a: 0.95 * a, color: C.hi, glow: 'rgba(0,0,0,0.9)', blur: 8, ls: 4 });
  spaced(ctx, part, 44, 140, 13, { align: 'left', a: 0.9 * a, weight: 500, ls: 3, glow: 'rgba(0,0,0,0.9)', blur: 8 });
}

// ---------- compositing ----------
const layers = [0, 1].map(() => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; });
function drawScenes(ctx, t, scenes) {
  let li = 0;
  for (const s of scenes) {
    const a = fadeWin(t, s.start, s.end, s.fade ?? 0.6);
    if (a <= 0) continue;
    const lc = layers[li++ % 2], lx = lc.getContext('2d');
    lx.setTransform(1, 0, 0, 1, 0, 0); lx.clearRect(0, 0, W, H); lx.globalAlpha = 1;
    s.draw(lx, t, t - s.start);
    ctx.globalAlpha = a; ctx.drawImage(lc, 0, 0); ctx.globalAlpha = 1;
  }
}
