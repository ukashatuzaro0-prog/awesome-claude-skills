// usage: node render.js part1.js out.mp4 [fps] [stillsAt=comma list]
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const path = require('path');
(async () => {
  const [part, out, fpsArg, stills] = process.argv.slice(2); const fps = +(fpsArg || 30);
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 720, height: 1280 } });
  p.on('pageerror', e => console.error('PAGE', e.message));
  await p.goto('file://' + path.resolve(__dirname, 'page.html'));
  await p.addScriptTag({ path: path.resolve(__dirname, part) });
  await p.evaluate(async () => { await Promise.all([document.fonts.load('600 40px Cinzel'), document.fonts.load('500 40px "Cormorant Garamond"'), document.fonts.load('italic 600 40px "Cormorant Garamond"')]); });
  const grab = async t => Buffer.from((await p.evaluate(t => { render(t); return document.getElementById('cv').toDataURL('image/png'); }, t)).split(',')[1], 'base64');
  if (stills) { const fs = require('fs'); for (const s of stills.split(',')) fs.writeFileSync(`${out}_${s}.png`, await grab(+s)); await b.close(); return; }
  const dur = await p.evaluate(() => DUR), n = Math.round(dur * fps);
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'medium', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < n; i++) { const buf = await grab(i / fps); if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r)); if (i % 150 === 0) console.log('frame', i, '/', n); }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await b.close();
})();
