// Ephesians trailer (full cut and under-15s cut). Needs TL, CUT ('full'|'short').
const S = TL.segs, DUR = TL.total + (CUT === 'full' ? 2.0 : 1.6);
const at = (i, k) => parseSeg(S[i])[k].t;
const IMGS = Object.fromEntries(['phone', 'paulw', 'hand', 'pitch', 'stain', 'treadmill', 'road', 'roots', 'stone', 'clock', 'armour'].map(k => [k, `img/tr_${k}.png`]));
const FL = [ // the 8 parts, each flashed on its word
  ['pitch', 'CHOSEN', 1], ['stain', 'FORGIVEN', 2], ['treadmill', 'SAVED BY GRACE', 3], ['road', 'BROUGHT NEAR', 4],
  ['roots', 'LOVED BEYOND MEASURE', 5], ['stone', 'FORGIVE', 6], ['clock', 'USE YOUR TIME', 7], ['armour', 'STAND', 8]];
const L = CUT === 'full' ? { hook: 0, end: 6 } : { hook: 0, end: 1 };
// flash start times
const FT = CUT === 'full'
  ? [at(4, 10), at(4, 11), at(4, 12), at(4, 15), at(4, 18), at(5, 3), at(5, 6), at(5, 12)]
  : FL.map((f, k) => S[0].end + 0.3 + k * 0.55);
const endStart = S[L.end].start - 0.25;
FT.push(endStart + 0.1);

const SCENES = [];
const add = (start, end, fade, draw) => SCENES.push({ start, end, fade, draw });
// 1. hook on the young man (already moving)
add(-1, CUT === 'full' ? S[1].start - 0.1 : FT[0], 0.35, (c, t, lt) => { photo(c, 'phone', t, { z0: 1.2, z1: 1.04, dur: 6, fy0: .4, fy1: .45 }); dust(c, t, 0.4); });
if (CUT === 'full') {
  add(S[1].start - 0.25, S[2].start - 0.1, 0.4, (c, t, lt) => { photo(c, 'paulw', lt, { z0: 1.22, z1: 1.06, dur: 5, fy0: .4, fy1: .5 }); lamp(c, t, F.paulw[0] * W, F.paulw[1] * H, 340); dust(c, t, 0.4); });
  add(S[2].start - 0.25, S[3].start - 0.1, 0.4, (c, t, lt) => { photo(c, 'hand', lt, { z0: 1.05, z1: 1.2, dur: 5, fx1: F.hand[0], fy1: F.hand[1] }); lamp(c, t, F.hand[2] * W, F.hand[3] * H, 340); dust(c, t, 0.5); });
  add(S[3].start - 0.25, at(4, 10), 0.4, (c, t, lt) => { photo(c, 'paulw', lt, { z0: 1.0, z1: 1.14, dur: 7, fy0: .5, fy1: .42, dark: 0.15 }); lamp(c, t, F.paulw[0] * W, F.paulw[1] * H, 340); dust(c, t, 0.4); });
}
FL.forEach(([img], k) => add(FT[k], FT[k + 1], 0.04, (c, t, lt) => {
  const map = photo(c, img, lt, img === 'armour' ? { z0: 1.1, z1: 1.0, dur: 1.6, fy0: .3, fy1: .3 } : { z0: 1.28, z1: 1.08, dur: 1.6 }); dust(c, t, 0.6);
  if (img === 'armour') armourOfLight(c, map, lt);
  const fl = 1 - ramp(lt, 0, 0.18); if (fl > 0) { c.fillStyle = `rgba(255,235,190,${0.55 * fl})`; c.fillRect(0, 0, W, H); } }));
// end card
add(endStart, DUR + 1, 0.4, (c, t, lt) => {
  c.fillStyle = '#07090d'; c.fillRect(0, 0, W, H); glow(c, W / 2, 560, 620, GOLD, 0.14); dust(c, t, 0.6);
  const a = ease(ramp(lt, 0.05, 0.7));
  spaced(c, 'SCROLL BY SCROLL', W / 2, 450, 18, { a, ls: 6 });
  const pop = 1 + 0.06 * (1 - ease(ramp(lt, 0, 0.6)));
  c.save(); c.translate(W / 2, 525); c.scale(pop, pop); c.translate(-W / 2, -525);
  spaced(c, 'EPHESIANS', W / 2, 525, 72, { a, color: C.hi, glow: 'rgba(243,199,110,0.85)', blur: 32, ls: 9 }); c.restore();
  c.save(); c.globalAlpha = a; c.font = 'italic 500 36px "Cormorant Garamond"'; c.textAlign = 'center'; c.fillStyle = C.text;
  c.fillText('Who You Are in Christ', W / 2, 600); c.restore();
  ornament(c, 650, a * 0.8);
  spaced(c, '8 PARTS · STARTS 26 DECEMBER', W / 2, 690, 16, { a: a * 0.9, weight: 500, ls: 4 });
});

