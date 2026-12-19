// Ephesians Part 2: Forgiven in full (Ephesians 1:7). Needs TL and FOCUS.
const S = TL.segs, DUR = TL.total + 1.6;
const at = (i, k) => parseSeg(S[i])[k].t;
const IMGS = { logo: 'img/logo.png', stain: 'img/p2_stain.png', clean: 'img/p2_clean.png', replay: 'img/p2_replay.png', burden: 'img/p2_burden.png', paul: 'img/paul.png' };
const F = FOCUS;
const RICH = at(4, 5), WIPE = 1.0;       // the stain is washed away on "rich"
const AMEN_I = 6, END_I = 7;

const SCENES = [
  // hook: scrubbing a stain that will not come out (already moving on frame one)
  { start: -1, end: S[1].start + 0.1, fade: 0.4, draw: (c, t, lt) => {
      photo(c, 'stain', t, { z0: 1.2, z1: 1.05, dur: 6, fx0: F.stain[0], fy0: F.stain[1], fx1: F.stain[0], fy1: F.stain[1] - 0.03 });
      dust(c, t, 0.5); } },
  // the verse, over Paul writing
  { start: S[1].start - 0.2, end: S[2].start - 0.1, fade: 0.45, draw: (c, t, lt) => {
      photo(c, 'paul', lt, { z0: 1.16, z1: 1.04, dur: 9, fx0: .5, fy0: .45, fx1: .5, fy1: .5, dark: 0.5 });
      lamp(c, t, F.lamp[0] * W, F.lamp[1] * H, 360, 0.9); dust(c, t, 0.4); } },
  // "You keep replaying it. God doesn't."
  { start: S[2].start - 0.2, end: S[3].start - 0.1, fade: 0.45, draw: (c, t, lt) => {
      photo(c, 'replay', lt, { z0: 1.04, z1: 1.2, dur: 5, fx0: .5, fy0: .45, fx1: F.replay[0], fy1: F.replay[1] }); } },
  // back to the stain, pushing in on it
  { start: S[3].start - 0.2, end: RICH + WIPE + 0.1, fade: 0.45, draw: (c, t, lt) => {
      photo(c, 'stain', lt, { z0: 1.06, z1: 1.3, dur: 7, fx0: .5, fy0: .5, fx1: F.stain[0], fy1: F.stain[1] }); dust(c, t, 0.4); } },
  // on "rich": a sweep of light washes the scene clean
  { start: RICH - 0.05, end: S[5].start - 0.1, fade: 0.05, draw: (c, t, lt) => {
      photo(c, 'clean', lt, { z0: 1.07, z1: 1.0, dur: 8, fx0: F.clean[0], fy0: 0.3, fx1: .5, fy1: .4 });
      rays(c, t, W * 0.7, -60, 0.6 + 0.4 * ease(ramp(lt, 0.5, 2)), 0.6); dust(c, t, 0.9);
      const p = ease(ramp(lt, 0, WIPE));
      if (p < 1) {
        const x = -120 + p * (W + 240);
        c.save(); c.globalCompositeOperation = 'destination-in';
        const g = c.createLinearGradient(x - 120, 0, x, 0); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g; c.fillRect(0, 0, W, H); c.restore();
        c.save(); c.globalCompositeOperation = 'screen';
        const e = c.createLinearGradient(x - 90, 0, x + 30, 0); e.addColorStop(0, 'rgba(255,230,170,0)'); e.addColorStop(0.75, 'rgba(255,235,190,0.75)'); e.addColorStop(1, 'rgba(255,235,190,0)');
        c.fillStyle = e; c.fillRect(x - 90, 0, 120, H); c.restore();
      } } },
  // "Stop carrying what Jesus already paid for."
  { start: S[5].start - 0.2, end: S[AMEN_I].start - 0.1, fade: 0.45, draw: (c, t, lt) => {
      photo(c, 'burden', lt, { z0: 1.18, z1: 1.04, dur: 6, fx0: F.burden[0], fy0: F.burden[1], fx1: .5, fy1: .45 });
      rays(c, t, W * 0.6, -60, 0.6, 0.6); dust(c, t, 0.8); } },
  // AMEN, over the clean cloth
  { start: S[AMEN_I].start - 0.2, end: S[END_I].start - 0.1, fade: 0.4, draw: (c, t, lt) => {
      photo(c, 'clean', lt + 8, { z0: 1.04, z1: 1.0, dur: 4, blur: 6, dark: 0.55 });
      rays(c, t, W / 2, -60, 0.8, 0.8); dust(c, t, 0.9); } },
  { start: S[END_I].start - 0.25, end: DUR + 1, fade: 0.3, draw: (c, t, lt) => endCard(c, t, lt,
      { followAt: S[END_I].start - 0.3, follow: [[['FOLLOW']], [['FOR'], ['PART', true], ['3', true]], [['TOMORROW']]], sub: "YOU CAN'T EARN A GIFT" }) },
];

function render(t) {
  const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.filter = 'none'; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  drawScenes(ctx, t, SCENES);
  if (t <= S[END_I].start - 0.2) { band(ctx, 0, 520, 0.55, true); band(ctx, 820, H, 0.75); vignette(ctx, 0.5); }
  const ha = 1 - ramp(t, S[1].start - 0.3, S[1].start + 0.1);
  if (ha > 0) hook(ctx, [[['STILL']], [['CARRYING', true], ['IT?']]], t, 330, 96, ha);
  caption(ctx, S[0], t, 920, { alpha: fadeWin(t, -1, S[1].start - 0.3, 0.3) });
  const va = fadeWin(t, S[1].start - 0.1, S[2].start - 0.4, 0.35);
  if (va > 0) {
    ornament(ctx, 390, va);
    caption(ctx, S[1], t, 545, { size: 44, alpha: va, maxW: 580 });
    spaced(ctx, 'EPHESIANS 1:7 · NIV', W / 2, 715, 15, { a: va * 0.9, color: C.hi, weight: 500, ls: 5 });
  }
  for (let i = 2; i <= AMEN_I; i++)
    caption(ctx, S[i], t, 920, { alpha: fadeWin(t, S[i].start - 0.1, S[i + 1].start - 0.3, 0.25) });
  const amenT = at(AMEN_I, 7), aa = fadeWin(t, amenT - 0.1, S[END_I].start - 0.75, 0.3);
  if (aa > 0) {
    const pop = 1 + 0.12 * (1 - ease(ramp(t, amenT - 0.1, amenT + 0.4)));
    ctx.save(); ctx.translate(W / 2, 560); ctx.scale(pop, pop); ctx.globalAlpha = aa;
    ctx.font = '900 150px Montserrat'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.letterSpacing = '6px';
    ctx.shadowColor = 'rgba(243,199,110,0.9)'; ctx.shadowBlur = 40; ctx.fillStyle = C.hi; ctx.fillText('AMEN', 0, 0); ctx.restore();
  }
  cornerLabel(ctx, 'EPHESIANS', 'PART 2 OF 8', 1 - ramp(t, S[END_I].start - 0.3, S[END_I].start));
}
window.READY = loadImages(IMGS);
