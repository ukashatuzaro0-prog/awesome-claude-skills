// usage: node render.js <part.js> <out> [fps] [stills t1,t2,...]
// env: PRE=<js file run before the part (e.g. TL/FOCUS)>, AUDIO=<wav to mux>
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const path = require('path'); const fs = require('fs');
(async () => {
  const [part, out, fpsArg, stills] = process.argv.slice(2); const fps = +(fpsArg || 30);
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }); const p = await b.newPage({ viewport: { width: 720, height: 1280 } });
  p.on('pageerror', e => console.error('PAGE', e.message)); p.on('console', m => m.type() === 'error' && console.error('CONSOLE', m.text()));
  await p.goto('file://' + path.resolve(__dirname, 'page.html'));
  if (process.env.PRE) await p.addScriptTag({ content: fs.readFileSync(process.env.PRE, 'utf8') });
  await p.addScriptTag({ path: path.resolve(__dirname, part) });
  await p.evaluate(async () => { if (window.READY) await window.READY;
    await Promise.all(['600 40px Cinzel', '500 40px "Cormorant Garamond"', 'italic 600 40px "Cormorant Garamond"', '900 40px Montserrat'].map(f => document.fonts.load(f))); });
  const grab = async t => Buffer.from((await p.evaluate(t => { render(t); return document.getElementById('cv').toDataURL('image/png'); }, t)).split(',')[1], 'base64');
  if (stills) { for (const s of stills.split(',')) fs.writeFileSync(`${out}_${s}.png`, await grab(+s)); await b.close(); return; }
  const dur = await p.evaluate(() => DUR), n = Math.round(dur * fps);
  const aud = process.env.AUDIO ? ['-i', process.env.AUDIO] : [];
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-', ...aud,
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'medium', ...(aud.length ? ['-c:a', 'aac', '-b:a', '192k', '-af', 'apad', '-shortest'] : []), '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < n; i++) { const buf = await grab(i / fps); if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r)); if (i % 150 === 0) console.log('frame', i, '/', n); }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await b.close();
})();
