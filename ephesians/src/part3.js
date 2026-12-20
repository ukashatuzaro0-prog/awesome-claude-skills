// Ephesians Part 3: You can't earn a gift (Ephesians 2:8-9). Needs TL and FOCUS.
const S = TL.segs, DUR = TL.total + 1.6;
const at = (i, k) => parseSeg(S[i])[k].t;
const IMGS = { logo: 'img/logo.png', treadmill: 'img/p3_treadmill.png', gift: 'img/p3_gift.png', prayer: 'img/p3_prayer.png',
  church: 'img/p3_church.png', giving: 'img/p3_giving.png', serve: 'img/p3_serve.png', paul: 'img/paul.png' };
const F = FOCUS;
const AMEN_I = 6, END_I = 7;
const run = (t, a = 0.006) => [Math.sin(t * 9) * a, Math.abs(Math.sin(t * 9)) * a];   // running bob

const cut = (img, start, end, o = {}) => ({ start, end, fade: 0.08, draw: (c, t, lt) => {
  photo(c, img, lt, { z0: 1.16, z1: 1.06, dur: 2.5, fx0: (F[img] || [.5])[0], fy0: (F[img] || [, .45])[1], fx1: (F[img] || [.5])[0], fy1: (F[img] || [, .45])[1], ...o });
  dust(c, t, 0.4); } });

const SCENES = [
  // hook: running hard on a treadmill, going nowhere (moving from frame one)
  { start: -1, end: S[1].start + 0.1, fade: 0.4, draw: (c, t) => {
      const [bx, by] = run(t);
      photo(c, 'treadmill', t, { z0: 1.22, z1: 1.08, dur: 5, fx0: F.treadmill[0] + bx, fy0: F.treadmill[1] + by, fx1: F.treadmill[0] + bx, fy1: F.treadmill[1] + by }); } },
  // the verse over Paul
  { start: S[1].start - 0.2, end: S[2].start - 0.1, fade: 0.45, draw: (c, t, lt) => {
      photo(c, 'paul', lt, { z0: 1.16, z1: 1.03, dur: 12, fx0: .5, fy0: .45, fx1: .5, fy1: .5, dark: 0.55 });
      lamp(c, t, F.lamp[0] * W, F.lamp[1] * H, 360, 0.9); dust(c, t, 0.4); } },
  // "More prayer, more church, more giving, and it still feels like not enough."
  cut('prayer', S[2].start - 0.2, at(2, 2) - 0.05),
  cut('church', at(2, 2) - 0.1, at(2, 4) - 0.05),
  cut('giving', at(2, 4) - 0.1, at(2, 6) - 0.05),
  { start: at(2, 6) - 0.1, end: S[3].start - 0.1, fade: 0.08, draw: (c, t, lt) => {
      const [bx, by] = run(t, 0.004);
      photo(c, 'treadmill', lt, { z0: 1.05, z1: 1.2, dur: 4, fx0: .5 + bx, fy0: .5 + by, fx1: F.treadmill[0] + bx, fy1: F.treadmill[1] + by, dark: 0.15 }); } },
  // "Salvation is a gift. You can't earn a gift. You can only receive it."
  { start: S[3].start - 0.2, end: S[5].start - 0.1, fade: 0.5, draw: (c, t, lt) => {
      photo(c, 'gift', lt, { z0: 1.02, z1: 1.1, dur: 9, fx0: .5, fy0: .4, fx1: F.gift[0], fy1: F.gift[1] });
      const boost = 0.5 + 0.6 * ease(ramp(t, at(4, 8) - 0.2, at(4, 9) + 0.4));
      rays(c, t, W * 0.65, -60, boost, 0.6); dust(c, t, 0.6 + 0.4 * boost); } },
  // "Serve God because you are loved, not so that you will be loved."
  { start: S[5].start - 0.2, end: S[AMEN_I].start - 0.1, fade: 0.45, draw: (c, t, lt) => {
      photo(c, 'serve', lt, { z0: 1.16, z1: 1.03, dur: 6, fx0: F.serve[0], fy0: F.serve[1], fx1: .5, fy1: .45 });
      rays(c, t, W * 0.7, -60, 0.6, 0.6); dust(c, t, 0.8); } },
  // AMEN over the gift
  { start: S[AMEN_I].start - 0.2, end: S[END_I].start - 0.1, fade: 0.4, draw: (c, t, lt) => {
      photo(c, 'gift', lt + 9, { z0: 1.06, z1: 1.0, dur: 4, blur: 6, dark: 0.55 });
      rays(c, t, W / 2, -60, 0.8, 0.8); dust(c, t, 0.9); } },
  { start: S[END_I].start - 0.25, end: DUR + 1, fade: 0.3, draw: (c, t, lt) => endCard(c, t, lt,
      { followAt: S[END_I].start - 0.3, follow: [[['FOLLOW']], [['FOR'], ['PART', true], ['4', true]], [['TOMORROW']]], sub: 'BROUGHT NEAR' }) },
];

function render(t) {
  const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.filter = 'none'; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  drawScenes(ctx, t, SCENES);
  if (t <= S[END_I].start - 0.25) { band(ctx, 0, 520, 0.55, true); band(ctx, 820, H, 0.75); vignette(ctx, 0.5); }
  const ha = 1 - ramp(t, S[1].start - 0.3, S[1].start + 0.1);
  if (ha > 0) hook(ctx, [[['TRYING'], ['TO']], [['EARN', true], ['IT?']]], t, 330, 96, ha);
  caption(ctx, S[0], t, 920, { alpha: fadeWin(t, -1, S[1].start - 0.3, 0.3) });
  const va = fadeWin(t, S[1].start - 0.1, S[2].start - 0.4, 0.35);
  if (va > 0) {
    ornament(ctx, 330, va);
    caption(ctx, S[1], t, 530, { size: 42, alpha: va, maxW: 590 });
    spaced(ctx, 'EPHESIANS 2:8-9 · NIV', W / 2, 760, 15, { a: va * 0.9, color: C.hi, weight: 500, ls: 5 });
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
  cornerLabel(ctx, 'EPHESIANS', 'PART 3 OF 8', 1 - ramp(t, S[END_I].start - 0.3, S[END_I].start));
}
window.READY = loadImages(IMGS);
