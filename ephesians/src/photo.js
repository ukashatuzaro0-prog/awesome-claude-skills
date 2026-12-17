// Photo-style additions for the Ephesians series: gold accent, graded stills with motion, dust, rays, lamp flicker.
C.hi = '#f3c76e';
// subtitles: bigger, solid white, whole line at once, dark outline for bright pictures
Object.assign(C, { text: '#ffffff', capHi: '#ffffff', dim: 1, capW: 700, capScale: 1.2, capStroke: 5 });
const GOLD = 'rgba(243,199,110,A)';
const IMG = {};
function loadImages(map) {
  return Promise.all(Object.entries(map).map(([k, src]) => new Promise((res, rej) => {
    const im = new Image(); im.onload = () => { IMG[k] = im; res(); }; im.onerror = rej; im.src = src; })));
}
// Still photo with camera move. Starts mid-move (fast) and eases out, so frame 1 is already moving.
function photo(ctx, key, lt, o = {}) {
  const im = IMG[key], dur = o.dur || 8, u = clamp(lt / dur), p = 1 - Math.pow(1 - u, 2.2);
  const z = (o.z0 ?? 1.18) + ((o.z1 ?? 1.04) - (o.z0 ?? 1.18)) * p;
  const fx = (o.fx0 ?? .5) + ((o.fx1 ?? .5) - (o.fx0 ?? .5)) * p, fy = (o.fy0 ?? .5) + ((o.fy1 ?? .5) - (o.fy0 ?? .5)) * p;
  const s = Math.max(W / im.width, H / im.height) * z, dw = im.width * s, dh = im.height * s;
  const x = clamp(W / 2 - fx * dw, W - dw, 0), y = clamp(H / 2 - fy * dh, H - dh, 0);
  ctx.save(); ctx.filter = `contrast(1.08) saturate(1.04) sepia(0.12) brightness(${o.bright ?? 0.96})${o.blur ? ` blur(${o.blur}px)` : ''}`;
  ctx.drawImage(im, x, y, dw, dh); ctx.restore();
  ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = 'rgba(255,186,105,0.35)'; ctx.fillRect(0, 0, W, H); ctx.restore();
  if (o.dark) { ctx.fillStyle = `rgba(4,6,10,${o.dark})`; ctx.fillRect(0, 0, W, H); }
  return (px, py) => [x + px / im.width * dw, y + py / im.height * dh]; // image pixel -> screen
}
const DUST = (() => { const r = rng(11); return Array.from({ length: 70 }, () => ({ x: r() * W, y: r() * H, s: 0.8 + r() * 2.4, v: 4 + r() * 12, p: r() * 6.28, d: r() - .5 })); })();
function dust(ctx, t, a = 1, box = [0, 0, W, H]) {
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  for (const d of DUST) {
    const x = box[0] + ((d.x + d.d * 20 * t + Math.sin(t * .7 + d.p) * 8) % box[2] + box[2]) % box[2];
    const y = box[1] + ((d.y - d.v * t) % box[3] + box[3]) % box[3];
    const tw = 0.5 + 0.5 * Math.sin(t * 2 + d.p);
    glow(ctx, x, y, d.s * 3, GOLD, 0.55 * a * tw);
  }
  ctx.restore();
}
function rays(ctx, t, sx, sy, a = 1, spread = 0.5, len = 1500) {
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  for (let k = 0; k < 7; k++) {
    const ang = Math.PI / 2 + (k - 3) * spread / 6 + Math.sin(t * .4 + k) * 0.03, w = 0.025 + 0.02 * Math.sin(k * 3.1);
    const g = ctx.createLinearGradient(sx, sy, sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
    const al = a * (0.10 + 0.06 * Math.sin(t * 1.3 + k * 2));
    g.addColorStop(0, `rgba(255,225,160,${al})`); g.addColorStop(1, 'rgba(255,225,160,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(sx, sy);
    ctx.lineTo(sx + Math.cos(ang - w) * len, sy + Math.sin(ang - w) * len); ctx.lineTo(sx + Math.cos(ang + w) * len, sy + Math.sin(ang + w) * len); ctx.fill();
  }
  ctx.restore();
}
function flicker(t) { return 0.75 + 0.12 * Math.sin(t * 9.1) + 0.08 * Math.sin(t * 23.7 + 1) + 0.05 * Math.sin(t * 41.3 + 2); }
function lamp(ctx, t, x, y, r = 380, a = 1) {
  ctx.save(); ctx.globalCompositeOperation = 'screen'; glow(ctx, x, y, r * (0.95 + 0.05 * flicker(t)), 'rgba(255,160,70,A)', 0.45 * a * flicker(t)); ctx.restore();
}
function band(ctx, y0, y1, a = 0.6, up = false) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(up ? 1 : 0, 'rgba(0,0,0,0)'); g.addColorStop(up ? 0 : 1, `rgba(0,0,0,${a})`);
  ctx.fillStyle = g; ctx.fillRect(0, y0, W, y1 - y0);
}
// Heavy hook text: lines = [[word, gold?], ...] per line
function hook(ctx, lines, t, cy, size, a = 1) {
  const pop = 1 + 0.05 * (1 - ease(ramp(t, 0, 0.5)));
  ctx.save(); ctx.translate(W / 2, cy); ctx.scale(pop, pop); ctx.globalAlpha = a;
  ctx.font = `900 ${size}px Montserrat`; ctx.textBaseline = 'middle'; ctx.letterSpacing = '1px';
  const widest = Math.max(...lines.map(ln => ctx.measureText(ln.map(([w]) => w).join(' ')).width));
  if (widest > 620) { size = size * 620 / widest; ctx.font = `900 ${size}px Montserrat`; }
  const lh = size * 1.05; let y = -(lines.length - 1) * lh / 2;
  for (const ln of lines) {
    const sp = ctx.measureText(' ').width, ws = ln.map(([w]) => ctx.measureText(w).width);
    let x = -(ws.reduce((s, v) => s + v, 0) + sp * (ln.length - 1)) / 2;
    ln.forEach(([w, gold], i) => {
      ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 3;
      ctx.fillStyle = gold ? C.hi : '#ffffff'; ctx.fillText(w, x, y); x += ws[i] + sp; });
    y += lh;
  }
  ctx.restore();
}

// Corner label with the channel logo (replaces the plain label)
function cornerLabel(ctx, book, part, a = 1) {
  if (a <= 0) return;
  const lg = IMG.logo;
  if (lg) { const w = 54, h = w * lg.height / lg.width; ctx.save(); ctx.globalAlpha = a; ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 10; ctx.drawImage(lg, 40, 124 - h / 2, w, h); ctx.restore(); }
  spaced(ctx, book, 106, 114, 21, { align: 'left', a: 0.95 * a, color: C.hi, glow: 'rgba(0,0,0,0.9)', blur: 8, ls: 4 });
  spaced(ctx, part, 106, 140, 13, { align: 'left', a: 0.9 * a, weight: 500, ls: 3, glow: 'rgba(0,0,0,0.9)', blur: 8 });
}
// One end card: logo + series title, then (from followAt) the big follow line.
function endCard(c, t, lt, o) {
  c.fillStyle = '#07090d'; c.fillRect(0, 0, W, H); glow(c, W / 2, 560, 620, GOLD, 0.14); dust(c, t, 0.6);
  const a = ease(ramp(lt, 0.0, 0.45)), f = o.followAt == null ? 0 : ease(ramp(t, o.followAt, o.followAt + 0.3));
  const lg = IMG.logo;
  if (lg) { const w = 230 - 60 * f, h = w * lg.height / lg.width, y = 330 - 90 * f;
    c.save(); c.globalAlpha = a; c.shadowColor = 'rgba(243,199,110,0.5)'; c.shadowBlur = 30; c.drawImage(lg, W / 2 - w / 2, y - h / 2, w, h); c.restore(); }
  const ta = a * (1 - f);
  if (ta > 0) {
    spaced(c, 'SCROLL BY SCROLL', W / 2, 480, 18, { a: ta, ls: 6 });
    spaced(c, 'EPHESIANS', W / 2, 550, 72, { a: ta, color: C.hi, glow: 'rgba(243,199,110,0.85)', blur: 32, ls: 9 });
    c.save(); c.globalAlpha = ta; c.font = 'italic 600 38px "Cormorant Garamond"'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText('Who You Are in Christ', W / 2, 625); c.restore();
    ornament(c, 672, ta * 0.8);
    if (o.line) spaced(c, o.line, W / 2, 712, 17, { a: ta * 0.95, weight: 600, ls: 4 });
  }
  if (f > 0) {
    spaced(c, 'EPHESIANS', W / 2, 360, 26, { a: f, color: C.hi, ls: 7 });
    const pop = 1 + 0.06 * (1 - f);
    c.save(); c.translate(W / 2, 560); c.scale(pop, pop); c.translate(-W / 2, -560);
    hook(c, o.follow, 99, 560, 92, f); c.restore();
    if (o.sub) spaced(c, o.sub, W / 2, 730, 17, { a: f * 0.95, weight: 600, ls: 4, color: C.hi });
  }
}
