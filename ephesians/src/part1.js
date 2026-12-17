// Ephesians Part 1: Chosen before you were born (Eph 1:3-4, NIV)
const DUR = 31;
const SEG = {
  hook:  { text: 'Have you ever felt like *nobody* *picked* you?', start: 0.05, end: 2.6 },
  verse: { text: 'For he *chose* us in him before the *creation* of the world to be *holy* and *blameless* in his sight.', start: 3.1, end: 11.0, hold: 12.0 },
  s1:    { text: 'Before your parents met, before the world was made, God already *chose* *you.*', start: 12.4, end: 16.4 },
  s2:    { text: 'Not because you were the *best.*', start: 16.8, end: 18.3, hold: 18.4 },
  s3:    { text: 'Because he *wanted* *you.*', start: 18.5, end: 19.7 },
  s4:    { text: 'People may *pass* *you* *over.*', start: 20.4, end: 21.8, hold: 21.9 },
  s5:    { text: 'God *never* *did.*', start: 22.0, end: 23.0 },
  e1:    { text: 'If you needed this today, type *AMEN.*', start: 24.0, end: 26.2, hold: 26.5 },
  e2:    { text: 'Follow for Part 2 *tomorrow.*', start: 26.9, end: 28.4, hold: 31 },
};
const TEAM = [[455, 800, 128, 0], [495, 806, 134, 0], [540, 798, 124, 1], [585, 808, 130, 0], [628, 800, 126, 0], [520, 830, 140, 0], [600, 834, 138, 0]];

function pitch(ctx, t, o) {
  // o: zoom, beam, teamA, teamShift
  ctx.save();
  const fx = 170, fy = 900, z = o.zoom;
  ctx.translate(fx, fy); ctx.scale(z, z); ctx.translate(-fx, -fy);
  sky(ctx, t, { starMaxY: 690 });
  moon(ctx, 585, 540, 40, 1 - o.beam * 0.4);
  // tree line
  const hz = 690;
  for (const [x, h] of [[40, 150], [75, 110], [300, 60], [345, 80], [690, 170]]) cypress(ctx, x, hz, h);
  roundTree(ctx, 640, hz, 120); roundTree(ctx, 250, hz, 70);
  // ground
  let g = ctx.createLinearGradient(0, hz, 0, H); g.addColorStop(0, '#0f1d2d'); g.addColorStop(1, '#03070c');
  ctx.fillStyle = g; ctx.fillRect(-200, hz, W + 400, H);
  glow(ctx, 560, hz + 10, 300, 'rgba(120,170,220,A)', 0.12);
  // pitch lines in perspective
  ctx.strokeStyle = 'rgba(160,200,235,0.22)'; ctx.lineWidth = 1.6;
  const P = (u, v) => { const y = hz + 14 + (v * v) * 560, half = 240 + v * 640; return [W / 2 + (u - .5) * 2 * half, y]; };
  const line = pts => { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(...p) : ctx.moveTo(...p)); ctx.stroke(); };
  line([P(0, 0), P(1, 0), P(1, 1), P(0, 1), P(0, 0)]);
  line([P(0, .55), P(1, .55)]);
  { const [cx, cy] = P(.5, .55); ctx.beginPath(); ctx.ellipse(cx, cy, 120, 26, 0, 0, 6.28); ctx.stroke(); }
  line([P(.38, 0), P(.38, .08), P(.62, .08), P(.62, 0)]);
  // far goal
  ctx.strokeStyle = 'rgba(210,230,250,0.45)'; ctx.lineWidth = 2.5; line([[W / 2 - 38, hz + 14], [W / 2 - 38, hz - 14], [W / 2 + 38, hz - 14], [W / 2 + 38, hz + 14]]);
  fog(ctx, t, hz - 20, hz + 140, 0.5, 8);
  // the team, being picked
  ctx.save(); ctx.globalAlpha = o.teamA; ctx.translate(o.teamShift, 0);
  TEAM.forEach(([x, y, h, arm], i) => figure(ctx, x, y + Math.sin(t * 2 + i) * 1.2, h, { arm: arm ? -1 : 0, rim: 0.25 }));
  ctx.restore();
  // beam of light on the one left out
  if (o.beam > 0) {
    const b = o.beam;
    const cg = ctx.createLinearGradient(0, -200, 0, fy);
    cg.addColorStop(0, `rgba(200,230,255,${0.0})`); cg.addColorStop(0.6, `rgba(190,225,255,${0.16 * b})`); cg.addColorStop(1, `rgba(220,240,255,${0.32 * b})`);
    ctx.fillStyle = cg; ctx.beginPath(); ctx.moveTo(fx - 30, -200); ctx.lineTo(fx + 30, -200); ctx.lineTo(fx + 120, fy + 10); ctx.lineTo(fx - 120, fy + 10); ctx.fill();
    ctx.save(); ctx.translate(fx, fy); ctx.scale(1, 0.22); glow(ctx, 0, 0, 170, 'rgba(210,235,255,A)', 0.6 * b); ctx.restore();
    glow(ctx, fx, fy - 90, 200, 'rgba(170,215,250,A)', 0.35 * b);
  }
  // the lone figure, at the edge
  figure(ctx, fx, fy, 175, { headDrop: 6 * (1 - o.beam), lean: 0.02 * (1 - o.beam), rim: 0.3 + 0.6 * o.beam });
  fog(ctx, t * 1.3, fy - 10, fy + 160, 0.3, 5);
  ctx.restore();
  vignette(ctx, 0.75);
}

