// Ephesians Part 1 (photo design). Needs TL (timeline from the narration) and FOCUS (where the man/lamp are in each picture).
const S = TL.segs, DUR = TL.total + 2.2;
const at = (i, k) => parseSeg(S[i])[k].t;           // time of word k in line i
const IMGS = { pitch: 'img/pitch.png', beam: 'img/beam.png', paul: 'img/paul.png' };
const F = FOCUS;

const SCENES = [
  { start: -1, end: S[1].start + 0.1, fade: 0.4, draw: (c, t, lt) => {
      photo(c, 'pitch', t, { z0: 1.16, z1: 1.03, dur: 5, fx0: F.pitch[0], fy0: F.pitch[1], fx1: F.pitch[0], fy1: F.pitch[1] - 0.02 });
      dust(c, t, 0.8); } },
  { start: S[1].start - 0.2, end: S[2].start - 0.1, fade: 0.45, draw: (c, t, lt) => {
      photo(c, 'paul', lt, { z0: 1.16, z1: 1.05, dur: 7, fx0: .5, fy0: .45, fx1: .5, fy1: .5, dark: 0.5 });
      lamp(c, t, F.lamp[0] * W, F.lamp[1] * H, 360, 0.9); dust(c, t, 0.4); } },
  { start: S[2].start - 0.2, end: at(2, 11) - 0.2, fade: 0.45, draw: (c, t, lt) => {
      photo(c, 'pitch', lt, { z0: 1.06, z1: 1.3, dur: 6, fx0: .5, fy0: .5, fx1: F.pitch[0], fy1: F.pitch[1] });
      dust(c, t, 0.8); } },
  { start: at(2, 11) - 0.4, end: S[5].start - 0.1, fade: 0.5, draw: (c, t, lt) => {
      photo(c, 'beam', lt, { z0: 1.25, z1: 1.04, dur: 9, fx0: F.beam[0], fy0: F.beam[1], fx1: .5, fy1: .5 });
      const boost = 0.6 + 0.6 * ease(ramp(t, at(4, 5) - 0.2, at(4, 7) + 0.3));
      rays(c, t, F.beam[0] * W, -60, boost, 0.6); dust(c, t, boost); } },
  { start: S[5].start - 0.2, end: S[6].start - 0.1, fade: 0.4, draw: (c, t, lt) => {
      photo(c, 'beam', lt + 9, { z0: 1.04, z1: 1.0, dur: 4, blur: 6, dark: 0.55 });
      rays(c, t, W / 2, -60, 0.8, 0.8); dust(c, t, 0.9); } },
  { start: S[6].start - 0.2, end: DUR + 1, fade: 0.4, draw: (c, t, lt) => {
      c.fillStyle = '#07090d'; c.fillRect(0, 0, W, H);
      glow(c, W / 2, 560, 600, GOLD, 0.12); dust(c, t, 0.6);
      const a = ease(ramp(lt, 0.1, 0.8));
      spaced(c, 'SCROLL BY SCROLL', W / 2, 470, 18, { a, ls: 6 });
      spaced(c, 'EPHESIANS', W / 2, 540, 64, { a, color: C.hi, glow: 'rgba(243,199,110,0.8)', blur: 28, ls: 8 });
      c.save(); c.globalAlpha = a; c.font = 'italic 500 34px "Cormorant Garamond"'; c.textAlign = 'center'; c.fillStyle = C.text;
      c.fillText('Who You Are in Christ', W / 2, 610); c.restore();
      ornament(c, 660, a * 0.8);
      spaced(c, 'PART 2 · FORGIVEN IN FULL', W / 2, 700, 15, { a: a * 0.85, weight: 500, ls: 4 }); } },
];

function render(t) {
  const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.filter = 'none'; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  drawScenes(ctx, t, SCENES);
  const inEnd = t > S[6].start - 0.2;
  if (!inEnd) { band(ctx, 0, 520, 0.55, true); band(ctx, 820, H, 0.75); vignette(ctx, 0.5); }
  // hook: heavy text from the very first frame
  const ha = 1 - ramp(t, S[1].start - 0.3, S[1].start + 0.1);
  if (ha > 0) hook(ctx, [[['NOBODY']], [['PICKED', true], ['YOU?']]], t, 330, 96, ha);
  caption(ctx, S[0], t, 1000, { alpha: fadeWin(t, -1, S[1].start - 0.3, 0.3) });
  // verse screen
  const va = fadeWin(t, S[1].start - 0.1, S[2].start - 0.4, 0.35);
  if (va > 0) {
    ornament(ctx, 410, va);
    caption(ctx, S[1], t, 545, { size: 44, alpha: va, maxW: 580 });
    spaced(ctx, 'EPHESIANS 1:4 · NIV', W / 2, 690, 15, { a: va * 0.9, color: C.hi, weight: 500, ls: 5 });
  }
  caption(ctx, S[2], t, 1000, { alpha: fadeWin(t, S[2].start - 0.1, S[3].start - 0.3, 0.25) });
  caption(ctx, S[3], t, 1000, { alpha: fadeWin(t, S[3].start - 0.1, S[4].start - 0.3, 0.25) });
  caption(ctx, S[4], t, 1000, { alpha: fadeWin(t, S[4].start - 0.1, S[5].start - 0.3, 0.25) });
  // AMEN
  const amenT = at(5, 6), aa = fadeWin(t, amenT - 0.1, S[6].start - 0.3, 0.3);
  if (aa > 0) {
    const pop = 1 + 0.12 * (1 - ease(ramp(t, amenT - 0.1, amenT + 0.4)));
    ctx.save(); ctx.translate(W / 2, 560); ctx.scale(pop, pop); ctx.globalAlpha = aa;
    ctx.font = '900 150px Montserrat'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.letterSpacing = '6px';
    ctx.shadowColor = 'rgba(243,199,110,0.9)'; ctx.shadowBlur = 40; ctx.fillStyle = C.hi; ctx.fillText('AMEN', 0, 0); ctx.restore();
  }
  caption(ctx, S[5], t, 1000, { alpha: fadeWin(t, S[5].start - 0.1, S[6].start - 0.3, 0.25) });
  caption(ctx, S[6], t, 1000, { size: 42, alpha: fadeWin(t, S[6].start - 0.1, DUR + 1, 0.25) });
  // series label, small in the corner (never a title card)
  cornerLabel(ctx, 'EPHESIANS', 'PART 1 OF 8', 1 - ramp(t, S[6].start - 0.3, S[6].start));
}
window.READY = loadImages(IMGS);
