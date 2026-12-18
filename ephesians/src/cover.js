// Cover image: hook + "Ephesians Part X of 8" + logo. Needs COVER = {img, focus:[fx,fy], hook:[[...]], part, title}
const DUR = 1;
window.READY = loadImages({ logo: 'img/logo.png', bg: COVER.img });
function render() {
  const ctx = document.getElementById('cv').getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.filter = 'none';
  photo(ctx, 'bg', 0, { z0: 1.08, z1: 1.08, fx0: COVER.focus[0], fy0: COVER.focus[1], fx1: COVER.focus[0], fy1: COVER.focus[1] });
  band(ctx, 0, 640, 0.7, true); band(ctx, 760, H, 0.85); vignette(ctx, 0.5);
  const lg = IMG.logo, w = 120, h = w * lg.height / lg.width;
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 14; ctx.drawImage(lg, W / 2 - w / 2, 120, w, h); ctx.restore();
  spaced(ctx, 'EPHESIANS', W / 2, 150 + h, 30, { color: C.hi, glow: 'rgba(0,0,0,0.9)', blur: 10, ls: 8 });
  hook(ctx, COVER.hook, 99, 420, 104);
  spaced(ctx, COVER.part, W / 2, 960, 34, { color: C.hi, glow: 'rgba(0,0,0,0.9)', blur: 12, ls: 6, weight: 700 });
  ctx.save(); ctx.font = 'italic 700 44px "Cormorant Garamond"'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
  ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 12; ctx.fillText(COVER.title, W / 2, 1030); ctx.restore();
}