function cosmos(ctx, t, lt) {
  ctx.fillStyle = '#03060c'; ctx.fillRect(0, 0, W, H);
  glow(ctx, 360, 780, 700, 'rgba(40,80,130,A)', 0.35);
  // slowly turning starfield
  ctx.save(); ctx.translate(W / 2, 900); ctx.rotate(t * 0.01); ctx.translate(-W / 2, -900);
  for (let i = 0; i < 2; i++) { ctx.save(); ctx.translate(i * 37, i * 53 - 60); stars(ctx, t + i, 0.9); ctx.restore(); }
  ctx.restore();
  // a world being formed: light gathers into a sphere
  const grow = ease(ramp(lt, 0.5, 8)), r = 8 + grow * 60;
  glow(ctx, 360, 780, r * 5, 'rgba(110,170,230,A)', 0.4);
  for (let k = 0; k < 14; k++) {
    const ang = k / 14 * 6.28 + t * 0.15, len = r * (1.8 + 0.4 * Math.sin(t + k));
    ctx.strokeStyle = `rgba(170,215,250,${0.18 * (1 - grow * 0.5)})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(360 + Math.cos(ang) * r * 1.1, 780 + Math.sin(ang) * r * 1.1); ctx.lineTo(360 + Math.cos(ang) * len, 780 + Math.sin(ang) * len); ctx.stroke();
  }
  const g = ctx.createRadialGradient(340, 760, 0, 360, 780, r);
  g.addColorStop(0, 'rgba(235,245,255,1)'); g.addColorStop(0.7, 'rgba(150,200,240,1)'); g.addColorStop(1, 'rgba(60,110,170,1)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(360, 780, r, 0, 6.28); ctx.fill();
  fog(ctx, t, 1000, 1250, 0.35, 10);
  vignette(ctx, 0.6);
}

function amen(ctx, t, lt) {
  sky(ctx, t, { top: '#08121f', mid: '#060d17' });
  const rise = ease(ramp(lt, 0, 3));
  glow(ctx, W / 2, H + 100 - rise * 300, 700, 'rgba(110,170,230,A)', 0.4);
  for (let k = 0; k < 18; k++) { // rays
    const ang = -Math.PI / 2 + (k - 8.5) * 0.12;
    ctx.strokeStyle = `rgba(190,225,255,${0.06 * rise})`; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(W / 2, H + 40); ctx.lineTo(W / 2 + Math.cos(ang) * 1500, H + 40 + Math.sin(ang) * 1500); ctx.stroke();
  }
  fog(ctx, t, 900, 1250, 0.4, 8);
  const amenT = parseSeg(SEG.e1).at(-1).t, a = ease(ramp(t, amenT - 0.1, amenT + 0.5));
  spaced(ctx, 'AMEN', W / 2, 560, 120, { a, glow: 'rgba(140,200,250,0.9)', blur: 40, ls: 18 });
  vignette(ctx, 0.6);
}

function endCard(ctx, t, lt) {
  sky(ctx, t, { top: '#07101c', mid: '#050b14', starAlpha: 0.8 });
  fog(ctx, t, 1000, 1250, 0.3, 6);
  const a = ease(ramp(lt, 0.2, 1.2));
  spaced(ctx, 'SCROLL BY SCROLL', W / 2, 520, 18, { a, ls: 6 });
  spaced(ctx, 'EPHESIANS', W / 2, 590, 64, { a, color: C.hi, glow: 'rgba(120,190,245,0.9)', blur: 30, ls: 8 });
  ctx.save(); ctx.globalAlpha = a; ctx.font = 'italic 500 34px "Cormorant Garamond"'; ctx.textAlign = 'center'; ctx.fillStyle = C.text;
  ctx.fillText('Who You Are in Christ', W / 2, 660);
  ctx.globalAlpha = a * 0.55; ctx.font = 'italic 500 22px "Cormorant Garamond"';
  ctx.fillText('One chapter at a time. One truth at a time.', W / 2, 710); ctx.fillText('Closer to Christ.', W / 2, 738); ctx.restore();
  ornament(ctx, 790, a * 0.8);
  spaced(ctx, 'PART 2 · FORGIVEN IN FULL', W / 2, 830, 15, { a: a * 0.85, weight: 500, ls: 4 });
}

const SCENES = [
  { start: -1, end: 3.2, fade: 0.6, draw: (c, t) => pitch(c, t, { zoom: 1 + 0.10 * ease(t / 6), beam: 0, teamA: 1, teamShift: 0 }) },
  { start: 3.0, end: 14.6, fade: 0.7, draw: (c, t, lt) => cosmos(c, t, lt) },
  { start: 14.4, end: 23.6, fade: 0.7, draw: (c, t) => pitch(c, t, {
      zoom: 1.08 + 0.12 * ease(ramp(t, 14.4, 23.5)),
      beam: ease(ramp(t, 15.0, 16.6)) * (0.7 + 0.3 * ease(ramp(t, 22.0, 22.8))),
      teamA: 1 - ease(ramp(t, 20.6, 22.4)) * 0.85, teamShift: ease(ramp(t, 20.4, 22.6)) * 120 }) },
  { start: 23.6, end: 26.6, fade: 0.5, draw: (c, t, lt) => amen(c, t, lt) },
  { start: 26.6, end: DUR + 1, fade: 0.5, draw: (c, t, lt) => endCard(c, t, lt) },
];

function render(t) {
  const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  drawScenes(ctx, t, SCENES);
  // hook: big words on screen from the very first frame
  const hookA = 1 - ramp(t, 2.9, 3.4);
  if (hookA > 0) {
    const pop = 1 + 0.03 * (1 - ease(ramp(t, 0, 0.6)));
    ctx.save(); ctx.translate(W / 2, 330); ctx.scale(pop, pop); ctx.translate(-W / 2, -330);
    spaced(ctx, 'NOBODY', W / 2, 290, 78, { a: hookA, glow: 'rgba(120,190,245,0.85)', blur: 30, ls: 10 });
    spaced(ctx, 'PICKED YOU?', W / 2, 380, 62, { a: hookA, color: C.hi, glow: 'rgba(120,190,245,0.85)', blur: 30, ls: 8 });
    ctx.restore();
  }
  caption(ctx, SEG.hook, t, 1000, { alpha: fadeWin(t, -1, 2.8, 0.35) });
  // verse
  const va = fadeWin(t, 3.0, 12.0, 0.4);
  if (va > 0) {
    ornament(ctx, 330, va);
    caption(ctx, SEG.verse, t, 470, { size: 44, alpha: va, maxW: 580 });
    spaced(ctx, 'EPHESIANS 1:4 · NIV', W / 2, 620, 15, { a: va * 0.8, color: C.hi, weight: 500, ls: 5 });
  }
  for (const k of ['s1', 's2', 's3', 's4', 's5']) caption(ctx, SEG[k], t, k === 's1' ? 1000 : 1000);
  caption(ctx, SEG.e1, t, 760, { size: 44 });
  caption(ctx, SEG.e2, t, 1000, { size: 40 });
  cornerLabel(ctx, 'EPHESIANS', 'PART 1 OF 8', 1 - ramp(t, 26.4, 26.9));
}