// golden armour made of light, drawn over the young man (image pixel coords of tr_armour.png)
function armourOfLight(c, map, lt) {
  const P = pts => pts.map(([x, y]) => map(x, y));
  const Q = (cmds) => { c.beginPath(); for (const [k, ...v] of cmds) { const p = []; for (let i = 0; i < v.length; i += 2) p.push(...map(v[i], v[i + 1]));
    if (k === 'M') c.moveTo(...p); else if (k === 'L') c.lineTo(...p); else if (k === 'Q') c.quadraticCurveTo(...p); } };
  const shapes = [
    [['M', 218, 112], ['Q', 225, 8, 305, 6], ['Q', 385, 8, 392, 112]],                                   // helmet dome
    [['M', 218, 112], ['L', 228, 200]], [['M', 392, 112], ['L', 382, 200]],                               // cheek guards
    [['M', 305, 6], ['Q', 300, -40, 250, -60]],                                                           // crest
    [['M', 196, 318], ['Q', 270, 286, 300, 330], ['Q', 350, 300, 395, 330], ['Q', 450, 290, 512, 322],     // neckline + shoulders
     ['Q', 520, 520, 478, 640], ['Q', 450, 740, 352, 772], ['Q', 254, 740, 228, 640], ['Q', 188, 520, 196, 318]], // breastplate
    [['M', 352, 340], ['L', 352, 760]],                                                                   // centre ridge
    [['M', 236, 806], ['Q', 362, 828, 490, 806]],                                                         // belt
  ];
  const a = ease(ramp(lt, 0.05, 0.35)) * (0.85 + 0.15 * Math.sin(lt * 12));
  c.save(); c.globalCompositeOperation = 'screen'; c.lineJoin = 'round'; c.lineCap = 'round';
  Q(shapes[4]); c.fillStyle = `rgba(255,205,120,${0.16 * a})`; c.shadowColor = 'rgba(255,200,100,0.8)'; c.shadowBlur = 40; c.fill();
  Q(shapes[0]); c.fill();
  for (const pass of [[16, 0.18, 34], [3, 0.65, 14]]) {
    c.lineWidth = pass[0]; c.strokeStyle = `rgba(255,214,130,${a * pass[1]})`; c.shadowColor = 'rgba(255,200,100,0.9)'; c.shadowBlur = pass[2];
    for (const sh of shapes) { Q(sh); c.stroke(); }
  }
  c.restore();
}

function render(t) {
  const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.filter = 'none'; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  drawScenes(ctx, t, SCENES);
  const inEnd = t > endStart;
  if (!inEnd) { band(ctx, 0, 520, 0.55, true); band(ctx, 820, H, 0.75); vignette(ctx, 0.5); }
  // hook, heavy text from frame one
  const ha = 1 - ramp(t, S[0].end + 0.3, S[0].end + 0.6);
  if (ha > 0) hook(ctx, [[['DO'], ['YOU'], ['KNOW']], [['WHO', true], ['YOU', true], ['ARE?', true]]], t, 330, 96, ha);
  // keyword on each flash, with its part number
  FL.forEach(([, word, n], k) => {
    const a = fadeWin(t, FT[k], FT[k + 1] - 0.02, 0.04); if (a <= 0) return;
    spaced(ctx, `PART ${n}`, W / 2, 250, 18, { a, color: C.hi, weight: 600, ls: 6, glow: 'rgba(0,0,0,0.9)', blur: 10 });
    const fresh = 1 + 0.08 * (1 - ease(ramp(t, FT[k], FT[k] + 0.25)));
    ctx.save(); ctx.translate(W / 2, 318); ctx.scale(fresh, fresh); ctx.translate(-W / 2, -318);
    hook(ctx, [word.split(' ').map(w => [w, true])], 99, 318, 68, a); ctx.restore();
  });
  S.forEach((s, i) => { if (i === L.end) return;
    caption(ctx, s, t, 1000, { alpha: fadeWin(t, s.start - 0.1, CUT === 'short' && i === 0 ? FT[0] - 0.05 : (S[i + 1] ? S[i + 1].start : DUR) - 0.3, CUT === 'short' && i === 0 ? 0.05 : 0.25) }); });
  caption(ctx, S[L.end], t, 1000, { size: 42, alpha: fadeWin(t, S[L.end].start - 0.1, DUR + 1, 0.25) });
  cornerLabel(ctx, 'EPHESIANS', 'NEW SERIES', 1 - ramp(t, endStart - 0.1, endStart + 0.2));
}
window.READY = loadImages(IMGS);
