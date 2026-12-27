/* Screens, match view, sound and saving. */
{
const $ = s => document.querySelector(s), view = $('#view'), nav = $('#nav'), sheet = $('#sheet'), shade = $('#shade');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let tab = 'home', sel = null, div = null, sub = 'table', mk = 'all', kd = 'sale', M = null, F = null, raf = 0, sheetClose = null, busy = false;
const set = { speed: 1, sound: true };

/* ---------- drawing ---------- */
const lum = h => { const n = parseInt(h.slice(1), 16); return (n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11; };
const inkOn = h => lum(h) > 150 ? '#15201a' : '#ffffff';
const SHAPE = 'M4 4H46V32C46 45 36 53 25 58C14 53 4 45 4 32Z'; BADGE = { shield: SHAPE, round: 'M25 5A25 25 0 1 1 24.9 5Z', hex: 'M25 3L47 15V45L25 57L3 45V15Z', square: 'M8 7H42Q47 7 47 12V48Q47 53 42 53H8Q3 53 3 48V12Q3 7 8 7Z' }; let uid = 0;
const pattern = (p, c2) => ({ stripes: `<path d="M12 0h7v60h-7zM31 0h7v60h-7z" fill="${c2}"/>`, hoops: `<path d="M0 8h50v8H0zM0 24h50v8H0zM0 40h50v8H0z" fill="${c2}"/>`, halves: `<path d="M25 0h25v60H25z" fill="${c2}"/>`, sash: `<path d="M-4 0H12L54 48V60H48Z" fill="${c2}"/>`, plain: '' })[p];
function crest(c) {
  const id = 'k' + ++uid, plain = c.pat === 'plain', d = BADGE[c.bd] || SHAPE;
  return `<svg class="crest" viewBox="0 0 50 60" aria-hidden="true"><clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})"><rect width="50" height="60" fill="${c.c1}"/>${pattern(c.pat, c.c2)}<path d="M25 0H50V60H25Z" fill="#000" opacity=".1"/><rect y="19" width="50" height="19" fill="${plain ? c.c2 : '#f5f7ef'}"/><text x="25" y="34" text-anchor="middle" font-family="Barlow Condensed,Arial Narrow,sans-serif" font-weight="800" font-size="17" fill="${plain ? inkOn(c.c2) : '#15201a'}">${c.sh}</text></g><path d="${d}" fill="none" stroke="#f5f7ef" stroke-width="2.5"/></svg>`;
}
function kit(c, no, gk) {
  const id = 'k' + ++uid, d = 'M14 4L20 2Q25 7 30 2L36 4L47 13L41 22L37 19V46H13V19L9 22L3 13Z', c1 = gk ? '#ffd630' : c.c1;
  return `<svg class="kit" viewBox="0 0 50 48" aria-hidden="true"><clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})"><rect width="50" height="48" fill="${c1}"/>${gk ? '' : pattern(c.pat, c.c2)}<path d="M29 0H50V48H33Z" fill="#000" opacity=".13"/></g><text x="25" y="33" text-anchor="middle" font-family="Barlow Condensed,Arial Narrow,sans-serif" font-weight="800" font-size="20" fill="${inkOn(c1)}" stroke="${inkOn(c1) === '#ffffff' ? '#15201a' : '#ffffff'}" stroke-width="3" paint-order="stroke">${no}</text></svg>`;
}
const lamp = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 14L-70 210H70Z" fill="#fff" opacity=".07"/><path d="M-2 10H2L4 190H-4Z" fill="#22405a"/><rect x="-22" y="-14" width="44" height="26" rx="3" fill="#22405a"/>${[-15, -5, 5, 15].map(a => `<circle cx="${a}" cy="-7" r="4" fill="#fffbe0"/><circle cx="${a}" cy="5" r="4" fill="#fffbe0"/>`).join('')}</g>`;
function crowd(y, h, n, seed) { let s = '', c = ['#d8e2ea', '#ffd630', '#7fa3bd', '#ff6a55', '#48708f']; for (let i = 0; i < n; i++) { const a = Math.sin(i * 12.98 + seed) * 43758.5, b = Math.sin(i * 78.2 + seed) * 12543.1; s += `<circle cx="${((a - Math.floor(a)) * 400).toFixed(1)}" cy="${(y + (b - Math.floor(b)) * h).toFixed(1)}" r="2.3" fill="${c[i % 5]}" opacity=".7"/>`; } return s; }
const titleArt = () => `<svg viewBox="0 0 400 800" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#0a2136"/><stop offset="1" stop-color="#1f5a78"/></linearGradient><linearGradient id="gr" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#3f9d57"/><stop offset="1" stop-color="#17603a"/></linearGradient></defs><rect width="400" height="800" fill="url(#sky)"/>${lamp(344, 250, 1.15)}
<path d="M0 420Q200 385 400 420V520H0Z" fill="#0f2c44"/><path d="M0 408Q200 372 400 408V424Q200 389 0 424Z" fill="#c9d6de"/>${crowd(424, 74, 230, 3)}<rect y="498" width="400" height="16" fill="#f5f7ef"/><path d="M0 498h60v16H0zM140 498h60v16h-60zM280 498h60v16h-60z" fill="#c8202f"/>
<rect y="514" width="400" height="286" fill="url(#gr)"/><path d="M0 540H400V572H0zM0 612H400V664H0zM0 728H400V800H0z" fill="#fff" opacity=".06"/><path d="M0 527H400M110 527V552H290V527M160 527V482H240V527" fill="none" stroke="#fff" stroke-width="2.5"/><path d="M160 482l10 32M180 482v32M200 482v32M220 482v32M240 482l-10 32M160 492h80M163 503h74" stroke="#fff" stroke-width=".8" opacity=".6"/>
<path d="M-20 700L420 640" stroke="#fff" stroke-width="7"/>
<ellipse cx="292" cy="742" rx="86" ry="10" fill="#0b3c25" opacity=".6"/><g><path d="M262 600L256 738H280L290 640L300 738H324L320 600Z" fill="#13202c"/><path d="M252 736h30v9h-34zM298 736h30l4 9h-34z" fill="#070d12"/><path d="M250 505Q290 488 332 505L342 575L330 640H252L240 575Z" fill="#1d3246"/><path d="M291 495L332 505L342 575L330 640H296Z" fill="#14253552"/><path d="M250 507Q236 520 232 566L262 590L270 574L252 558L262 520ZM332 507Q348 520 352 566L320 592L312 576L332 558L322 520Z" fill="#263f57"/><path d="M276 495Q291 510 307 495L304 480H279Z" fill="#a8704a"/><path d="M272 497Q291 512 311 497L309 508Q291 520 273 508Z" fill="#ffd630"/><ellipse cx="291" cy="463" rx="20" ry="24" fill="#b97d54"/><path d="M270 462Q267 434 291 434Q316 434 312 463Q306 484 291 484Q275 484 270 462Z" fill="#2b1c14"/></g>
<g transform="translate(-52 -108)"><circle cx="112" cy="716" r="19" fill="#f5f7ef"/><path d="M112 706l9 7-3 10h-12l-3-10zM95 709l5 7-4 8M129 709l-5 7 4 8M105 733l2-6M119 733l-2-6" fill="#15201a" stroke="#15201a" stroke-width="1.6"/><ellipse cx="114" cy="737" rx="22" ry="4" fill="#0b3c25" opacity=".6"/></g></svg>`;
const heroArt = lit => `<svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><rect width="400" height="260" fill="#0f3350"/>${lit ? '' : lamp(200, 74, .6)}<path d="M0 108Q200 88 400 108V180H0Z" fill="#0b2438"/>${crowd(108, 50, 150, 8)}<rect y="162" width="400" height="98" fill="#2a8145"/><path d="M0 192H400V226H0z" fill="#267a40"/><path d="M0 166H400" stroke="#fff" stroke-width="2"/></svg>`;
const ICON = { home: 'M3 11L12 4l9 7v9H3zM10 20v-6h4v6', squad: 'M8 4L3 7l2 5 2-1v9h10v-9l2 1 2-5-5-3q-4 4-8 0z', league: 'M4 5h16M4 12h16M4 19h16', market: 'M4 8h14l-4-4M20 16H6l4 4', club: 'M4 21V9l8-5 8 5v12M4 21h16M9 21v-6h6v6' };
const X = '<svg viewBox="0 0 18 18"><path d="M3 3l12 12M15 3L3 15"/></svg>';
const lvl = v => v < 45 ? 'lo' : v < 70 ? 'mid' : '';
const bar = v => `<div class="bar"><i class="${lvl(v)}" style="width:${clamp(v, 0, 100)}%"></i></div>`;
const last = p => { const w = p.n.split(' '), l = w.slice(1).join(' '); return !l || /^(Junior|Jr\.?|Júnior|Neto|Filho)$/i.test(l) ? w[0] : l; };
const btn = (act, t, c = '') => `<button class="btn ${c}" data-act="${act}">${t}</button>`;
const seg = (act, cur, opts) => `<div class="seg">${opts.map(([v, t]) => `<button data-act="${act}:${v}" aria-pressed="${String(v) === String(cur)}">${t}</button>`).join('')}</div>`;
const fitCls = (p, role, sp) => p.pos === role || fitAt(p, role, sp) > .97 ? (fitAt(p, role, sp) < .985 ? 'near' : '') : 'off';
const keepX = (el, draw) => { const o = {}; for (const r of el.querySelectorAll('[data-keep]')) o[r.dataset.keep] = r.scrollLeft; draw(); for (const r of el.querySelectorAll('[data-keep]')) r.scrollLeft = o[r.dataset.keep] || 0; }; // a row of buttons stays where it was scrolled to
const LINES = { all: 'All', DF: 'Defence', MF: 'Midfield', FW: 'Attack' };
const posRow = (act, cur) => `<div class="scroll" data-keep="${act}">${['all', ...Object.keys(STYLES).flatMap(k => ({ LB: ['DF', k], DM: ['MF', k], LW: ['FW', k] }[k] || [k]))].map(k => `<button data-act="${act}:${k}" aria-pressed="${k === cur}">${LINES[k] || k}</button>`).join('')}</div>`;
const flag = p => (loan(p.id) && p.c === G.me ? '<span class="gold">On loan</span> ' : '') + (p.inj ? `<span class="tag">Injured ${p.inj}</span>` : p.susp ? `<span class="tag y">Banned ${p.susp}</span>` : p.want && p.c === G.me ? '<span class="tag y">Wants to leave</span>' : p.c === G.me && going(p.id) ? '<span class="tag y">Leaving</span>' : p.c === G.me && seasonsLeft(p) <= 0 ? '<span class="gold">Contract ending</span>' : '');
const STAR = '<svg class="star" viewBox="0 0 24 24" role="img" aria-label="On your shortlist"><path d="M12 2.5l2.9 6.2 6.8.8-5 4.6 1.3 6.7L12 17.4l-6 3.4 1.3-6.7-5-4.6 6.8-.8z"/></svg>';
const prow = (p, act, right, cls = '') => `<button class="pl ${cls}" data-act="${act}"><span class="pos">${p.st}</span><span class="grow"><b class="ell" style="display:block">${p.n}${G.short.includes(p.id) ? STAR : ''}</b><span class="sm dim">Age ${p.age} · Fit ${p.fit}% ${flag(p)}</span></span><span class="sm r">${right}</span>${rated(p)}</button>`;
const rated = p => know(p) ? `<span class="num">${ovr(p)}</span>` : `<span class="num rg" aria-label="Rated between ${span(p)[0]} and ${span(p)[1]}">${span(p).join('–')}</span>`;
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 2800); }
let back = null;
function open(html, onClose) { if (sheet.hidden) back = document.activeElement; sheet.innerHTML = html; sheet.hidden = shade.hidden = false; sheet.scrollTop = 0; sheetClose = onClose || null; sheet.focus({ preventScroll: true }); }
function close() { sheet.hidden = shade.hidden = true; const f = sheetClose; sheetClose = null; if (back && back.isConnected) back.focus({ preventScroll: true }); if (f) f(); }
const head = (t, x = true) => `<div class="row" style="margin-bottom:14px"><h2 class="grow">${t}</h2>${x ? `<button class="x" data-act="close" aria-label="Close">${X}</button>` : ''}</div>`;

/* ---------- saving: this browser at once, the player's account when signed in ---------- */
const KEY = WORLD.save; let cloud = null, cloudReady = false, local = null, writing = false, dirty = false;
try {
  local = unpack(localStorage.getItem(KEY)); const l = JSON.parse(localStorage.getItem(KEY + '-live')); if (l && local && l.at === local.at) local.live = l.live; // seconds newer than the full save
} catch (e) { local = null; }
try { Object.assign(set, JSON.parse(localStorage.getItem(KEY + '-set')) || {}); } catch (e) { }
const keepSet = () => { try { localStorage.setItem(KEY + '-set', JSON.stringify(set)); } catch (e) { } };
function save() {
  if (!G || G.me < 0) return; tidy(); G.at = Date.now(); const s = pack(G); local = G;
  try { localStorage.setItem(KEY, s); } catch (e) { } dirty = true; clearTimeout(save.t); save.t = setTimeout(push, 1200);
}
/* A match in progress is saved too, so closing the game picks it up again instead of replaying it. */
const LIVE = 1; let liveT = 0; // raise LIVE when the engine's match data changes shape
function keepMatch(full) { // full: with the whole career, to the account as well; otherwise a quick note in this browser
  if (!M || !F || busy) return; liveT = performance.now(); G.live = { v: LIVE, r: G.round, h: F.h, a: F.a, k: F.k || '', d: M.freeze() };
  if (full) save(); else try { localStorage.setItem(KEY + '-live', JSON.stringify({ at: G.at, live: G.live })); } catch (e) { }
}
function savedMatch() {
  const l = G.live, f = nextFix(); if (!l || !f || l.v !== LIVE || l.r !== G.round || l.h !== f.h || l.a !== f.a || (l.k || '') !== (f.k || '')) return null;
  try { const P = { ...G.P }, C = { ...G.clubs }; for (const i of [f.h, f.a]) if (i >= 1000) { Object.assign(P, foreign(i).P); C[i] = club(i); } return Match.thaw(l.d, P, C); } catch (e) { return null; }
}
async function push() {
  if (!cloud || writing || !dirty) return; writing = true; dirty = false;
  try { await cloud.set({ json: pack(local), at: local.at }); } catch (e) { dirty = true; } writing = false;
}
async function findCloud() {
  if (!window.claude?.use) return;
  const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !user) return;
  const doc = db.doc('data/users/' + await user.id() + '/career'), s = await doc.get();
  if (cloudReady) return; // answered too late: keep to this browser rather than risk overwriting
  if (!s.exists && s.metadata?.fromCache) return;
  cloud = doc; if (s.exists && s.data().at > (local?.at || 0)) local = unpack(s.data().json);
}

/* ---------- moving a career: the whole save as one code to copy and paste ---------- */
const CODE = WORLD.code;
const squeeze = async (bytes, S) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(S)).arrayBuffer());
async function toCode(json) {
  const b = await squeeze(new TextEncoder().encode(json), new CompressionStream('gzip')); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return CODE + btoa(s);
}
async function fromCode(t) { // null unless it is a whole career
  try {
    t = t.replace(/\s+/g, ''); if (!t.startsWith(CODE) || t.length > 1e6) return null;
    const json = new TextDecoder().decode(await squeeze(Uint8Array.from(atob(t.slice(CODE.length)), c => c.charCodeAt(0)), new DecompressionStream('gzip')));
    if (/<|\\"|\\u00/i.test(json)) return null; // names go straight into the page, and no real save holds these
    const g = unpack(json); return g && g.clubs[g.me] && Object.keys(g.P).length > 100 && Array.isArray(g.fix) ? g : null;
  } catch (e) { return null; }
}

/* ---------- home screen and offline: only where the page has a manifest, so not on claude.ai ---------- */
const APP = !!document.querySelector('link[rel=manifest]') && 'serviceWorker' in navigator, installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const canInstall = () => APP && !installed(); let ask = null, offline = false;
if (APP) {
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; });
  addEventListener('appinstalled', () => { ask = null; if (!M && (!G || G.me < 0)) title(); });
  const first = !navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => { offline = true; if (first && installed()) toast('Ready to play offline'); }).catch(() => { });
  if (installed()) navigator.storage?.persist?.().catch(() => { });
}

/* ---------- screens ---------- */
function title() {
  nav.hidden = true;
  view.innerHTML = `<div id="title">${titleArt()}<div><h1>Touch<br>line</h1><p>Pick the side, work the market and run your club from the dugout.</p></div><div class="go">${cloudReady ? (local ? btn('resume', `Continue with ${local.clubs[local.me].name}`) + btn('fresh', 'New career', 'alt') : btn('fresh', 'Start a career')) + `<div class="g2">${btn('bring', 'Bring in a career', 'alt small')}${btn('help', 'How to play', 'alt small')}${canInstall() ? btn('install', 'Add to home screen', 'alt small') : ''}</div>` : '<button class="btn" disabled>Looking for your save…</button>'}</div></div>`;
}
const flag3 = l => `<span style="width:48px;height:34px;flex:none;border-radius:4px;overflow:hidden;display:flex;flex-direction:${l.v ? 'row' : 'column'}">${l.n === 'England' ? '<svg viewBox="0 0 48 34"><path d="M0 0h48v34H0z" fill="#fff"/><path d="M20 0h8v34h-8zM0 13h48v8H0z" fill="#c8202f"/></svg>' : l.flag.map((c, i) => `<i style="flex:${l.n === 'Spain' && i === 1 ? 2 : 1};background:${c}"></i>`).join('')}</span>`;
const CREDIT = WORLD.credit;
const getSquads = () => fetch('players.json').then(r => r.ok ? r.json() : Promise.reject()).then(d => { loadSquads(d); for (const k in ABROAD) delete ABROAD[k]; for (const g of new Set([G, local])) if (g && g.P) settle(g); return true; }).catch(() => false);
let squads = getSquads();
function leagues() {
  nav.hidden = true;
  view.innerHTML = `<div class="pad"><h1>Choose a country</h1><p class="dim" style="margin-top:8px">${WORLD.intro} You can also create your own club in any country.</p></div>` + Object.entries(LEAGUES).map(([k, l]) => `<button class="pickc" style="min-height:76px" data-act="league:${k}">${flag3(l)}<span class="grow"><b style="display:block;font-size:19px">${l.n}</b><span class="sm dim">${l.d.join(' and ')}</span></span><span class="sm dim">${l.t.join('\n').split('\n').length} clubs</span></button>`).join('') + `<div class="pad stack">${btn('quit0', 'Back', 'alt')}${CREDIT}</div>`;
  view.scrollTop = 0;
}
function chooser(list, act, heading, note) {
  nav.hidden = true;
  view.innerHTML = `<div class="pad"><h1>${heading}</h1><p class="dim" style="margin-top:8px">${note}</p></div>` + [0, 1].map(d => { const l = list.filter(c => c.div === d); return l.length ? `<div class="sec"><h2>${divs()[d]}</h2><span class="sm dim">Squad rating</span></div>` + l.sort((a, b) => strength(b.id) - strength(a.id)).map(c => `<button class="pickc" data-act="${act}:${c.id}">${crest(c)}<span class="grow"><b style="display:block">${c.name}</b><span class="sm dim">${c.ground}, ${c.cap.toLocaleString('en-GB')} · ${cash(c.money)}</span></span><span class="num" style="font-size:28px">${Math.round(strength(c.id))}</span></button>`).join('') : ''; }).join('') + '<div class="pad"></div>';
  view.scrollTop = 0;
}
const HELP = [['Your job', 'Win matches and finish where the chairman asks. Tap the chairman on Home to see the target. If their confidence reaches zero, you lose the job.'], ['Before a match', 'On Squad, tap a player and then another to swap them, or tap Pick best. Your assistant’s tips on Home show what works against the next team. Using them gives you better chances, and doing the opposite costs you.'],
  ['Positions', `${Object.entries(STYLES).map(([k, s]) => `${k} is ${s[1].toLowerCase()}`).join(', ')}. Players do best in their own position. Nearby ones cost them a little, and others cost more.`],
  ['During a match', 'You can pause, make subs and change tactics at any time. Tap the numbers above the pitch for advice. Highlights shows only the big moments.'], ['Transfers', 'Buy, borrow or sign players for free when their contracts end. A rating like 78–84 means you have not seen that player yet, so send a scout.'],
  ['Contracts and training', 'Both are on Squad. Renew contracts before they end, or players leave for nothing. Give young players a skill to work on.'], ['Difficulty', 'Choose Easy, Normal or Hard when you start a career. You can change it later on Club, and it counts from your next match.'], ['Money', 'Wages go out every week, and home matches bring money in. On Club, you can spend it on the stadium, training ground and academy.'], ['Saving', 'The game saves by itself, even in the middle of a match.']];
const helpSheet = () => open(head('How to play') + `<div class="stack">${HELP.map(([t, d]) => `<div><h3 style="margin-bottom:4px">${t}</h3><p>${d}</p></div>`).join('')}${btn('close', 'Got it')}</div>`);
/* ---------- your own club ---------- */
const PAINT = [['White', '#ffffff'], ['Black', '#1c1c1c'], ['Red', '#d71920'], ['Maroon', '#6c1d45'], ['Orange', '#f47b20'], ['Yellow', '#fdd835'], ['Green', '#0b6b35'], ['Sky blue', '#6cabdd'], ['Blue', '#0057b8'], ['Navy', '#132257'], ['Purple', '#5b2d90'], ['Pink', '#f49ac1']];
let nc = null, ncEdit = false; // the club being drawn, and whether it is already playing
const ncLook = () => { const name = plainText(nc.name, 22), id = ncEdit ? G.me : -1; return { name, sh: plainText(nc.sh, 3).toUpperCase() || autoShort(name, id) || '', c1: PAINT[nc.a][1], c2: PAINT[nc.b][1], pat: nc.pat, bd: nc.bd, ground: plainText(nc.ground, 30) || `${name.split(' ')[0] || 'Home'} Park` }; };
const ncView = () => { const o = ncLook(); return `${crest(o)}<div class="grow"><h2>${o.name || 'Your club'}</h2><p class="dim">${o.ground}</p></div>${kit(o, 10)}`; };
function ownForm() {
  const y = view.dataset.tab === 'own' ? view.scrollTop : 0, o = ncLook(), box = (k, t, n, ph) => `<label class="find"><span>${t}</span><input data-own="${k}" maxlength="${n}" autocomplete="off" autocapitalize="${k === 'sh' ? 'characters' : 'words'}" spellcheck="false" value="${esc(nc[k])}" placeholder="${esc(ph)}"></label>`;
  const paint = (k, t) => `<div><h3 style="margin-bottom:8px">${t}</h3><div class="paint">${PAINT.map(([n, c], i) => `<button data-act="paint:${k}:${i}" aria-label="${n}" aria-pressed="${nc[k] === i}" style="background:${c}"></button>`).join('')}</div></div>`;
  nav.hidden = true; view.dataset.tab = 'own';
  view.innerHTML = `<div class="pad"><h1>${ncEdit ? 'Change your club' : 'Create your club'}</h1></div><div id="ncv">${ncView()}</div><div class="pad stack" style="gap:18px">${box('name', 'Club name', 22, 'Up to 22 letters')}${box('sh', 'Short name for the badge', 3, o.sh || 'Three letters')}${box('ground', 'Ground', 30, o.ground)}${paint('a', 'Main colour')}${paint('b', 'Second colour')}<div><h3 style="margin-bottom:8px">Shirt</h3>${seg('ncpat', nc.pat, [['plain', 'Plain'], ['stripes', 'Stripes'], ['hoops', 'Hoops'], ['halves', 'Halves'], ['sash', 'Sash']])}</div><div><h3 style="margin-bottom:8px">Badge</h3>${seg('ncbd', nc.bd, [['shield', 'Shield'], ['round', 'Round'], ['hex', 'Six sides'], ['square', 'Square']])}</div><div class="stack">${ncEdit ? btn('ncsave', 'Save changes') + btn('ncback', 'Cancel', 'alt') : btn('ncnext', 'Choose a league place') + btn('nclist', WORLD.back, 'alt')}</div></div>`;
  view.scrollTop = y;
}
const ncFresh = () => { ncShow(); $('[data-own=sh]').placeholder = ncLook().sh || 'Three letters'; $('[data-own=ground]').placeholder = ncLook().ground; }, ncShow = () => { $('#ncv').innerHTML = ncView(); };
const hardRow = () => `<div id="hard">${seg('level', G.df, Object.entries(HARD).map(([k, v]) => [k, v.n]))}<p class="sm dim" style="margin-top:8px">${hard().d}</p></div>`;
function pickClub() {
  chooser(G.clubs, 'job', 'Choose your club', `Start in ${theDiv(divs()[0])}, or take on the longer climb from ${theDiv(divs()[1])}.`);
  view.firstElementChild.insertAdjacentHTML('beforeend', `<h2 style="margin:18px 0 8px">Difficulty</h2>${hardRow()}<div style="margin-top:18px">${btn('own', 'Create your own club')}</div>`); view.insertAdjacentHTML('beforeend', `<div class="pad">${btn('fresh2', 'Back to countries', 'alt')}</div>`);
}
function render() {
  if (!G || G.me < 0) return title(); if (M) return;
  nav.hidden = false; const y = view.dataset.tab === tab ? view.scrollTop : 0; view.dataset.tab = tab;
  nav.innerHTML = [['home', 'Home'], ['squad', 'Squad'], ['league', 'League'], ['market', 'Transfers'], ['club', 'Club']].map(([k, t]) => `<button data-act="tab:${k}" ${k === tab ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/></svg>${t}${(k === 'home' && G.offers.length + G.talks.length || k === 'market' && G.offers.length + G.nr) && tab !== k ? '<i></i>' : ''}</button>`).join('');
  keepX(view, () => { view.innerHTML = SCREEN[tab](); }); view.scrollTop = y;
}
const theDiv = n => (/League$|Division$|^Champ/.test(n) ? 'the ' : '') + n;
const face = () => '<svg viewBox="0 0 60 70" width="64" height="75" aria-hidden="true"><path d="M2 70Q3 47 22 44H38Q57 47 58 70Z" fill="#1d3246"/><path d="M22 44L30 56L38 44L34 40H26Z" fill="#f5f7ef"/><path d="M28 51H32L34 70H26Z" fill="#ffd630"/><path d="M24 34H36V45Q30 51 24 45Z" fill="#a8704a"/><ellipse cx="30" cy="24" rx="13" ry="16" fill="#b97d54"/><path d="M16 24Q13 5 30 5Q47 5 44 24Q42 14 36 13Q25 15 20 13Q17 17 16 24Z" fill="#c9ced0"/><path d="M20 24h8v5h-8zM32 24h8v5h-8zM28 26h4" fill="none" stroke="#15201a" stroke-width="1.6"/><path d="M25 34Q30 37 35 34" fill="none" stroke="#5b2f18" stroke-width="1.6"/></svg>';
function goalsList() {
  const row = (t, now, x, fmt, rw, ok) => `<li><div class="row"><span class="grow">${t}</span><b class="${ok ? 'good' : ''}">${fmt}</b></div><div class="row sm dim" style="margin-top:5px"><span class="grow">${bar(clamp(now / x * 100, 2, 100))}</span>${rw ? `<span>Bonus ${cash(rw)}</span>` : ''}</div></li>`;
  const pos = place(G.me), n = size(me().div);
  return `<ul class="list"><li><div class="row"><span class="grow">Finish ${ord(G.exp)} or better</span><b class="${pos <= G.exp ? 'good' : 'bad'}">Now ${ord(pos)}</b></div></li>${G.obj.map(o => row(o.t, objNow(o), o.x, o.k === 'money' ? cash(objNow(o)) : o.k === 'cup' ? (objDone(o) ? 'Done' : cupState(G.cups.find(c => c.k === 'dom'), true)) : `${Math.max(0, objNow(o))} of ${o.x}`, o.rw, objDone(o))).join('')}${G.mini ? row(`Take ${G.mini.x} points from rounds ${G.mini.from + 1} to ${G.mini.to}`, miniPts(), G.mini.x, `${miniPts()} of ${G.mini.x}`, G.mini.rw, miniPts() >= G.mini.x) : ''}</ul>`;
}
function chairSheet(reply) {
  const T = chairT(), ask = (k, t, used) => `<button class="btn alt" data-act="ask:${k}" ${G.asked[k] ? 'disabled' : ''}>${G.asked[k] ? used : t}</button>`; open(head(`${chair().n}, chairman`) + `<div class="row" style="align-items:flex-start;gap:14px;margin-bottom:12px">${face()}<div><b>${T.n}.</b> ${T.d}<p style="margin-top:6px">${reply || '“' + chairSays() + '”'}</p></div></div><div class="row" style="margin-bottom:6px"><span class="grow">Confidence in you</span><b>${Math.round(G.board)}%</b></div>${bar(G.board)}<h3 style="margin:18px 0 0">What the chairman wants</h3>${goalsList()}<div class="stack" style="margin-top:14px">${ask('funds', 'Ask for transfer funds', 'Funds already discussed')}${ask('target', 'Ask for an easier target', 'Target already discussed')}</div><p class="sm dim" style="margin-top:10px">One request of each kind per season. A refusal costs you some confidence.</p>`);
}
function career(note) {
  const list = (h, L) => `<h3 style="margin:18px 0 2px">${h}</h3>${L}`;
  open(head('Your career') + `${note ? `<p class="hint" style="margin-bottom:12px">${note}</p>` : ''}<div class="row" style="margin-bottom:6px"><span class="grow">Reputation</span><b>${Math.round(G.rep)} of 100</b></div>${bar(G.rep)}<p class="sm dim" style="margin-top:8px">Win matches and beat your targets to interest bigger clubs.</p>`
    + list('Open jobs', G.jobs.map(j => { const c = club(j.c), n = repNeed(strength(j.c)); return `<div class="up"><div class="row">${crest(c)}<div><b>${c.name}</b><p class="sm dim">${divs()[c.div]}, ${ord(place(j.c))}. ${j.ask ? 'They want you.' : `Looking for reputation ${n}.`}</p></div></div>${btn('job2:' + j.c, j.ask ? 'Accept' : 'Apply', 'mini')}</div>`; }).join('') || '<p class="dim" style="padding:8px 0">No vacancies right now. Clubs that struggle sack their managers during the season.</p>')
    + (G.abroad.length && G.round < 3 ? list('Offers from abroad', G.abroad.map((a, i) => `<div class="up"><div class="row">${flag3(LEAGUES[a.lg])}<div><b>${nameAt(a.lg, a.n)}</b><p class="sm dim">${a.d}, ${LEAGUES[a.lg].n}</p></div></div>${btn('abroad:' + i, 'Accept', 'mini')}</div>`).join('') + '<p class="sm dim">Open until round 3. The new country starts with the squads as they are today.</p>') : ''));
}
function clubSheet(id) {
  const c = club(id); open(`<div class="row" style="margin-bottom:12px">${crest(c).replace('class="crest"', 'class="crest" style="width:52px;height:62px;flex:none"')}<div class="grow"><h2>${c.name}</h2><p class="dim">${c.ground}, ${c.land || `${ord(place(id))} in ${theDiv(divs()[c.div])}`}</p></div><button class="x" data-act="close" aria-label="Close">${X}</button></div>${squad(id).sort((a, b) => ['GK', 'DF', 'MF', 'FW'].indexOf(a.pos) - ['GK', 'DF', 'MF', 'FW'].indexOf(b.pos) || ratingShown(b) - ratingShown(a)).map(p => prow(p, id >= 1000 ? 'far' : (id === G.me ? 'info:' : 'buy:') + p.id, `<b>${cash(id === G.me || id >= 1000 ? value(p) : deal(p.id).price)}</b>`)).join('')}`);
}
const form = c => { const t = table(club(c).div).find(t => t.id === c); return t.f.length ? t.f.join(' ') : 'No games yet'; };
const offerCard = o => { const p = G.P[o.id]; return `<div class="offer stack"><p><b>${club(o.c).name}</b> offer <b>${cash(o.fee)}</b> for ${p.n} (${p.st}, ${ovr(p)}). Worth ${cash(value(p))}.</p><div class="g2">${btn('sell:' + o.id, 'Accept')}${btn('reject:' + o.id, 'Reject', 'alt')}</div></div>`; };
const talkCard = t => { const p = G.P[t.id]; return `<div class="offer stack"><p><b>${p.n}</b> (${trait(p).n.toLowerCase()}) ${t.k === 'free' ? 'has an offer.' : 'is at your door.'} ${t.k === 'free' ? `${club(t.c).name} want to sign them for free when their contract ends this season. Without a new contract they will say yes ${(n => G.round >= rounds() ? 'when the new season starts' : n > 1 ? `in ${n} matches` : 'after the next match')(t.r + 3 - G.round)}.` : t.k === 'play' ? '“I need to be playing, boss.”' : '“I want to test myself at a bigger club.”'}</p><div class="${t.k === 'free' ? 'g2' : 'g3'}">${REPLY[t.k].map(([k, l], i) => btn(`answer:${p.id}:${k}`, l, i ? 'alt' : '')).join('')}</div></div>`; };
const count = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
function inbox() { // everything waiting for an answer, in one place
  if (!G.offers.length && !G.talks.length) return close();
  open(head('Waiting for your answer') + `<div id="inbox" class="cards">${G.offers.map(offerCard).join('')}${G.talks.map(talkCard).join('')}</div>`);
}
const answered = () => { render(); if (!sheet.hidden && sheet.querySelector('#inbox')) inbox(); };

/* ---------- the transfer lists ---------- */
let tm = 'buy', by = 'ovr', flip = false; // which list, sorted by what, and whether the order is turned round
const SORT = { ovr: ['Rating', p => -ratingShown(p)], price: ['Price', p => p.c === G.me ? value(p) : deal(p.id).price], age: ['Age', p => p.age] };
const inOrder = L => L.map(p => [SORT[by][1](p) * (flip ? -1 : 1), -ratingShown(p), p]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]);
const sorter = () => { const up = (by === 'ovr') === flip; return `<div class="row sorts"><span class="sm dim">Sort by</span>${Object.entries(SORT).map(([k, [t]]) => `<button data-act="by:${k}" aria-pressed="${k === by}" ${k === by ? `aria-label="${t}, ${up ? 'lowest' : 'highest'} first"` : ''}>${t}${k === by ? `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="${up ? 'M6 10V2M2.5 5.500L6 2l3.500 3.500' : 'M6 2v8M2.500 6.500L6 10l3.500-3.500'}"/></svg>` : ''}</button>`).join('')}</div>`; };
const forSale = p => { const m = deal(p.id); return prow(p, 'buy:' + p.id, `<b>${cash(m.price)}</b><br><span class="dim">${m.c < 0 ? 'No club' : club(m.c).sh}${m.ap ? '' : ', for sale'}</span>`); };
let query = '';
const flat = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), esc = s => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
function found() {
  const q = flat(query.trim()); if (q.length < 2) return ''; const L = Object.values(G.P).filter(p => p.c >= 0 && p.c !== G.me && (flat(p.n).includes(q) || flat(club(p.c).name).includes(q))).sort((a, b) => ratingShown(b) - ratingShown(a)).slice(0, 30);
  return (L.length > 1 ? sorter() : '') + inOrder(L).map(forSale).join('') || '<p class="dim">No player or club by that name in this country.</p>';
}
let newsAll = false;
const SCREEN = {
  home() {
    const f = nextFix(), c = me(), pos = place(G.me), T = table(c.div), i = Math.max(0, Math.min(T.length - 5, pos - 3)), lastF = G.fix.find(x => x.r === G.round - 1 && (x.h === G.me || x.a === G.me));
    const where = i => club(i).land || `${ord(place(i))}${f.k && club(i).div !== c.div ? ` in ${divs()[club(i).div]}` : ''}`, comp = f && f.k && G.cups.find(x => x.k === f.k), g1 = f && f.two && f.ko.agg;
    const top = f ? `<div class="hero">${heroArt(!!comp)}<div><div class="row" style="padding:14px 16px 0">${comp ? `<div class="grow"><h2>${cupName(comp)}</h2><p class="sm">${stageName(comp, f.st)}, ${ground(f)}</p></div>` : `<h2 class="grow">Round ${G.round + 1} of ${rounds()}</h2><span class="sm r">${club(f.h).ground}</span>`}</div><div class="tie"><div>${crest(club(f.h))}<h3>${club(f.h).name}</h3><span class="sm">${where(f.h)}, rated ${Math.round(strength(f.h))}</span></div><span class="v">v</span><div>${crest(club(f.a))}<h3>${club(f.a).name}</h3><span class="sm">${where(f.a)}, rated ${Math.round(strength(f.a))}</span></div></div></div></div>${g1 ? `<p class="leg">First leg: ${club(f.a).name} ${g1[1]}–${g1[0]} ${club(f.h).name}</p>` : ''}<div class="pad" style="background:#287d42">${btn('play', 'Go to match')}<div style="margin-top:10px">${seg('seeing', set.speed ? 1 : 0, [[1, 'Full match'], [0, 'Highlights']])}</div></div>${tipRow()}`
      : `<div class="hero strip" style="height:104px">${heroArt()}</div><div class="pad" style="background:var(--deep)"><h1>Season ${G.season} is over</h1><p style="margin-top:8px;font-size:18px">You finished ${ord(pos)} in ${theDiv(divs()[c.div])}.${(L => L.length ? ` You won the ${L.join(' and the ')}.` : '')(G.cups.filter(x => x.w === G.me).map(cupName))}</p></div><div class="pad" style="background:#287d42">${btn('season', 'See the season review')}</div>`;
    return top + `<div class="stats"><div><b>${ord(pos)}</b><span>Target ${ord(G.exp)}</span></div><div><b class="${c.money < 0 ? 'bad' : ''}">${cash(c.money)}</b><span>Balance</span></div><div><b>${G.lr || lastF ? (([x, y]) => `${x > y ? 'W' : x < y ? 'L' : 'D'} ${x}–${y}`)(G.lr || (lastF.h === G.me ? [lastF.hs, lastF.as] : [lastF.as, lastF.hs])) : '–'}</b><span>Last result</span></div></div>`
      + (n => n ? `<button class="wait" data-act="inbox"><span class="grow"><b>Waiting for your answer</b>${[G.offers.length && count(G.offers.length, 'transfer offer'), G.talks.length && count(G.talks.length, 'player request')].filter(Boolean).join(' and ')}</span><span class="num">${n}</span></button>` : '')(G.offers.length + G.talks.length)
      + (n => n ? `<button class="tip" data-act="cons"><span class="grow"><b>Contracts</b>${n === 1 ? 'One of your players has a contract that ends' : `${n} of your players have contracts that end`} this season.</span><span class="more">See</span></button>` : '')(ending().length)
      + (G.nr ? `<button class="tip" data-act="reports"><span class="grow"><b>Scouts</b>${count(G.nr, 'new report')} for you to read.</span><span class="more">See</span></button>` : '')
      + `<div class="sec"><h2>${divs()[c.div]}</h2><span class="sm dim">Form ${form(G.me)}</span></div>${tbl(T.slice(i, i + 5), c.div, i)}`
      + `<div class="sec"><h2>News</h2></div><ul class="list" style="padding:0 16px 8px">${G.news.slice(0, newsAll ? 10 : 3).map(n => `<li><span class="${n.k}">${n.t}</span> <span class="sm dim">${n.r ? 'Round ' + n.r : 'Pre-season'}</span></li>`).join('')}</ul>${G.news.length > 3 ? `<div style="padding:0 16px 12px">${btn('news', newsAll ? 'Show less' : 'Older news', 'alt mini')}</div>` : ''}`
      + `<button class="chair" data-act="chair">${face()}<span class="grow"><b>${chair().n}, chairman</b><span class="say">“${chairSays()}”</span><span class="row sm"><span>Confidence ${Math.round(G.board)}%</span><span class="grow">${bar(G.board)}</span></span></span></button><div class="pad" style="padding-top:4px">${goalsList()}</div>`;
  },
  squad() {
    const c = me(), F = FORMS[c.form], o = G.order.map(i => G.P[i]);
    return `<div class="pad stack" style="padding-bottom:12px"><div class="row"><h1 class="grow">Squad</h1>${btn('auto', 'Pick best', 'alt mini')}</div><div class="scroll" data-keep="form">${Object.keys(FORMS).map(f => `<button data-act="form:${f}" aria-pressed="${f === c.form}">${f}</button>`).join('')}</div></div>
<div class="pitch"><svg viewBox="0 0 100 113" preserveAspectRatio="none"><path d="M3 3H97V110H3zM3 45H97M24 110V88H76V110M38 110V101H62V110M24 3V16H76V3"/><circle cx="50" cy="45" r="11"/></svg>${F.map(([r, x, d], i) => { const p = o[i]; return p ? `<button class="slot ${sel === p.id ? 'sel' : ''}" style="left:${11 + x * 78}%;top:${89 - d * 98}%" data-act="slot:${p.id}" aria-label="${p.n}, ${spotOf(r, x, d)}">${kit(c, p.no, r === 'GK')}<i class="sp">${spotOf(r, x, d)}</i><em class="${ok(p) ? fitCls(p, r, spotOf(r, x, d)) : 'off'}">${Math.round(rate(p, r, spotOf(r, x, d)))}</em><b class="ell">${last(p)}</b></button>` : ''; }).join('')}</div>
<div class="pad" style="background:var(--deep)">${sel ? `<div class="row"><span class="grow">Tap another player to swap with <b>${G.P[sel].n}</b>.</span>${btn('info:' + sel, 'Profile', 'mini')}</div>` : '<p class="dim">Tap a player, then tap another to swap them. A yellow rating means it is not their best position. Red means well out of position, or unavailable.</p>'}</div>
<div class="pad stack"><div><h2>Tactics</h2><p class="dim" style="margin-top:4px">${(t => t[0].toUpperCase() + t.slice(1))(inWords(c.tac))}${(n => n ? `, ${count(n, 'role')}` : '')(Object.values(c.roles).filter(Boolean).length)}.</p></div>${btn('tacs', 'Tactics, roles and set pieces')}<div class="g2">${btn('work', 'Training', 'alt')}${btn('cons', `Contracts${(n => n ? `, ${n} ending` : '')(ending().length)}`, 'alt')}</div></div>
<div class="sec"><h2>Bench</h2><span class="sm dim">Seven travel</span></div>${o.slice(11, 18).map(p => prow(p, 'slot:' + p.id, '', sel === p.id ? 'sel' : '')).join('')}
${o.length > 18 ? `<div class="sec"><h2>Reserves</h2></div>${o.slice(18).map(p => prow(p, 'slot:' + p.id, '', sel === p.id ? 'sel' : '')).join('')}` : ''}${(L => L.length ? `<div class="sec"><h2>Out on loan</h2><span class="sm dim">Until the season ends</span></div>${L.map(l => prow(G.P[l.id], 'info:' + l.id, `${club(G.P[l.id].c).sh}<br><span class="dim">${G.P[l.id].ap - l.ap} played</span>`)).join('')}` : '')(loansOut())}<div class="pad"></div>`;
  },
  league() {
    if (div === null) div = me().div; let body;
    if (sub === 'table') body = tbl(table(div), div, 0) + `<p class="pad sm dim">${(n => div ? `Top ${n} go up.` : `Bottom ${n} go down.`)(movers() === 3 ? 'three' : 'two')}${div && G.lg === 'esp' && RESERVES.length ? ' Reserve sides cannot be promoted.' : ''}${!div && G.lg ? ` The top four reach the ${WORLD.euro.cl[0]}. Fifth to seventh, or the cup winners, reach the ${WORLD.euro.el[0]}.` : ''}</p>`;
    else if (sub === 'fix') body = [...G.fix.filter(f => f.h === G.me || f.a === G.me).map(f => [f.r + .5, `Round ${f.r + 1}`, f]), ...G.cups.flatMap(c => c.f.filter(f => mineIn(c, f)).map(f => [slot(c, f[0]), `${cupName(c)}, ${stageName(c, f[0]).toLowerCase()}`, rowFix(f)]))].sort((a, b) => a[0] - b[0]).map(([, t, f]) => `<div class="sec" style="padding:12px 16px 4px"><span class="sm dim">${t}</span></div>${fx(f)}`).join('');
    else if (sub === 'cup') body = cupPage();
    else { const L = k => Object.values(G.P).filter(p => p.c >= 0 && club(p.c).div === div && p[k] > 0).sort((a, b) => b[k] - a[k] || a.ap - b.ap).slice(0, 10); body = [['g', 'Goals'], ['a', 'Assists']].map(([k, t]) => `<div class="sec"><h2>${t}</h2></div>${L(k).map(p => `<button class="pl" data-act="info:${p.id}"><span class="pos">${p.st}</span><span><b class="ell" style="display:block">${p.n}</b><span class="sm dim">${club(p.c).name}</span></span><span></span><span class="num">${p[k]}</span></button>`).join('') || '<p class="pad dim">Nobody yet. The season has just started.</p>'}`).join(''); }
    return `<div class="pad stack"><h1>League</h1>${seg('sub', sub, [['table', 'Table'], ['fix', 'Fixtures'], ['cup', 'Cups'], ['top', 'Players']])}${sub === 'table' || sub === 'top' ? seg('div', div, divs().map((n, i) => [i, n])) : ''}</div>${body}`;
  },
  market() {
    const mine = squad(G.me), n = G.offers.length, on = p => G.listed.includes(p.id) || p.want, own = mine.filter(p => !loan(p.id));
    const topBit = `<div class="pad stack"><h1>Transfers</h1><div class="row"><span class="grow">Balance <b>${cash(me().money)}</b></span><span class="dim">${mine.length} of 30 players</span></div>${seg('tm', tm, [['buy', 'Buy'], ['sell', n ? `Sell, ${count(n, 'offer')}` : 'Sell'], ['short', G.short.length ? `Shortlist, ${G.short.length}` : 'Shortlist']])}`;
    if (tm === 'sell') {
      const L = mine.filter(on), state = p => { const o = G.offers.find(o => o.id === p.id); return o ? `<b class="good">${cash(o.fee)}</b><br><span class="dim">offered</span>` : `<b>${cash(value(p))}</b><br><span class="dim">${buyers(p, Math.min(p.sn === G.season ? p.pd : Infinity, value(p) * .75)).length ? 'no offer yet' : 'no club can pay'}</span>`; };
      return topBit + `</div>${n ? `<div class="sec"><h2>Offers for your players</h2></div><div class="cards pad" style="padding-top:4px">${G.offers.map(offerCard).join('')}</div>` : ''}
<div class="sec"><h2>On your list</h2><span class="sm dim">${count(L.length, 'player')}</span></div>${inOrder(L).map(p => prow(p, 'info:' + p.id, state(p))).join('') || '<p class="pad dim" style="padding-top:4px">Nobody is listed. Tap a player below, then List for sale. Offers arrive after matches.</p>'}
<div class="sec" style="padding-bottom:4px"><h2>Rest of your squad</h2></div><div class="pad" style="padding-block:0 8px">${sorter()}</div>${inOrder(own.filter(p => !on(p))).map(p => prow(p, 'info:' + p.id, `<b>${cash(value(p))}</b><br><span class="dim">worth</span>`)).join('')}<div class="pad"></div>`;
    }
    if (tm === 'short') { const L = G.short.map(i => G.P[i]); return topBit + `${L.length > 1 ? sorter() : ''}</div>${inOrder(L).map(forSale).join('') || '<p class="pad dim" style="padding-top:0">Nobody saved yet. Open any player at another club and tap Add to shortlist.</p>'}<div class="pad"></div>`; }
    if (kd === 'scout') return topBit + scoutPage();
    const lv = strength(G.me), at = p => mk === 'all' || p.st === mk || p.pos === mk, L = kd === 'free' ? inOrder(Object.values(G.P).filter(p => canFree(p) && at(p) && ovr(p) <= lv + (p.pe === 'ambitious' ? 5 : 9) && ovr(p) > lv - 9)) : kd === 'loan' ? inOrder(lendable().filter(at)) : inOrder(G.market.map(m => G.P[m.id]).filter(p => p && at(p)));
    return topBit + `${seg('kd', kd, [['sale', 'For sale'], ['loan', 'Borrow'], ['free', 'Free'], ['scout', 'Scouts']])}${kd === 'sale' ? `<label class="find"><span>Find any player</span><input id="q" type="search" autocomplete="off" placeholder="Name or club" value="${esc(query)}"></label><div id="res">${found()}</div>` : ''}${posRow('mk', mk)}${sorter()}</div>${kd === 'loan' ? L.map(p => prow(p, 'buy:' + p.id, `<b>${cash(loanFee(p))}</b><br><span class="dim">${club(p.c).sh}, loan fee</span>`)).join('') || `<p class="pad dim">${loansOpen() ? 'No club has a player like this to lend.' : 'Loans are closed for the last five rounds. They open again next season.'}</p>` : kd === 'free' ? L.map(p => prow(p, 'buy:' + p.id, `<b>${cash(askPay(p, signFor(p), 'free'))}</b> a week<br><span class="dim">${club(p.c).sh}</span>`)).join('') || `<p class="pad dim">${openNow() ? 'Nobody here near your level is running out of contract now.' : `From round ${Math.ceil(rounds() / 2) + 1}, players in the last season of their contract can agree to join you for free. They arrive when the season ends.`}</p>` : L.map(forSale).join('') || '<p class="pad dim">Nobody in this position is for sale now. New players are listed after every match, or you can send a scout to look for one.</p>'}${kd !== 'sale' ? '' : '<p class="pad sm dim">The list changes after every match.</p>'}${G.moves.length ? `<div class="sec"><h2>Moves between clubs</h2></div><ul class="list" style="padding:0 16px 24px">${G.moves.map(m => `<li class="row"><span class="grow"><b>${m.n}</b><br><span class="sm dim">${m.a} to ${m.b}</span></span><b>${m.f ? cash(m.f) : 'Free'}</b></li>`).join('')}</ul>` : ''}`;
  },
  club() {
    const c = me(), f = G.fin[0], w = squad(G.me).reduce((t, p) => t + pay(p), 0);
    const U = [['stad', 'Stadium', `${c.cap.toLocaleString('en-GB')} seats. More gate money at home.`], ['tg', 'Training ground', 'Players improve and recover faster.'], ['ya', 'Academy', 'Better youngsters each summer.']];
    return `<div class="hero strip" style="height:104px">${heroArt()}</div><div class="clubid">${crest(c).replace('class="crest"', 'class="crest" style="width:84px;height:98px;flex:none"')}<div class="grow"><h1>${c.name}</h1><p>${c.ground}, season ${G.season}</p></div></div>
<div class="pad stack"><h2>Training focus</h2>${seg('train', G.train, [['fit', 'Fitness'], ['att', 'Attack'], ['def', 'Defence'], ['tec', 'Passing']])}<p class="sm dim">${{ fit: 'Faster recovery between matches, with gains in pace and strength.', att: 'Gains in shooting and dribbling.', def: 'Gains in defending and strength.', tec: 'Gains in passing and dribbling.' }[G.train]}</p>${btn('work', 'Individual training and coaches', 'alt')}</div>
<div class="pad"><h2 style="margin-bottom:10px">Facilities</h2>${U.map(([k, t, d]) => `<div class="up"><div><h3>${t}</h3><p class="sm dim">${d}</p><div class="pips" aria-label="Level ${c[k]} of 6">${[1, 2, 3, 4, 5, 6].map(i => `<i class="${i <= c[k] ? 'on' : ''}"></i>`).join('')}</div></div>${c[k] < 6 ? `<button class="btn mini" data-act="up:${k}" ${c.money < upCost(k) ? 'disabled' : ''}>${cash(upCost(k))}</button>` : '<span class="dim">Complete</span>'}</div>`).join('')}</div>
<div class="pad"><h2 style="margin-bottom:10px">Money</h2>${f ? `<ul class="list">${[['Gate receipts', f.gate, f.att ? f.att.toLocaleString('en-GB') + ' fans' : 'Away'], ['Sponsors', f.sponsor, ''], ['Wages', -f.wages, ''], ['Facilities and staff', -f.up, '']].map(([t, v, n]) => `<li class="row"><span class="grow">${t} <span class="sm dim">${n}</span></span><b class="${v < 0 ? 'bad' : v ? 'good' : ''}">${cash(v)}</b></li>`).join('')}<li class="row"><b class="grow">Last week</b><b>${cash(f.gate + f.sponsor - f.wages - f.up)}</b></li></ul>` : `<p class="dim">Weekly wages are ${cash(w)}. Income arrives after your first match.</p>`}</div>
${G.hist.length ? `<div class="pad"><h2 style="margin-bottom:6px">History</h2><ul class="list">${G.hist.map(h => `<li>Season ${h.season}: ${ord(h.pos)} with ${h.cn}, ${h.dn}${(L => L.length ? `. <span class="gold">Won the ${L.map(x => x[0]).join(' and the ')}</span>` : '')((h.cups || []).filter(x => x[2]))}</li>`).join('')}</ul></div>` : ''}
<div class="pad stack"><h2>Your career</h2><p class="dim">Reputation ${Math.round(G.rep)} of 100. ${G.jobs.length + (G.round < 3 ? G.abroad.length : 0) || 'No'} job${G.jobs.length + (G.round < 3 ? G.abroad.length : 0) === 1 ? '' : 's'} open to you now.</p>${btn('career', 'Look for a new club')}</div>
<div class="pad"><h2 style="margin-bottom:10px">Difficulty</h2>${hardRow()}</div>
${c.own ? `<div class="pad stack"><h2>Your own club</h2>${btn('ownedit', 'Change name, colours or badge', 'alt')}</div>` : ''}
<div class="pad stack">${btn('sound', set.sound ? 'Turn sound off' : 'Turn sound on', 'alt')}${btn('help', 'How to play', 'alt')}${btn('move', 'Move this career to another device', 'alt')}${btn('quit', 'Back to title', 'alt')}${G.lg ? CREDIT : ''}</div>`;
  }
};
const tbl = (T, d, off) => { const up = d === 1 ? goingUp(table(1)) : [], N = size(d); return `<table><thead><tr><th>#</th><th>Club</th><th>P</th><th>GD</th><th>Pts</th></tr></thead><tbody>${T.map((t, i) => { const n = off + i, c = club(t.id); return `<tr class="${t.id === G.me ? 'me' : ''} ${up.includes(t.id) ? 'zone' : d === 0 && G.lg && n < 4 ? 'zone' : d === 0 && n >= N - movers() ? 'drop' : ''}"><td>${n + 1}</td><td><button class="row" style="gap:8px;width:100%" data-act="clubinfo:${t.id}">${crest(c)}<span class="ell">${c.name}</span></button></td><td>${t.p}</td><td>${t.gf - t.ga > 0 ? '+' : ''}${t.gf - t.ga}</td><td>${t.pts}</td></tr>`; }).join('')}</tbody></table>`; };
const rowFix = f => ({ h: f[1], a: f[2], hs: f[3], as: f[4], ph: f[5], pa: f[6], et: f[7] });
const ground = f => f.nt ? (f.k === 'dom' && HOME_CUP[G.lg] || [0, 'Neutral ground'])[1] : club(f.h).ground;
function cupState(c, brief) { // where you stand in a competition, in a few words
  if (!c) return ''; if (c.w === G.me) return brief ? 'Winners' : `You won the ${cupName(c)}.`; const last1 = Math.max(-1, ...c.f.filter(f => mineIn(c, f)).map(f => f[0])), at = i => stageName(c, i).toLowerCase();
  if (c.w === undefined && c.on.includes(G.me)) return brief ? stageName(c, Math.max(last1, c.st)) : last1 < c.st ? `You come in at the ${at(c.st + (c.k === 'dom' ? 1 : 0))}.` : `You are in the ${c.k !== 'dom' && c.st < 6 ? 'league phase' : at(c.st).replace(/, .*/, '')}.`;
  return last1 < 0 ? (brief ? 'Not in it' : 'You are not in this one.') : brief ? 'Out' : c.k !== 'dom' && last1 < 6 ? 'You went out in the league phase.' : `You went out in the ${at(last1).replace(/, .*/, '')}.`;
}
let ck = 'dom';
function cupPage() {
  if (!G.cups.length) return '<p class="pad dim">It is too late in the season to join the cups. They start again next season.</p>';
  const c = G.cups.find(x => x.k === ck) || G.cups[0], eu = c.k !== 'dom', T = eu ? phaseTable(c) : [], S1 = [...new Set(c.f.map(f => f[0]))].filter(s => s <= c.st || eu && s < 6 && c.f.some(f => f[0] === s && mineIn(c, f)) || s === c.st + 1).sort((a, b) => b - a);
  const when = s => { const r = slot(c, s); return r >= rounds() ? 'After the last round' : r <= G.round ? '' : `Before round ${r + 1}`; }, mine1 = L => [...L].sort((a, b) => mineIn(c, b) - mineIn(c, a));
  return `<div class="pad stack" style="padding-top:0">${G.cups.length > 1 ? seg('ck', c.k, G.cups.map(x => [x.k, WORLD.euro[x.k] ? WORLD.euro[x.k][1] : cupName(x)])) : ''}<div><h2>${cupName(c)}</h2><p class="dim">${c.w !== undefined && c.w !== G.me ? `${club(c.w).name} won it. ` : ''}${cupState(c)}</p></div></div>`
    + (eu ? `<table><thead><tr><th>#</th><th>Club</th><th>P</th><th>GD</th><th>Pts</th></tr></thead><tbody>${T.map((t, i) => `<tr class="${t.id === G.me ? 'me' : ''} ${i < 8 ? 'zone' : ''}"><td>${i + 1}</td><td><button class="row" style="gap:8px;width:100%" data-act="clubinfo:${t.id}">${crest(club(t.id))}<span class="ell">${club(t.id).name}</span></button></td><td>${t.p}</td><td>${t.gf - t.ga > 0 ? '+' : ''}${t.gf - t.ga}</td><td>${t.pts}</td></tr>`).join('')}</tbody></table><p class="pad sm dim">After six matchdays, the top eight reach the quarter-finals. Those and the semi-finals are played over two legs.</p>` : '')
    + S1.map(s => `<div class="sec"><h2>${stageName(c, s)}</h2><span class="sm dim">${when(s)}</span></div>${mine1(c.f.filter(f => f[0] === s)).map(f => fx(rowFix(f))).join('')}`).join('') + '<div class="pad"></div>';
}
const fx = f => `<div class="fx ${f.h === G.me || f.a === G.me ? 'me' : ''}"><span class="ell">${club(f.h).name}</span><b>${f.hs === undefined ? 'v' : f.hs + '–' + f.as}</b><span class="ell">${club(f.a).name}</span>${f.ph !== undefined && f.ph !== null ? `<small>${club(f.ph > f.pa ? f.h : f.a).name} win ${Math.max(f.ph, f.pa)}–${Math.min(f.ph, f.pa)} on penalties</small>` : f.et ? '<small>After extra time</small>' : ''}</div>`;
/* ---------- tactics: one sheet, used before a match and during it ---------- */
const TEAM = [
  ['ment', 'Mentality', ['Defend', 'Balanced', 'Attack'], ['Fewer goals at both ends. Good for a lead or a stronger opponent.', 'No extra risk either way.', 'More chances for you, and more for them.']],
  ['line', 'Defensive line', ['Deep', 'Normal', 'High'], ['Little space behind for fast strikers, but you create less.', 'A bit of cover, a bit of pressure.', 'Wins the ball sooner, but fast strikers can run in behind.']],
  ['press', 'Pressing', ['Stand off', 'Normal', 'High'], ['Saves energy for the end, but they play in peace.', 'Closes down in your own half.', 'Wins the ball higher up, but tires you, and long balls beat it.']],
  ['wide', 'Width', ['Narrow', 'Normal', 'Wide'], ['Compact with few chances either way. Struggles against wide teams.', 'Uses the whole pitch.', 'More chances and crosses, but more room for them. Best against narrow teams.']],
  ['tempo', 'Tempo', ['Slow', 'Normal', 'Fast'], ['Saves energy and calms the game, but makes fewer chances. Best against a deep line.', 'Mixes patience and speed.', 'More chances at both ends, and more tiring. Best against a high line.']],
  ['pass', 'Passing', ['Short', 'Mixed', 'Long'], ['Keeps the ball and allows less, but makes fewer chances.', 'Picks the best pass on.', 'Gets forward quickly and beats a high press, but gives the ball away.']],
  ['tackle', 'Tackling', ['Stay on feet', 'Normal', 'Hard'], ['Far fewer fouls and cards, but you win the ball less.', 'Players tackle when the chance is there.', 'Wins the ball more, but gives away free kicks, cards and penalties.']],
  ['brk', 'When you win the ball', ['Keep it', 'Mixed', 'Break fast'], ['Players hold their shape. Safer, but fewer chances.', 'Players choose for themselves.', 'Forwards stay up and run at once, so you defend with fewer players.']],
  ['focus', 'Attack through', ['Left', 'Mixed', 'Right', 'Middle'], ['Good if your left side can beat their man. If not, it is easy to read.', 'The ball goes wherever there is space.', 'Good if your right side can beat their man. If not, it is easy to read.', 'Plays through midfield, but they will crowd the middle.']]
];
const word = (k, v) => TEAM.find(t => t[0] === k)[2][v + 1].toLowerCase(), WORD = { ment: v => ['defending', '', 'attacking'][v + 1], line: v => word('line', v) + ' line', press: v => v < 0 ? 'standing off' : 'high press', wide: v => word('wide', v), tempo: v => word('tempo', v) + ' tempo', pass: v => word('pass', v) + ' passing', tackle: v => v > 0 ? 'hard tackling' : 'careful tackling', brk: v => v > 0 ? 'breaking fast' : 'keeping the ball', focus: v => v > 1 ? 'through the middle' : `down the ${word('focus', v)}` };
const inWords = t => TEAM.filter(([k]) => t[k]).map(([k]) => WORD[k](t[k])).join(', ') || 'balanced in everything';
const clash = t => t.press > 0 && t.line < 0 ? 'Pressing high with a deep line leaves a hole in midfield.' : t.press < 0 && t.line > 0 ? 'A high line needs pressure on the ball. Standing off gives them time to pick a pass.' : t.ment < 0 && t.wide > 0 ? 'Defending while spread wide leaves gaps between your players.' : t.ment < 0 && t.line < 0 ? 'Defend with a deep line is very safe, but leaves few players to attack with.' : '';
const FIT = n => n > 2 ? ['An excellent plan', 'good'] : n > 1 ? ['A very good plan', 'good'] : n > 0 ? ['A good plan', 'good'] : n < 0 ? ['A poor plan', 'bad'] : ['No advantage yet', ''];
/* how well the plan answers this opponent, in words */
function fitBox(t, all, name) {
  const f = planFit(t, all), [w, c] = FIT(f.n); return `<div class="hint" id="fit"><b class="${c}">${w}</b> against ${name}. ${all.length ? `You are using ${f.use.length} of ${count(all.length, 'tip')}.` : 'They have no clear weakness.'}${f.wrong.map(a => `<br><span class="bad">${a[3]}</span>`).join('')}</div>`;
}
const TABS = { shape: 'Positions', team: 'Team', roles: 'Roles', kicks: 'Set pieces', mark: 'Man-mark', plans: 'Plans' };
let tt = 'team', rSel = null;
/* the same questions and answers whether the match is on or not */
function board0() {
  if (M) { const t = M.teams[us]; const o = M.teams[1 - us], e = q => M.side(q).map(a => ({ p: a.p, role: a.role, x: a.fx })); return { live: true, foe: o.club.name, all: answers(o.tac, e(us), e(1 - us)), form: t.form, tac: t.tac, roles: t.roles, sets: t.sets, mark: t.mark || 0, xi: M.side(us).sort((a, b) => a.i - b.i).map(a => ({ p: a.p, role: a.role, x: a.fx, sp: spotOf(a.role, a.fx, a.d) })), foes: M.side(1 - us).map(a => ({ p: a.p, role: a.role, sp: spotOf(a.role, a.fx, a.d), note: `${Math.round(a.en)}% energy${a.g ? `, ${count(a.g, 'goal')}` : ''}` })) }; }
  const c = me(), f = nextFix(), opp = f ? (f.h === G.me ? f.a : f.h) : -1;
  const s = opp < 0 ? null : scout(opp); return { foe: s && club(opp).name, all: s ? s.all : [], form: c.form, tac: c.tac, roles: c.roles, sets: c.sets, mark: who(c.mark) && who(c.mark).c === opp ? c.mark : 0, xi: FORMS[c.form].map(([r, x, d], i) => ({ p: G.P[G.order[i]], role: r, x, sp: spotOf(r, x, d) })).filter(a => a.p), foes: !s ? [] : s.xi.map(p => ({ p, role: p.pos, sp: p.st, note: `pace ${p.pac}` })) };
}
const kept = () => { if (M) { keepMatch(true); mtac(); } else { save(); render(); tacSheet(); } };
const TAB = {
  shape: () => board() + `<h3>Formation</h3><div class="scroll" id="forms">${Object.keys(FORMS).map(f => `<button data-act="mform:${f}" aria-pressed="${f === M.teams[us].form}">${f}</button>`).join('')}</div>`,
  team: b => (b.foe ? fitBox(b.tac, b.all, b.foe) : '') + TEAM.map(([k, n, o, why]) => `<div><h3 style="margin-bottom:6px">${n}</h3>${seg(`ts:${k}`, b.tac[k], o.map((x, i) => [i - 1, x]))}<p class="sm dim why">${why[b.tac[k] + 1]}</p></div>`).join('') + (w => w ? `<p class="hint"><b>Watch out.</b> ${w}</p>` : '')(clash(b.tac)),
  roles: b => `<p class="hint">Tap a player to give them a job. Each one helps in one way and costs you in another.</p><div>${b.xi.map(({ p, role, x, sp }) => {
    const L = jobsFor(role, x), now = L.includes(b.roles[p.id]) ? b.roles[p.id] : '';
    return `<button class="pl" data-act="rsel:${p.id}" aria-expanded="${rSel === p.id}"><span class="pos">${sp}</span><span><b class="ell" style="display:block">${p.n}</b><span class="sm ${now ? 'gold' : 'dim'}">${now ? JOBS[now].n : 'No special role'}</span></span><span></span><span class="num">${Math.round(rate(p, role, sp))}</span></button>${rSel === p.id ? `<div class="opts">${['', ...L].map(k => `<button data-act="rset:${p.id}:${k}" aria-pressed="${k === now}"><b>${k ? JOBS[k].n : 'No special role'}</b><span class="sm">${k ? `${JOBS[k].up}, but ${JOBS[k].down}.` : 'Does a bit of everything.'}</span></button>`).join('')}</div>` : ''}`; }).join('')}</div>`,
  kicks: b => [['cor', 'Corners', 'passing', 'Good passing finds a team-mate, but the taker is not in the box to head it.'], ['fk', 'Free kicks near goal', 'shooting and passing', 'Good shooting and passing scores more, but a tired player strikes it worse.'], ['pen', 'Penalties', 'shooting', 'Good shooting scores more, but low morale makes a miss likelier.']].map(([k, n, what, why]) => {
    const L = b.xi.filter(a => a.role !== 'GK').map(a => a.p).sort((p, q) => KICK[k](q) - KICK[k](p)), id = L.some(p => p.id === b.sets[k]) ? b.sets[k] : 0;
    return `<label class="find"><span class="hd">${n}</span><select data-kick="${k}"><option value="0" ${id ? '' : 'selected'}>Best available: ${L.length ? last(L[0]) : ''}</option>${L.map(p => `<option value="${p.id}" ${p.id === id ? 'selected' : ''}>${last(p)}, ${what} ${Math.round(KICK[k](p))}</option>`).join('')}</select><p class="sm dim why">${why}</p></label>`; }).join(''),
  mark: b => { const by = M && M.mkr[us]; return `<p class="hint">${b.mark && by ? `<b>${last(by.p)}</b> is following ${last(who(b.mark))}. ` : ''}One of your players follows this opponent everywhere. That player does less, but your marker is pulled out of place and the others get more room.</p><div class="opts">${[{ p: null }, ...b.foes.filter(a => a.role !== 'GK').sort((x, y) => ovr(y.p) - ovr(x.p))].map(({ p, sp, note }) => `<button data-act="mset:${p ? p.id : 0}" aria-pressed="${(p ? p.id : 0) === b.mark}"><b>${p ? p.n : 'Nobody'}</b><span class="sm">${p ? `${sp}, rated ${ovr(p)}, ${note}` : 'Everyone keeps their shape.'}</span></button>`).join('')}</div>`; },
  plans: b => `<div><h3 style="margin-bottom:6px">Ready-made</h3><div class="ready">${PLANS.map((p, i) => `<button data-act="ready:${i}" aria-pressed="${i === samePlan(b.tac)}">${p[0]}</button>`).join('')}</div><p class="sm dim why">${samePlan(b.tac) < 0 ? 'You are using your own mix.' : PLANS[samePlan(b.tac)][1]} These change the team settings only.</p></div><h3>Your own</h3><p class="hint">Keep three set-ups and switch in one tap, even during a match. Each holds the formation, team settings and roles.</p>${G.plans.map((p, i) => `<div class="plan"><div><h3>Tactic ${i + 1}${p ? `, ${p.form}` : ''}</h3><p class="sm dim">${p ? inWords(p.tac) + (n => n ? `, ${count(n, 'role')}` : '')(Object.values(p.roles).filter(Boolean).length) : 'Empty'}</p></div><div class="g2">${p ? btn('puse:' + i, 'Use') : ''}${btn('psave:' + i, p ? 'Replace' : 'Save current', 'alt')}</div></div>`).join('')}`
};
function tacSheet(note) {
  const b = board0(), same = sheet.querySelector('#tabs'), y = same && same.dataset.t === tt ? sheet.scrollTop : 0, x = same ? same.scrollLeft : 0, fx = sheet.querySelector('#forms')?.scrollLeft || 0;
  if (tt === 'shape' && !M) tt = 'team';
  open(head(note ? 'Red card' : 'Tactics') + `<div class="stack"><div class="scroll" id="tabs" data-t="${tt}">${Object.entries(TABS).filter(([k]) => M || k !== 'shape').map(([k, n]) => `<button data-act="tt:${k}" aria-pressed="${k === tt}">${n}</button>`).join('')}</div>${note && tt === 'shape' ? `<p>${note}</p>` : ''}${TAB[tt](b)}${M && M.subs[us] > 0 && M.bench(us).length ? btn('msub', `Make a sub (${M.subs[us]})`, 'alt') : ''}${btn('close', !M ? 'Done' : M.waiting ? 'Back to half-time' : 'Back to the match')}</div>`);
  const T = $('#tabs'), on = T.querySelector('[aria-pressed=true]'); T.scrollLeft = x; if (on.offsetLeft + on.offsetWidth > T.scrollLeft + T.clientWidth + T.offsetLeft || on.offsetLeft - T.offsetLeft < T.scrollLeft) T.scrollLeft = on.offsetLeft - T.offsetLeft - 40;
  if ($('#forms')) $('#forms').scrollLeft = fx; sheet.scrollTop = y;
}
/* ---------- the assistant ---------- */
const foe = () => { const f = nextFix(); return f ? (f.h === G.me ? f.a : f.h) : -1; };
const tipRow = () => { const c = foe(), s = scout(c); return `<button class="tip" data-act="scout"><span class="grow"><b>Assistant’s tip</b>${club(c).name} ${s.way}. ${s.tips[0][2]}</span><span class="more">Report</span></button>`; };
function scoutSheet() {
  const c = foe(); if (c < 0) return; const s = scout(c), k = club(c), pace = v => Math.round(v);
  open(`<div class="row" style="margin-bottom:12px">${crest(k).replace('class="crest"', 'class="crest" style="width:52px;height:62px;flex:none"')}<div class="grow"><h2>${k.name}</h2><p class="dim">${s.form}, rated ${Math.round(strength(c))} to your ${Math.round(strength(G.me))}</p></div><button class="x" data-act="close" aria-label="Close">${X}</button></div><div class="stack"><p>They ${s.way}: ${inWords(s.tac)}.</p>${fitBox(me().tac, s.all, k.name)}
<div><h3 style="margin-bottom:6px">What to try</h3><ul class="list">${s.tips.map(([key, v, t]) => `<li class="row"><span class="grow">${t}</span>${key && me().tac[key] !== v ? `<button class="btn mini alt" data-act="try:${key}:${v}">${TEAM.find(x => x[0] === key)[2][v + 1]}</button>` : key ? '<span class="good sm">Set</span>' : ''}</li>`).join('')}</ul></div>
<div><h3 style="margin-bottom:6px">Speed at the back</h3>${vsRow('Your fastest forward against their defence', s.ours ? s.ours.pac : 0, pace(s.theirBack))}${vsRow('Your defence against their fastest forward', pace(s.ourBack), s.quick ? s.quick.pac : 0)}</div>
<div><h3 style="margin-bottom:6px">Players to watch</h3><ul class="list">${s.stars.map(p => `<li class="row"><span class="grow"><b>${p.n}</b><br><span class="sm dim">${p.st}, rated ${ovr(p)}, pace ${p.pac}, shooting ${p.sho}</span></span><button class="btn mini alt" data-act="smark:${p.id}" aria-pressed="${me().mark === p.id}">${me().mark === p.id ? 'Marked' : 'Man-mark'}</button></li>`).join('')}</ul></div>${btn('tacs', 'Set your tactics')}</div>`);
}
/* what the numbers in this match are saying */
function advice() {
  const a = M.stats[us], b = M.stats[1 - us], t = M.teams[us], o = M.teams[1 - us], mine = M.side(us).filter(q => q.role !== 'GK'), en = mine.reduce((n, q) => n + q.en, 0) / mine.length, L = [], d = M.score[us] - M.score[1 - us], late = M.clock > 55;
  if ((b.thru || 0) > 2 && (b.thru || 0) > (a.thru || 0) && t.tac.line > -1) L.push(`They have run in behind you ${b.thru} times. A deeper line would help.`);
  const e = q => M.side(q).map(a => ({ p: a.p, role: a.role, x: a.fx })), all = answers(o.tac, e(us), e(1 - us)), f = planFit(t.tac, all);
  for (const x of f.wrong) L.push(x[3]); for (const x of all) if (x[0] !== 'ment' && !f.use.includes(x) && !f.wrong.includes(x) && !(x[0] === 'line' && L.length && /run in behind/.test(L[0]))) L.push(x[2]);
  if (en < 66 && M.subs[us] > 0) { const q = [...mine].sort((x, y) => x.en - y.en)[0]; L.push(`${last(q.p)} is down to ${Math.round(q.en)}% energy. Think about a sub.`); }
  const hot = M.side(1 - us).sort((x, y) => y.g - x.g)[0]; if (hot && hot.g > 1 && t.mark !== hot.p.id) L.push(`${last(hot.p)} has ${hot.g} goals. Man-marking would slow them down.`);
  if (late && d > 0 && t.tac.ment > -1) L.push('You are ahead. Defend keeps the rest of the game quiet.');
  if (late && d < 0 && t.tac.ment < 1) L.push('You are behind. Attack brings more chances, at both ends.');
  return L.slice(0, 3).length ? L.slice(0, 3) : ['Nothing worries me. Keep going.'];
}
function facts() {
  const t = M.teams[1 - us], low = M.side(us).filter(q => q.role !== 'GK').sort((x, y) => x.en - y.en).slice(0, 3), top = M.side(1 - us).sort((x, y) => y.rt - x.rt).slice(0, 2);
  open(head('Match facts') + `<div class="stack"><div><h3 style="margin-bottom:6px">Your assistant says</h3><ul class="list">${advice().map(x => `<li>${x}</li>`).join('')}</ul></div><div>${scoreHead()}${mstats()}</div><div><h3 style="margin-bottom:4px">${t.club.name} now</h3><p>${t.form}, ${inWords(t.tac)}. ${top.map(q => `${last(q.p)} ${clamp(q.rt, 3.5, 10).toFixed(1)}`).join(' and ')} are their best so far.</p></div><div><h3 style="margin-bottom:4px">Your most tired players</h3>${low.map(q => `<div class="attr" style="grid-template-columns:7em minmax(0,1fr) 3em"><span class="ell">${last(q.p)}</span>${bar(q.en)}<b>${Math.round(q.en)}</b></div>`).join('')}</div><div class="g2">${btn('mtac2', 'Change tactics')}${btn('close', M.waiting ? 'Half-time' : 'Back')}</div></div>`);
}
const nums = () => { const [a, b] = M.stats, t = a.poss + b.poss, L = M.side(us).filter(q => q.role !== 'GK'); return { po: t ? Math.round(a.poss / t * 100) : 50, sh: [a.shots, b.shots], xg: [a.xg.toFixed(1), b.xg.toFixed(1)], en: Math.round(L.reduce((n, q) => n + q.en, 0) / (L.length || 1)) }; };
function liveBar({ po, sh, xg, en } = nums()) { // possession and the numbers that matter, home side on the left like the score; yours is the yellow part
  const e = $('#live'); if (!e) return;
  const key = [po, ...sh, ...xg, en].join(); if (e.dataset.k === key) return; e.dataset.k = key;
  e.innerHTML = `<span class="po"><b>${po}%</b><i class="${us ? 'away' : ''}"><u style="width:${po}%"></u></i><b>${100 - po}%</b></span><span class="nums"><span>Shots <b>${sh.join('–')}</b></span><span>Exp. goals <b>${xg.join('–')}</b></span><span>Energy <b class="${en < 65 ? 'bad' : ''}">${en}%</b></span></span>`;
  e.setAttribute('aria-label', `Possession ${M.teams[0].club.name} ${po} percent. Shots ${sh.join(' to ')}. Your energy ${en} percent. Open match facts`);
}

const wk = n => n < 2e4 ? `£${(n / 1000).toFixed(1).replace('.0', '')}k` : cash(n); // weekly wages, exact enough to tell two offers apart
const endsWhen = p => (n => n <= 0 ? 'Ends this season' : n === 1 ? 'Ends next season' : `${n} more seasons`)(seasonsLeft(p));
const kinds = () => seg('kd', kd, [['sale', 'For sale'], ['loan', 'Borrow'], ['free', 'Free'], ['scout', 'Scouts']]);
function scoutPage() {
  const c = me(), n = freeScouts(), job = j => j.id ? `Watching ${G.P[j.id] ? G.P[j.id].n : 'a player'}` : `Looking for ${j.w === 'young' ? 'young talent' : j.w === 'cheap' ? 'players in budget' : 'the best players'}${j.pos === 'all' ? '' : `, ${(LINES[j.pos] || STYLES[j.pos][1]).toLowerCase()}`}`, cost = scoutCost(), L = G.kn.map(i => G.P[i]).filter(p => p && p.c !== G.me && !loan(p.id)).slice(0, 20);
  return `${kinds()}<div><h2>Your scouts</h2><ul class="list">${G.sj.map(j => `<li class="row"><span class="grow">${job(j)}</span><span class="dim">${count(j.t, 'match').replace('matchs', 'matches')} to go</span></li>`).join('')}${n > 0 ? `<li>${count(n, 'scout')} free</li>` : ''}</ul></div>${n > 0 ? btn('hunt', 'Send a scout to find players') : ''}${scoutsOf(c) < SCOUT_MAX ? `<button class="btn alt" data-act="hire" ${c.money < cost ? 'disabled' : ''}>Hire another scout, ${cash(cost)}</button>` : ''}</div>
<div class="sec"><h2>Reports</h2><span class="sm dim">Newest first</span></div>${L.map(p => prow(p, 'buy:' + p.id, `<b>${cash(deal(p.id).price)}</b><br><span class="dim">${GROW2[growth(p)]}</span>`)).join('') || '<p class="pad dim" style="padding-top:4px">No reports yet. Send a scout to find players, or open any player and have them watched.</p>'}<div class="pad"></div>`;
}
let hp = 'all', hw = 'now';
const huntSheet = () => open(head('Find players') + `<h3 style="margin-bottom:8px">Position</h3>${posRow('hp', hp)}<h3 style="margin:14px 0 8px">Kind of player</h3>${seg('hw', hw, Object.entries(HUNT).map(([k, v]) => [k, v[0]]))}<p style="margin:14px 0">The scout looks for ${HUNT[hw][1]}, and is back after three league matches with up to three names.</p>${btn('hunt2', 'Send the scout')}`);
function consSheet() {
  const L = squad(G.me).filter(p => !loan(p.id)).sort((a, b) => ovr(b) - ovr(a)), part = (t, f, say) => { const x = L.filter(f); return x.length ? `<h3 style="margin:16px 0 6px">${t}</h3>${say ? `<p class="sm dim" style="margin-bottom:6px">${say}</p>` : ''}<div>${x.map(p => prow(p, 'con:' + p.id, `<b>${wk(pay(p))}</b><br><span class="dim">a week</span>`)).join('')}</div>` : ''; };
  const inn = G.pre.filter(x => x.c === G.me).map(x => G.P[x.id]).filter(Boolean);
  open(head('Contracts') + `<p>You pay ${cash(squad(G.me).reduce((t, p) => t + pay(p), 0))} a week in wages. Tap a player to talk.</p>` + part('End this season', p => seasonsLeft(p) <= 0 && !going(p.id), openNow() ? 'Other clubs can sign them for free now.' : `They leave for nothing if you do nothing. Other clubs can approach them from round ${Math.ceil(rounds() / 2) + 1}.`) + part('Leaving for free', p => going(p.id)) + (inn.length ? `<h3 style="margin:16px 0 6px">Joining you for free</h3><div>${inn.map(p => prow(p, 'buy:' + p.id, club(p.c).sh)).join('')}</div>` : '') + part('End next season', p => seasonsLeft(p) === 1) + part('Longer', p => seasonsLeft(p) > 1));
}
let wt = 'own'; // training sheet: players or coaches
const isUp = (p, w) => w[0] !== 'rest' && p[w[0]] !== w[1] ? `, ${p[w[0]] > w[1] ? 'up' : 'down'} ${Math.abs(p[w[0]] - w[1])}` : '';
const workOf = p => { const w = G.ind[p.id]; return w ? `${SKILLS[w[0]]}${isUp(p, w)}` : 'Team focus'; };
const roomFor = p => canGrow(p) ? GROW2[growth(p)] : p.age > 31 ? 'past their peak' : 'at peak';
function workSheet() {
  const L = squad(G.me).sort((a, b) => canGrow(b) - canGrow(a) || a.age - b.age), n = L.filter(p => canGrow(p) && !G.ind[p.id]).length, m = Object.keys(G.ind).length;
  open(head('Training') + seg('wt', wt, [['own', 'Players'], ['co', 'Coaches']]) + (wt === 'own'
    ? `<p class="dim" style="margin:14px 0">Give a player one skill to work on and it grows faster than the rest. The others follow the team focus on the Club page.</p><div class="stack" style="margin-bottom:14px">${n ? btn('coachpick', `Let coaches choose (${n})`) : ''}${m ? btn('allteam', 'Put everyone back on team focus', 'alt') : ''}</div>${L.map(p => prow(p, 'drills:' + p.id, `<b class="${G.ind[p.id] ? 'gold' : ''}">${workOf(p)}</b><br><span class="dim">${roomFor(p)}</span>`)).join('')}`
    : `<p class="dim" style="margin:14px 0 4px">A coach helps every player in one position improve faster, if they still have room to grow. Each step adds £6k a week to your costs. You have ${cash(me().money)}.</p>${Object.entries(COACH).map(([k, [t, who]]) => { const v = coachLv(k), g = squad(G.me).filter(p => p.pos === k && canGrow(p)).length; return `<div class="up"><div><h3>${t}</h3><p class="sm dim">${g ? `${g} of your ${who} can improve.` : `None of your ${who} can improve now.`}</p><div class="pips" aria-label="Level ${v} of ${COACH_MAX}">${[1, 2, 3].map(i => `<i class="${i <= v ? 'on' : ''}"></i>`).join('')}</div></div>${v < COACH_MAX ? `<button class="btn mini" data-act="coach:${k}" aria-label="${v ? 'Improve' : 'Hire'} ${t.toLowerCase()}, ${cash(coachCost(k))}" ${me().money < coachCost(k) ? 'disabled' : ''}>${v ? 'Improve' : 'Hire'} ${cash(coachCost(k))}</button>` : '<span class="dim">Best there is</span>'}</div>`; }).join('')}`));
}
function drillSheet(id) {
  const p = G.P[id], w = G.ind[id], on = w ? w[0] : 'team', b = (k, t, r) => `<button class="btn alt drill" data-act="drill:${id}:${k}" aria-pressed="${on === k}"><span class="grow">${t}</span>${r}</button>`;
  const tip = canGrow(p) ? `${GROW[growth(p)]}. ${p.pos === 'GK' ? 'Only goalkeeping raises a keeper’s rating.' : `${Object.entries(WEIGHTS[p.pos]).sort((a, b) => b[1] - a[1]).slice(0, 2).map(x => SKILLS[x[0]]).join(' and ').toLowerCase().replace(/^./, c => c.toUpperCase())} count most towards their rating.`} A skill already far above their rating is slower to raise.` : p.age > 31 ? 'Past their peak, so skills will not rise. The one they work on will fade more slowly.' : 'At their peak, so training will not raise their skills. Extra rest still helps.';
  open(head('Individual training') + `<div class="row" style="margin-bottom:14px"><span class="pos" style="width:38px">${p.st}</span><span class="grow"><b>${p.n}</b><br><span class="sm dim">Age ${p.age}, ${workOf(p).toLowerCase()}</span></span><span class="num" style="font-size:25px">${ovr(p)}</span></div><p style="margin-bottom:14px">${tip}</p><div class="g2">${skillsFor(p).map(k => b(k, SKILLS[k], `<b>${p[k]}</b>`)).join('')}${b('rest', 'Extra rest', '')}${b('team', 'Team focus', '')}</div><p class="sm dim" style="margin:14px 0">Extra rest brings back more fitness between matches, but they do not improve.</p>${btn('work', 'All players', 'alt')}`);
}
let cy = 0; // seasons on offer
function conSheet(id) {
  const p = G.P[id], mine = p.c === G.me, no = noTalk(p), L = lengths(p); if (!L.includes(cy)) cy = L.includes(signFor(p)) ? signFor(p) : L[0];
  const w = no ? 0 : askPay(p, cy, mine ? '' : 'free'), at = f => wk(Math.round(w * f / 100) * 100);
  open(head(mine ? 'New contract' : 'Free move') + `<div class="row" style="margin-bottom:14px"><span class="pos" style="width:38px">${p.st}</span><span class="grow"><b>${p.n}</b><br><span class="sm dim">Age ${p.age}, ${mine ? `on ${wk(pay(p))} a week, morale ${p.mor}` : club(p.c).name}. ${endsWhen(p)}.</span></span>${rated(p).replace('class="num"', 'class="num" style="font-size:25px"')}</div>`
    + (no ? `<p style="margin-bottom:16px">${no}</p>${btn(mine ? 'cons' : 'close', mine ? 'All contracts' : 'Close', 'alt')}`
      : `<h3 style="margin-bottom:8px">Seasons after this one</h3>${seg('cony', cy, L.map(y => [y, y]))}<p style="margin:14px 0">${last(p)} wants <b>${at(1)} a week</b>.${mine ? '' : ` There is also a signing fee of <b>${cash(freeFee(p))}</b>, paid now. They join when the season ends.`}</p><div class="stack">${btn(`conok:${id}:1`, `Agree to ${at(1)}`)}<div class="g2">${btn(`conok:${id}:0.9`, `Offer ${at(.9)}`, 'alt')}${btn(`conok:${id}:0.8`, `Offer ${at(.8)}`, 'alt')}</div><p class="sm dim">A low offer may end the talks${mine ? ' and hurt their mood' : ''}. You have ${cash(me().money)}.</p></div>`));
  A.cid = id;
}
function profile(id, foot = '') {
  const p = G.P[id]; if (!p) return; const mine = p.c === G.me, c = p.c >= 0 ? club(p.c) : { ...me(), name: 'No club', c1: '#7a8a80', pat: 'plain' };
  const A = p.pos === 'GK' ? [['Goalkeeping', 'ref'], ['Passing', 'pas'], ['Strength', 'phy'], ['Pace', 'pac']] : [['Pace', 'pac'], ['Shooting', 'sho'], ['Passing', 'pas'], ['Dribbling', 'dri'], ['Defending', 'def'], ['Strength', 'phy']];
  const kw = know(p), stars = kw > 1 ? GROW[growth(p)] + '. ' : '';
  if (kw < 2) foot = `<div class="hint" style="margin-bottom:14px">${watching(id) ? `<p>A scout is watching ${last(p)}. The report arrives in ${count(watching(id).t, 'match').replace('matchs', 'matches')}.</p>` : `<p style="margin-bottom:10px">${kw ? 'You have seen this player, but not how much better they can get, or what they are like.' : `You have not seen this player. The real rating is somewhere from ${span(p)[0]} to ${span(p)[1]}.`}</p>${freeScouts() > 0 ? btn('watch:' + id, 'Send a scout to watch them', 'alt') : '<p class="dim">All your scouts are busy.</p>'}`}</div>` + foot;
  const l = loan(id), say = '<div style="margin-bottom:16px">';
  if (l && (mine || l.o === G.me)) foot = mine ? `${say}<p>On loan from ${club(l.o).name} until the season ends. ${loanLine(l)[0].toUpperCase() + loanLine(l).slice(1)} for you.</p></div><div class="stack">${btn(`bid:${id}:1`, `Buy for ${cash(deal(id).price)}`)}${btn('back:' + id, 'End the loan', 'alt')}</div>`
    : `${say}<p>At ${c.name} until the season ends. ${loanLine(l)[0].toUpperCase() + loanLine(l).slice(1)}.${l.b > 1 ? ` Has not played for ${count(l.b, 'match').replace('matchs', 'matches')}.` : ''} They pay the wages.</p></div>${btn('back:' + id, 'Call them back')}`;
  else if (mine) foot = `<div style="margin-bottom:16px">${btn('drills:' + id, `Training: ${workOf(p).toLowerCase()}`, 'alt')}</div><div style="margin-bottom:16px">${noTalk(p) ? `<p class="dim">${noTalk(p)}</p>` : btn('con:' + id, 'Talk about a new contract', seasonsLeft(p) <= 0 ? '' : 'alt')}</div>` + (stamp() >= (p.tk || 0) ? `<h3 style="margin-bottom:8px">Have a word</h3><div class="g3" style="margin-bottom:16px">${['Praise', 'Challenge', 'Reassure'].map((t, i) => btn(`talkp:${id}:${i}`, t, 'alt')).join('')}</div>` : '<p class="dim" style="margin-bottom:14px">You have spoken recently. Give it a few matches.</p>') + `<div class="g3">${btn('list:' + id, G.listed.includes(id) ? 'Take off list' : 'List for sale')}${btn('out:' + id, 'Loan out', 'alt')}${btn('release:' + id, 'Release', 'alt')}</div>${p.sn === G.season ? `<p class="sm dim" style="margin-top:10px">Signed this season, so clubs will not pay more than the ${cash(p.pd)} you spent.</p>` : shorter(p) < 1 ? '<p class="sm dim" style="margin-top:10px">Clubs offer less for a player whose contract is running out.</p>' : ''}`;
  open(`<div class="row" style="align-items:flex-start;margin-bottom:12px"><div style="width:64px;flex:none">${kit(c, p.no || '', p.pos === 'GK').replace('class="kit"', 'width="64"')}</div><div class="grow"><h2>${p.n}</h2><p class="dim">${STYLES[p.st][1]}, age ${p.age}, ${c.name}</p>${flag(p)}</div><button class="x" data-act="close" aria-label="Close">${X}</button></div>
<div class="stats" style="margin:0 -16px 12px"><div><b>${kw ? ovr(p) : span(p).join('–')}</b><span>Rating</span></div><div><b>${kw ? cash(value(p)) : '?'}</b><span>Value</span></div><div><b>${cash(mine ? pay(p) : wage(p))}</b><span>Weekly wage</span></div></div>${p.c >= 0 && !(l && mine) ? `<div class="row" style="margin-bottom:10px"><span class="grow">Contract</span><b class="${seasonsLeft(p) <= 0 ? 'gold' : ''}">${endsWhen(p)}</b></div>` : ''}
${kw ? A.map(([t, k]) => `<div class="attr"><span>${t}</span>${bar(p[k])}<b>${p[k]}</b></div>`).join('') : ''}<div class="attr"><span>Fitness</span>${bar(p.fit)}<b>${p.fit}</b></div><div class="attr"><span>Morale</span>${bar(p.mor)}<b>${p.mor}</b></div>
<p style="margin:12px 0 16px">${stars}${p.ap ? `${p.ap} played, ${p.g} scored, ${p.a} assisted, average mark ${(p.rs / p.ap).toFixed(1)}.` : 'No appearances this season.'}</p>${kw > 1 ? `<p class="hint" style="margin-bottom:14px"><b>${trait(p).n}.</b> ${trait(p).d}</p>` : ''}${foot}`);
}

/* ---------- sound ---------- */
let ac = null, hum = null;
function audio() { if (!set.sound) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); if (!hum) { const n = ac.sampleRate * 2, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); let v = 0; for (let i = 0; i < n; i++) { v = v * .97 + (Math.random() * 2 - 1) * .03; d[i] = v * 5; } const s = ac.createBufferSource(); s.buffer = b; s.loop = true; hum = ac.createGain(); hum.gain.value = 0; s.connect(hum).connect(ac.destination); s.start(); } } catch (e) { ac = null; } }
const swell = (v, t) => { if (!ac || !hum) return; const g = hum.gain, n = ac.currentTime, b = M && set.sound ? .05 : 0; g.cancelScheduledValues(n); g.setTargetAtTime(set.sound ? v : 0, n, .12); g.setTargetAtTime(b, n + t, .6); };
function whistle(n = 1) { if (!ac || !set.sound) return; for (let i = 0; i < n; i++) { const t = ac.currentTime + i * .32, o = ac.createOscillator(), l = ac.createOscillator(), lg = ac.createGain(), g = ac.createGain(); o.type = 'square'; o.frequency.value = 2350; l.frequency.value = 32; lg.gain.value = 130; l.connect(lg).connect(o.frequency); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.045, t + .02); g.gain.setValueAtTime(.045, t + .2); g.gain.linearRampToValueAtTime(0, t + .26); o.connect(g).connect(ac.destination); o.start(t); l.start(t); o.stop(t + .3); l.stop(t + .3); } }

/* ---------- live match ---------- */
let cv, cx, bg, S = 1, ox = 0, oy = 0, W = 0, H = 0, seen = 0, paused = false, prev = 0, us = 0, colors, trail = [], shake = 0;
const SKIN = ['#f0c9a4', '#d9a377', '#a8704a', '#7a4a2e', '#4e2f20'], HAIR = ['#1a120d', '#3a2414', '#6e4422', '#c99a4b', '#111', '#8c8c8c'];
const dist3 = (a, b) => { const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16); return Math.hypot((x >> 16) - (y >> 16), (x >> 8 & 255) - (y >> 8 & 255), (x & 255) - (y & 255)); };
/* highlights (speed 0): the match runs ahead quickly while the last few seconds are kept on film. When something big happens, that film is shown at normal pace */
let film = [], clip = null, still = null, lateRed = null; const LEAD = 135, TAIL = 66, bigOne = e => /^(goal|pen|penmiss|red)$/.test(e.type) || e.big || e.type === 'injury' && e.s === us;
function snap() {
  const b = M.b, ag = M.ag.map(a => ({ x: a.x, y: a.y, dir: a.dir, ph: a.ph, sp: a.sp, s: a.s, role: a.role, p: a.p, yel: a.yel })), i = b.own ? M.ag.indexOf(b.own) : -1;
  return { n: M.events.length, min: M.minute(), score: [...M.score], nums: nums(), ag, b: { x: b.x, y: b.y, own: i < 0 ? null : ag[i], fl: b.fl && { t: b.fl.t, T: b.fl.T, high: b.fl.high, shot: b.fl.shot } } };
}
function skim(dt) {
  let r = dt * 25, n = M.events.length; const t0 = performance.now(), go = () => { M.step(1 / 30); film.push(snap()); const hit = M.events.slice(n).some(bigOne); n = M.events.length; return hit; };
  while (r > 1e-4 && !M.over && !M.waiting && performance.now() - t0 < 9) {
    r -= 1 / 30; if (!go()) { if (film.length > LEAD) film.shift(); continue; }
    for (let k = 0; !M.over && !M.waiting && (k < TAIL || M.mode === 'pen' || M.b.fl && M.b.fl.shot); k++) if (go()) k = 0;
    clip = { L: film, at: 0 }; film = []; trail = []; keepMatch(true); return;
  }
  if (M.over || M.waiting) film = [];
}
function frame() { // where everyone is between two pictures of the film
  const { L, at } = clip, i = Math.min(L.length - 1, Math.floor(at)), f = L[i], g = L[i + 1], u = at - i; if (!g || g.ag.length !== f.ag.length) return f;
  const mix = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) < 4 ? { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u } : {}, ag = f.ag.map((a, k) => ({ ...a, ...mix(a, g.ag[k]) }));
  return { ...f, ag, b: { ...f.b, ...mix(f.b, g.b), own: f.b.own && ag[f.ag.indexOf(f.b.own)] } };
}
const cutClip = () => { clip = null; film = []; still = null; }; // changes are made to the match as it stands, so the film has to end first
function startMatch(back) { // back: a match to carry on with
  const fixd = back ? [] : repair(); F = nextFix(); M = back || makeMatch(F); us = F.h === G.me ? 0 : 1; seen = M.events.length; paused = !!back && !M.over && !M.waiting; trail = []; cutClip(); lateRed = null;
  const h = club(F.h), a = club(F.a), grass = '#2f8a4a', clash = c => dist3(c, h.c1) < 165 || dist3(c, grass) < 60;
  let ac1 = a.c1, ac2 = a.c2, ap = a.pat; if (clash(a.c1)) { [ac1, ac2] = [a.c2, a.c1]; ap = 'plain'; if (clash(ac1)) { ac1 = dist3('#ffffff', h.c1) > 150 ? '#ffffff' : '#1c1c1c'; ac2 = a.c1; } }
  colors = [[h.c1, h.c2, h.pat], [ac1, ac2, ap]]; if (dist3(h.c1, grass) < 75) colors[0] = [h.c2, h.c1, 'plain'];
  if (dist3(colors[0][0], colors[1][0]) < 110) colors[1] = ['#1c1c1c', '#fff', 'plain'];
  audio(); nav.hidden = true; view.dataset.tab = 'match';
  view.innerHTML = `<div id="match"><div class="sb"><div class="t">${crest(h)}<span class="ell">${h.sh}</span></div><div class="s"><span id="sc">0–0</span><small id="ck">1'</small></div><div class="t">${crest(a)}<span class="ell">${a.sh}</span></div></div><button id="live" data-act="facts"></button><div id="cv"><canvas role="img" aria-label="Live match, seen from above"></canvas><div id="big"><b>Goal</b><span></span></div><div id="skim">On to the next big moment</div></div><div id="say">${back ? 'Welcome back. Press play when you are ready.' : fixd.length ? `${last(fixd[0][1])} comes in for ${last(fixd[0][0])}, who is unavailable.` : 'The teams are out. Your side attacks up the screen.'}</div><div class="ctl"><button data-act="pause" id="pz" aria-label="Pause"></button><button data-act="speed" id="spd" aria-label="Match speed"></button><button data-act="mtac">Tactics</button><button data-act="msub" id="sbs">Subs</button><button data-act="skip" aria-label="Skip to full time"><svg viewBox="0 0 24 24"><path d="M3 5l8 7-8 7zM11 5l8 7-8 7zM19 5h3v14h-3z"/></svg></button></div></div>`;
  cv = view.querySelector('canvas'); cx = cv.getContext('2d'); fit(); ro.disconnect(); ro.observe($('#cv')); ctl(); whistle(); swell(.12, 1.5); prev = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); keepMatch(true);
}
const ro = new ResizeObserver(() => M && cv && fit());
function ctl() { $('#pz').innerHTML = `<svg viewBox="0 0 24 24"><path d="${paused ? 'M6 4l15 8-15 8z' : 'M5 4h5v16H5zM14 4h5v16h-5z'}"/></svg>`; $('#pz').setAttribute('aria-label', paused ? 'Play' : 'Pause'); $('#spd').textContent = set.speed ? set.speed + '×' : 'Clips'; $('#spd').setAttribute('aria-label', set.speed ? `Match speed ${set.speed}` : 'Highlights only'); $('#sbs').textContent = `Subs (${M.subs[us]})`; }
function fit() {
  const b = $('#cv').getBoundingClientRect(), d = Math.min(3, devicePixelRatio || 1); W = Math.round(b.width * d); H = Math.round(b.height * d); if (!W || !H) return; cv.width = W; cv.height = H;
  S = Math.min(W / (PW + 5), H / (PH + 9)); ox = (W - PW * S) / 2; oy = (H - PH * S) / 2; bg = document.createElement('canvas'); bg.width = W; bg.height = H; const g = bg.getContext('2d'), R = (x, y, w, h) => g.fillRect(ox + x * S, oy + y * S, w * S, h * S);
  g.fillStyle = '#0b2438'; g.fillRect(0, 0, W, H); const cs = [club(F.h).c1, club(F.h).c2, '#d8e2ea', '#48708f', '#22405a', '#22405a', club(F.h).c1]; // the stands
  for (let y = 0; y < H; y += 1.5 * S) for (let x = (y / S % 3) * .5 * S; x < W; x += 1.5 * S) { if (Math.random() < .14) continue; g.globalAlpha = .75; g.fillStyle = pick(cs); g.beginPath(); g.arc(x, y, .5 * S, 0, 7); g.fill(); } g.globalAlpha = 1;
  g.fillStyle = '#f5f7ef'; R(-4.6, -5.6, PW + 9.2, PH + 11.2); g.fillStyle = '#257540'; R(-4, -5, PW + 8, PH + 10);
  for (let i = 0; i < 14; i++) { g.fillStyle = i % 2 ? '#2f8a4a' : '#2a8145'; R(0, i * 7.5, PW, 7.5); }
  g.strokeStyle = '#ffffffc8'; g.lineWidth = Math.max(1, .22 * S); const L = (x, y, w, h) => g.strokeRect(ox + x * S, oy + y * S, w * S, h * S), C = (x, y, r, a = 0, z = 7) => { g.beginPath(); g.arc(ox + x * S, oy + y * S, r * S, a, z); g.stroke(); };
  L(0, 0, PW, PH); L(0, 0, PW, PH / 2); C(PW / 2, PH / 2, 9.15); for (const e of [0, 1]) { const y = h => e ? PH - h : 0; L(13.8, y(16.5), 40.3, 16.5); L(24.8, y(5.5), 18.3, 5.5); const s = e ? PH - 11 : 11; C(PW / 2, s, 9.15, e ? Math.PI + .64 : .64, e ? 2 * Math.PI - .64 : Math.PI - .64); g.fillStyle = '#fff'; g.beginPath(); g.arc(ox + PW / 2 * S, oy + s * S, .35 * S, 0, 7); g.fill(); for (const X of [0, PW]) C(X, e ? PH : 0, 1, e ? (X ? Math.PI : -Math.PI / 2) : (X ? Math.PI / 2 : 0), e ? (X ? 1.5 * Math.PI : 0) : (X ? Math.PI : Math.PI / 2)); }
  for (const e of [0, 1]) { const y = e ? PH : -2.6; g.fillStyle = '#ffffff30'; R(PW / 2 - 3.7, y, 7.4, 2.6); g.lineWidth = Math.max(.6, .08 * S); g.strokeStyle = '#ffffff90'; for (let i = 1; i < 9; i++) { g.beginPath(); g.moveTo(ox + (PW / 2 - 3.7 + i * .82) * S, oy + y * S); g.lineTo(ox + (PW / 2 - 3.7 + i * .82) * S, oy + (y + 2.6) * S); g.stroke(); } g.lineWidth = .34 * S; g.strokeStyle = '#fff'; L(PW / 2 - 3.7, y, 7.4, 2.6); }
  for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const l = g.createRadialGradient(W * x, H * y, 0, W * x, H * y, W * .9); l.addColorStop(0, '#fffbe02e'); l.addColorStop(1, '#fffbe000'); g.fillStyle = l; g.fillRect(0, 0, W, H); }
}
const vx = x => ox + (us ? PW - x : x) * S, vy = y => oy + (us ? PH - y : y) * S;
function man(a) {
  const x = vx(a.x), y = vy(a.y), k = S * 2, [c1, c2, pt] = a.role === 'GK' ? (a.s ? ['#ff8b3d', '#1c1c1c', 'plain'] : ['#ffe14a', '#1c1c1c', 'plain']) : colors[a.s], g = cx;
  g.save(); g.translate(x, y); g.fillStyle = '#0003'; g.beginPath(); g.ellipse(k * .28, k * .34, k * 1.02, k * .8, 0, 0, 7); g.fill(); g.rotate(a.dir + (us ? Math.PI : 0));
  const st = Math.sin(a.ph * 1.6) * Math.min(1, (a.sp || 0) / 4) * .75; // legs, then arms, shirt and head
  g.fillStyle = '#15201a'; for (const z of [-1, 1]) { g.beginPath(); g.ellipse(k * (.1 + st * z), k * .32 * z, k * .42, k * .22, 0, 0, 7); g.fill(); }
  g.fillStyle = SKIN[a.p.sk]; for (const z of [-1, 1]) { g.beginPath(); g.ellipse(k * (.12 - st * z * .7), k * .92 * z, k * .3, k * .2, 0, 0, 7); g.fill(); }
  g.beginPath(); g.ellipse(0, 0, k * .62, k * 1.02, 0, 0, 7); g.fillStyle = c1; g.fill(); g.lineWidth = Math.max(1, k * .1); g.strokeStyle = lum(c1) > 70 ? '#15201a' : '#ffffffb0'; g.stroke();
  if (pt !== 'plain') { g.fillStyle = c2; if (pt === 'halves') { g.beginPath(); g.ellipse(0, 0, k * .5, k * .9, 0, 0, Math.PI); g.fill(); } else for (const z of [-.66, .66]) g.fillRect(-k * .46, k * (z - .08), k * .92, k * .16); }
  g.fillStyle = HAIR[a.p.hr]; g.beginPath(); g.arc(-k * .04, 0, k * .37, 0, 7); g.fill(); g.fillStyle = SKIN[a.p.sk]; g.beginPath(); g.arc(k * .1, 0, k * .29, -1.35, 1.35); g.fill(); g.restore();
  if (a.yel) { g.fillStyle = '#ffd630'; g.fillRect(x + k * .9, y - k * 1.5, k * .5, k * .7); }
}
function draw(v = M) {
  const b = v.b, g = cx, f = b.fl; g.setTransform(1, 0, 0, 1, 0, 0); if (shake > .02 && !calm) { g.translate(rnd(-1, 1) * shake * S, rnd(-1, 1) * shake * S); shake *= .9; }
  g.drawImage(bg, 0, 0);
  if (b.own) { const o = b.own; g.strokeStyle = o.s === us ? '#ffd630' : '#ffffffa0'; g.lineWidth = .28 * S; g.beginPath(); g.arc(vx(o.x), vy(o.y), 3.1 * S, 0, 7); g.stroke(); }
  for (const a of [...v.ag].sort((p, q) => vy(p.y) - vy(q.y))) man(a);
  const z = f ? Math.sin(Math.PI * Math.min(1, f.t / f.T)) * (f.high || 0) : 0, x = vx(b.x), y = vy(b.y), r = S * (.8 + z * .5);
  trail.push([x, y]); if (trail.length > (f && f.shot ? 12 : 6)) trail.splice(0, trail.length - (f && f.shot ? 12 : 6));
  if (f) trail.forEach(([tx, ty], i) => { g.fillStyle = `rgba(255,255,255,${i / trail.length * .28})`; g.beginPath(); g.arc(tx, ty, r * (.3 + i / trail.length * .6), 0, 7); g.fill(); });
  g.fillStyle = '#0005'; g.beginPath(); g.arc(x + S * (.25 + z * 2), y + S * (.3 + z * 2.6), r * .95, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.lineWidth = Math.max(1, .13 * S); g.strokeStyle = '#15201a'; g.stroke(); g.fillStyle = '#15201a'; g.beginPath(); g.arc(x, y, r * .36, 0, 7); g.fill();
  if (b.own) { const o = b.own, t = last(o.p); g.font = `600 ${Math.max(11 * (W / cv.clientWidth), 2.5 * S)}px Barlow,sans-serif`; g.textAlign = 'center'; const tw = g.measureText(t).width, nx = clamp(vx(o.x), tw / 2 + 4, W - tw / 2 - 4); g.lineWidth = .7 * S; g.strokeStyle = '#092a1dcc'; g.lineJoin = 'round'; g.strokeText(t, nx, vy(o.y) + 6.2 * S); g.fillStyle = '#fff'; g.fillText(t, nx, vy(o.y) + 6.2 * S); }
}
function loop(t) {
  if (!M) return; raf = requestAnimationFrame(loop); const dt = Math.min(.05, (t - prev) / 1000); prev = t;
  if (paused || !sheet.hidden) ; else if (clip) { clip.at += dt * 30; if (clip.at >= clip.L.length - 1) { still = clip.L[clip.L.length - 1]; clip = null; } }
  else if (!set.speed) skim(dt); else { film = []; let r = dt * set.speed; while (r > 1e-4 && !M.over && !M.waiting) { const d = Math.min(r, 1 / 30); M.step(d); r -= d; } }
  const n = seen, fast = !set.speed && !clip && !M.over && !M.waiting, v = clip ? frame() : fast ? still = still || snap() : M; if (!fast) still = null; $('#cv').classList.toggle('skim', fast && !paused);
  draw(v); const at = clip ? v : fast && film[0] || { n: M.events.length, min: M.minute(), score: M.score }; tell(at.n, fast); if (!M) return;
  if (M.over && !clip || M.events.slice(n, seen).some(e => /goal|red|pen|ht|sub|injury/.test(e.type))) keepMatch(true); else if (!paused && t - liveT > 3000) keepMatch();
  liveBar(at.nums); $('#sc').textContent = at.score.join('–'); $('#ck').textContent = at.min + "'" + (F.two ? ` (${at.score.map((n, i) => n + M.ko.agg[i]).join('–')} over two legs)` : '');
  if (clip) return; if (M.waiting && sheet.hidden) half(); else if (M.over) { cancelAnimationFrame(raf); whistle(3); done(); }
}
const SAY = {
  goal: e => e.kind === 'pen' ? `${last(e.p)} scores from the spot.` : e.kind === 'fk' ? `${last(e.p)} bends the free kick in.` : e.kind === 'head' ? pick([`${last(e.p)} heads it in.`, `A towering header from ${last(e.p)}.`]) : e.dg > 19 ? `${last(e.p)} scores from distance.` : pick([`${last(e.p)} finishes well.`, `${last(e.p)} makes no mistake.`, `${last(e.p)} buries it.`]),
  save: e => e.big ? `Big save by ${last(e.gk)} from ${last(e.p)}.` : `${last(e.gk)} holds the shot from ${last(e.p)}.`, wide: e => e.big ? `${last(e.p)} misses a great chance.` : pick([`${last(e.p)} shoots wide.`, `${last(e.p)} drags it past the post.`]),
  et: () => 'Extra time. Two halves of 15 minutes, and one more sub each.', corner: e => `Corner to ${M.teams[e.s].club.name}.`, yellow: e => `Yellow card for ${last(e.p)}.`, red: e => e.why === 'second' ? `A second yellow, and ${last(e.p)} is off.` : `Straight red for ${last(e.p)}.`,
  pen: e => `Penalty to ${M.teams[e.s].club.name}.`, penmiss: e => `${last(e.p)} misses the penalty.`, injury: e => `${last(e.p)} is hurt.`, thru: e => `${last(e.p)} is in behind the defence.`, offside: e => `${last(e.p)} is flagged offside.`, unmark: e => e.s === us ? `${last(e.p)} is off, so your marker is free again.` : `${last(e.p)} is no longer man-marked.`,
  tac: e => `${M.teams[e.s].club.name} ${{ chase: 'push forward to chase the game.', hold: 'drop back to protect the lead.', plan: 'go back to their normal game.' }[e.why]}`, sub: e => `${last(e.p)} replaces ${last(e.off)}.`
};
function tell(to, fast) { // to: how many events the picture has reached
  let red = clip ? null : lateRed; if (!clip) lateRed = null;
  while (seen < to) {
    const e = M.events[seen++]; if (e.type === 'tac' && e.s === us) continue; if (!SAY[e.type]) { if (e.type === 'ht') whistle(2); continue; } if (e.type === 'et') { whistle(2); ctl(); } if (fast && /corner|save|wide|thru|offside/.test(e.type)) continue;
    const t = SAY[e.type](e); $('#say').textContent = `${e.min}' ${t}`;
    if (e.type === 'goal') { const b = $('#big'); b.classList.remove('on'); void b.offsetWidth; b.querySelector('b').style.color = e.s === us ? '' : '#f5f7ef'; b.querySelector('span').textContent = `${e.p.n}, ${e.min}'`; b.classList.add('on'); swell(e.s === 0 ? .55 : .2, 2); shake = 1.2; }
    else if (/pen|red|yellow/.test(e.type)) { whistle(); swell(.2, 1); } else if (e.type === 'save' || e.type === 'wide') swell(e.big ? .32 : .16, .6); if (e.type === 'sub') ctl();
    if (e.type === 'red' && e.s === us && !M.over) red = e;
  }
  if (red && clip) lateRed = red; else if (red && !M.waiting && !M.over && sheet.hidden) sentOff(red);
}
const vsRow = (t, a, b, f = x => x) => `<div class="vs"><b>${f(a)}</b><span>${t}</span><b>${f(b)}</b><div class="bar"><i style="flex:${a * 100 + 1}"></i><i style="flex:${b * 100 + 1}"></i></div></div>`;
const mstats = () => { const [a, b] = M.stats, t = a.poss + b.poss || 1, pa = Math.round(a.poss / t * 100); return vsRow('Possession', pa, 100 - pa, x => x + '%') + vsRow('Shots', a.shots, b.shots) + vsRow('On target', a.on, b.on) + vsRow('Expected goals', a.xg, b.xg, x => x.toFixed(1)) + vsRow('Passes made', a.passOk, b.passOk) + vsRow('Corners', a.corners, b.corners) + vsRow('Runs in behind', a.thru || 0, b.thru || 0); };
const goals = () => { const l = s => M.events.filter(e => e.type === 'goal' && e.s === s).map(e => `<div>${last(e.p)} ${e.min}'</div>`).join(''); return `<div class="g2 sm" style="margin-bottom:12px"><div>${l(0)}</div><div class="r">${l(1)}</div></div>`; };
const scoreHead = () => `<div class="sb" style="margin:0 -12px 12px"><div class="t">${crest(M.teams[0].club)}${M.teams[0].club.sh}</div><div class="s">${M.score.join('–')}</div><div class="t">${crest(M.teams[1].club)}${M.teams[1].club.sh}</div></div>`;
function half() { open(`<h2 style="text-align:center">Half-time</h2>${scoreHead()}${goals()}${mstats()}<div class="g2" style="margin-top:16px">${btn('msub', `Make subs (${M.subs[us]})`)}${btn('mtac', 'Change tactics')}</div><div style="margin-top:10px">${btn('facts', 'Match facts and advice', 'alt')}</div><h3 style="margin:18px 0 8px">What do you tell them?</h3><div class="stack">${btn('talk:praise', 'Praise them', 'alt')}${btn('talk:calm', 'Keep calm', 'alt')}${btn('talk:demand', 'Demand more', 'alt')}</div><p class="sm dim" style="margin-top:8px">The second half starts once you have spoken.</p>`, null); }
let sOff = null, sOn = null;
function msub() { // starters and bench on one screen: tap one of each, in either order
  const mine = M.side(us).sort((a, b) => a.i - b.i), B = M.bench(us), y = sheet.querySelector('#subs') ? sheet.scrollTop : 0, off = mine.find(a => a.p.id === sOff), on = B.find(p => p.id === sOn);
  const can1 = M.subs[us] > 0 && B.length, hint = !can1 ? 'You have no changes left.' : off ? `${last(off.p)} is coming off. Tap who comes on.` : on ? `${last(on)} is coming on. Tap who goes off.` : 'Tap one player on each side to swap them.';
  const cell = (p, role, act, chosen, note, off, side = '') => `<button class="sc ${chosen ? 'sel' : ''}" aria-pressed="${chosen}" ${can1 && !off ? '' : 'disabled'} data-act="${act}:${p.id}"><span class="scn"><b class="ell">${last(p)}</b>${side}</span><span class="sm"><span>${role} ${note}</span></span></button>`;
  // booked players carry a yellow card, and everyone on the pitch shows their mark so far, coloured from good to poor
  const cardOf = red => `<i class="cd ${red ? 'red' : ''}" role="img" aria-label="${red ? 'Sent off' : 'Booked'}"></i>`;
  const mark = a => { const v = clamp(a.rt, 3.5, 10).toFixed(1); return `<em class="mk ${v >= 7 ? 'good' : v < 6 ? 'bad' : ''}" aria-label="Match rating ${v}">${v}</em>`; };
  const sent = M.gone.filter(a => a.s === us && a.red);
  const gkOn = B.some(p => p.pos === 'GK') && mine.some(a => a.role === 'GK' && a.p.pos === 'GK'); // a keeper only swaps with a keeper while there is one to use
  open(head(`Substitutions, ${M.subs[us]} left`) + `<p id="subs" class="hint">${hint}</p><p class="sm dim" style="margin-top:8px">The big number is a player's rating in this match, out of 10. ${cardOf()} means booked.</p><div class="subs"><div><h3>On the pitch</h3>${mine.map(a => cell(a.p, at(a), 'pickoff', a.p.id === sOff, `<i class="${a.en < 55 ? 'bad' : ''}">${Math.round(a.en)}% energy</i>`, on && gkOn && (on.pos === 'GK') !== (a.role === 'GK'), (a.yel ? cardOf() : '') + mark(a))).join('')}${sent.map(a => `<div class="sc out"><span class="scn"><b class="ell">${last(a.p)}</b>${cardOf(1)}${mark(a)}</span><span class="sm">${at(a)} sent off</span></div>`).join('')}</div><div><h3>Bench</h3>${B.map(p => cell(p, p.st, 'pickon', p.id === sOn, off ? `rated ${Math.round(rate(p, off.role, at(off)))} here` : `rated ${ovr(p)}`, off && gkOn && (p.pos === 'GK') !== (off.role === 'GK'))).join('') || '<p class="dim">Nobody left.</p>'}</div></div><div style="margin-top:14px">${btn('close', M.waiting ? 'Back to half-time' : 'Back to the match')}</div>`);
  sheet.scrollTop = y;
}
function trySub() { if (sOff && sOn) { const a = G.P[sOff], b = G.P[sOn]; if (M.sub(us, sOff, sOn)) toast(`${last(b)} on, ${last(a)} off`); keepMatch(true); sOff = sOn = null; ctl(); sheet.scrollTop = 0; } msub(); }
const at = a => spotOf(a.role, a.fx, a.d);
let mSel = null; // the player picked up on the position board
function board() {
  const T = M.side(us), F = FORMS[M.teams[us].form], pt = (x, d) => `left:${11 + x * 78}%;top:${89 - d * 98}%`, n = r => T.filter(a => a.role === r).length, me1 = T.find(a => a.p.id === mSel);
  const gaps = F.map((f, i) => i).filter(i => !T.some(a => Math.abs(a.fx - F[i][1]) < .15 && Math.abs(a.d - F[i][2]) < .1));
  return `<div class="row"><h3 class="grow">Positions</h3><span class="dim">Now ${n('DF')}-${n('MF')}-${n('FW')}${T.length < 11 ? `, ${T.length} players` : ''}</span></div>
<p class="hint">${me1 ? me1.role === 'GK' ? `Tap who should take over from <b>${last(me1.p)}</b>.` : `Tap where <b>${last(me1.p)}</b> should go.` : 'Tap a player, then a space or a team-mate.'}</p>
<div class="pitch" id="board"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M3 3H97V97H3zM3 40H97M24 97V78H76V97M38 97V89H62V97M24 3V14H76V3"/></svg>${gaps.map(i => `<button class="gap" style="${pt(F[i][1], F[i][2])}" data-act="mslot:${i}" aria-label="Empty ${spotOf(...F[i])} position">${spotOf(...F[i])}</button>`).join('')}${T.sort((a, b) => a.i - b.i).map(a => `<button class="slot ${a.p.id === mSel ? 'sel' : ''}" aria-pressed="${a.p.id === mSel}" style="${pt(a.fx, a.d)}" data-act="mpos:${a.p.id}" aria-label="${a.p.n}, ${at(a)}">${kit(me(), a.p.no, a.role === 'GK')}<i class="sp">${at(a)}</i><em class="${fitCls(a.p, a.role, at(a))}">${Math.round(rate(a.p, a.role, at(a)))}</em><b class="ell">${last(a.p)}</b></button>`).join('')}</div><p class="sm dim">Yellow ratings are not their best position, and red are well out of it. A gap in defence gives the other side better chances.</p>`;
}
function mtac(note) { if (note !== undefined) mtac.note = note; tacSheet(mtac.note); }
function moved(ok) { if (ok) { mSel = null; keepMatch(true); } mtac(); }
function sentOff(e) { // our red card: stop and let the manager reshape
  tt = 'shape';
  const g = M.side(us).find(a => a.role === 'GK'), gk = g && g.p.pos !== 'GK', sub = gk && M.subs[us] > 0 && M.bench(us).find(p => p.pos === 'GK'); mSel = null;
  mtac(`${e.p.n} is off and you have ${M.side(us).length} players.${gk ? ` ${last(g.p)} has gone in goal.${sub ? ` Make a sub to bring on ${last(sub)}, your spare keeper.` : ''}` : ' Move someone into the gap, or tap a formation to spread everyone out again.'}`);
}
function shoot() { // the kicks come in one at a time
  const nm = id => last(M.all().find(a => a.p.id === id).p), rows = []; M.kicks.forEach((k, i) => { (rows[Math.floor(i / 2)] = rows[Math.floor(i / 2)] || [])[k[0]] = [k, i]; });
  const cell = x => x ? `<span class="ko ${x[0][2] ? 'in' : ''}" style="animation-delay:${(x[1] * .7 + .4).toFixed(1)}s"><i></i><span class="ell">${nm(x[0][1])}</span><span class="sm">${x[0][2] ? 'scores' : 'misses'}</span></span>` : '<span></span>';
  return `<div class="shoot"><h3>Penalties</h3>${rows.map(r => `<div class="g2">${cell(r[0])}${cell(r[1])}</div>`).join('')}<p class="ko" style="animation-delay:${(M.kicks.length * .7 + .4).toFixed(1)}s"><b>${M.teams[0].club.sh} ${M.pens[0]}–${M.pens[1]} ${M.teams[1].club.sh}</b></p></div>`;
}
function done() {
  const all = M.all().sort((a, b) => b.rt - a.rt), mine = all.filter(a => a.s === us), won = M.ko ? M.won() * (us ? -1 : 1) : 0, d = won || M.score[us] - M.score[1 - us], comp = F.k && G.cups.find(c => c.k === F.k), fin = comp && F.st === comp.n - 1; swell(d > 0 ? .4 : .1, 2);
  open(`<h2 style="text-align:center">${fin && d > 0 ? `You have won the ${cupName(comp)}` : M.pens ? `You ${d > 0 ? 'win' : 'lose'} on penalties` : F.two ? (d > 0 ? 'You go through' : 'You go out') : d > 0 ? 'You win' : d < 0 ? 'You lose' : 'It ends level'}</h2>${scoreHead()}${F.two || M.half > 2 ? `<p class="sm dim" style="text-align:center;margin:-6px 0 10px">${[M.half > 2 && 'After extra time', F.two && `${M.score.map((n, i) => n + M.ko.agg[i]).join('–')} over two legs`].filter(Boolean).join(', ')}</p>` : ''}${goals()}${M.pens ? shoot() : ''}<p style="margin-bottom:10px">Player of the match: <b>${all[0].p.n}</b>, ${Math.min(10, all[0].rt).toFixed(1)}</p>${mstats()}<h3 style="margin:16px 0 6px">Your marks</h3><div class="g2" style="gap:2px 18px">${mine.map(a => `<div class="row"><span class="grow ell">${last(a.p)}</span><b>${clamp(a.rt, 3.5, 10).toFixed(1)}</b></div>`).join('')}</div><div style="margin-top:18px">${btn('after', 'Continue')}</div>`, () => A.after());
}

/* ---------- actions ---------- */
const A = {
  close, tab(t) { tab = t; sel = null; render(); if (view.dataset.tab === t) view.scrollTop = 0; },
  async resume() { if (busy) return; busy = true; /* clubs from abroad need the squad list */ if (local.lg && !local.over) await Promise.race([squads, new Promise(r => setTimeout(r, 8000))]); busy = false; G = local; M = null; cups(); syncOrder(); if (G.over) return A.sacked(); const m = savedMatch(); if (m) return startMatch(m); G.live = null; render(); },
  fresh() { if (local) { return open(head('Start again?') + `<p style="margin-bottom:16px">Taking a new job replaces your career with ${local.clubs[local.me].name}.</p>${btn('fresh2', 'Choose a new club')}`); } A.fresh2(); },
  fresh2() { sheetClose = null; close(); leagues(); }, quit0() { title(); },
  async league(k) {
    if (!await squads) { toast('The squads did not load. Check your connection and try again.'); squads = getSquads(); return; }
    newGame(k); pickClub(); },
  level(k) { G.df = k; const picking = G.me < 0; $('#hard').outerHTML = hardRow(); if (!picking) { save(); toast(`${hard().n} from your next match`); } },
  help() { helpSheet(); }, own() { ncEdit = false; nc = nc || { name: '', sh: '', ground: '', a: 8, b: 0, pat: 'plain', bd: 'shield' }; view.dataset.tab = ''; ownForm(); }, nclist() { view.dataset.tab = ''; pickClub(); },
  paint(k, i) { const o = k === 'a' ? 'b' : 'a'; i = +i; if (nc[o] === i) nc[o] = nc[k]; nc[k] = i; ownForm(); }, ncpat(v) { nc.pat = v; ownForm(); }, ncbd(v) { nc.bd = v; ownForm(); },
  ncnext() { const no = lookWrong(ncLook()); if (no) return toast(no); view.dataset.tab = ''; chooser(G.clubs, 'place', `A place for ${ncLook().name}`, `${WORLD.pick} You take over its division, money and ground size. The higher the squad rating, the easier the start.`); view.insertAdjacentHTML('beforeend', `<div class="pad">${btn('own', 'Back to your club', 'alt')}</div>`); },
  place(i) { const c = club(+i); open(head(`Replace ${c.name}?`) + `<p style="margin-bottom:16px">${ncLook().name} will start in ${theDiv(divs()[c.div])} with ${cash(c.money)} and ${c.cap.toLocaleString('en-GB')} seats. ${c.name} will not be in this career.</p><div class="stack">${btn(`place2:${i}:0`, 'Start with invented players')}${btn(`place2:${i}:1`, `Keep the ${c.name} players`, 'alt')}</div><p class="sm dim" style="margin-top:10px">Invented players are about as good as the squad they replace.</p>`); },
  place2(i, keep) { sheetClose = null; close(); takePlace(+i, ncLook(), +keep); nc = null; A.job(i); },
  ownedit() { const c = me(), at = h => Math.max(0, PAINT.findIndex(p => p[1] === h)); ncEdit = true; nc = { name: c.name, sh: c.sh, ground: c.ground, a: at(c.c1), b: at(c.c2), pat: c.pat, bd: c.bd }; view.dataset.tab = ''; ownForm(); },
  ncback() { nc = null; ncEdit = false; render(); }, ncsave() { const o = ncLook(), no = lookWrong(o, G.me); if (no) return toast(no); setLook(G.me, o); A.ncback(); save(); toast('Your club has been changed'); },
  job(i) { takeJob(+i); tab = 'home'; div = null; sel = null; save(); render(); },
  quit() { save(); title(); },
  async move() {
    save(); let code; try { code = await toCode(pack(G)); } catch (e) { return toast('This browser is too old to make a code. Update it and try again.'); }
    open(head('Move this career') + `<div class="stack"><p>This code holds your whole career. Copy it, open Touchline on the other device or from your home screen, tap Bring in a career and paste it.</p><textarea id="code" class="code" readonly aria-label="Career code">${code}</textarea>${btn('copycode', 'Copy the code')}<p class="sm dim">The two copies are separate from then on. Keep playing in one of them.</p></div>`);
  },
  async copycode() { const t = $('#code'); try { await navigator.clipboard.writeText(t.value); toast('Copied. Paste it in the other copy.'); } catch (e) { t.focus(); t.select(); toast('Press and hold the code, then tap Copy.'); } },
  bring() { open(head('Bring in a career') + `<div class="stack"><p>In the copy you have been playing, go to Club and tap Move this career to another device. Copy the code and paste it here.</p><textarea id="code" class="code" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Career code" placeholder="Paste the code"></textarea>${local ? `<p>This replaces your career with ${local.clubs[local.me].name} here.</p>` : ''}${btn('bring2', 'Load this career')}</div>`); },
  async bring2() { const g = await fromCode($('#code').value); if (!g) return toast('That is not a complete career code. Copy it again.'); G = g; M = null; save(); push(); close(); title(); toast(`${g.clubs[g.me].name} is ready to continue`); },
  async install() {
    if (ask) { const a = ask; ask = null; a.prompt(); return; }
    const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
    open(head('Add to home screen') + `<div class="stack"><ol class="steps">${(ios ? ['Tap the Share button in Safari.', 'Choose Add to Home Screen, then Add.', 'Open Touchline from its new icon once while you are online.'] : ['Open your browser’s menu.', 'Choose Add to Home screen or Install app.', 'Open Touchline from its new icon once while you are online.']).map(t => `<li>${t}</li>`).join('')}</ol><p>After that it works with no connection.</p>${ios ? '<p class="hint">Start or bring in your career after you open it from the icon. Safari and the icon keep separate saves.</p>' : ''}</div>`);
  }, sound() { set.sound = !set.sound; keepSet(); render(); },
  form(f) { me().form = f; save(); render(); }, auto() { autoOrder(); sel = null; save(); render(); toast('Best available side picked'); },
  slot(id) { id = +id; if (sel === null) sel = id; else if (sel === id) sel = null; else { const a = G.order.indexOf(sel), b = G.order.indexOf(id); [G.order[a], G.order[b]] = [G.order[b], G.order[a]]; sel = null; save(); } render(); },
  info(id) { if (G.P[id] && G.P[id].c !== G.me) A.buy(id); else profile(+id); }, inbox, news() { newsAll = !newsAll; render(); }, tm(v) { tm = v; view.scrollTop = 0; render(); },
  by(k) { flip = by === k && !flip; by = k; render(); },
  short(id) { id = +id; const on = G.short.includes(id); G.short = on ? G.short.filter(x => x !== id) : [...G.short, id]; save(); render(); A.buy(id); toast(on ? 'Taken off your shortlist' : 'Added to your shortlist'); }, sub(v) { sub = v; render(); }, div(v) { div = +v; render(); }, mk(v) { mk = v; render(); }, kd(v) { kd = v; if (v === 'scout' && G.nr) { G.nr = 0; save(); } render(); }, train(v) { G.train = v; save(); render(); },
  up(k) { if (upgrade(k)) { save(); render(); toast(G.news[0].t); } },
  chair() { chairSheet(); }, ask(k) { const r = askChair(k); save(); render(); chairSheet(r); }, career() { career(); }, clubinfo(id) { clubSheet(+id); },
  answer(id, k) { if (k === 'deal') return A.con(id); const r = answer(+id, k); save(); answered(); toast(r); },
  talkp(id, i) { const p = G.P[id], d = talkTo(+id, +i); if (d === null) return; save(); profile(+id); toast(d > 4 ? `${last(p)} loved that` : d > 0 ? `${last(p)} took it well` : d > -3 ? `${last(p)} shrugged it off` : `${last(p)} did not like that`); },
  job2(id) { id = +id; const c = club(id); if (G.jobs.find(j => j.c === id)?.ask || A.sure === id) { A.sure = 0; if (applyJob(id)) { takeJob(id); sel = null; div = null; tab = 'home'; save(); close(); render(); view.scrollTop = 0; toast(`You are the new manager of ${c.name}`); } else { save(); render(); career(`${c.name} chose someone else.`); } return; }
    A.sure = id; open(head(`Apply to ${c.name}?`) + `<p style="margin-bottom:16px">If they say yes, you leave ${me().name} straight away. They look for a reputation of about ${repNeed(strength(id))}. Yours is ${Math.round(G.rep)}.</p><div class="g2">${btn('job2:' + id, 'Apply')}${btn('career', 'Not now', 'alt')}</div>`); },
  async abroad(i) {
    if (!await squads) { toast('The squads did not load. Check your connection and try again.'); squads = getSquads(); return; }
    const a = G.abroad[i]; moveAbroad(a.lg, a.n); sel = null; div = null; query = ''; tab = 'home'; save(); close(); render(); view.scrollTop = 0; toast(`You are the new manager of ${me().name}`); },
  hunt() { huntSheet(); }, hp(v) { hp = v; keepX(sheet, huntSheet); }, hw(v) { hw = v; keepX(sheet, huntSheet); },
  hunt2() { const r = hunt(hp, hw); if (r !== 'ok') return toast(r); save(); close(); render(); toast('The scout is on the way'); },
  watch(id) { const r = watch(+id); if (r !== 'ok') return toast(r); save(); render(); A.buy(id); toast(`A scout will watch ${last(G.P[id])}`); },
  work() { workSheet(); }, wt(v) { wt = v; workSheet(); }, drills(id) { drillSheet(+id); }, drill(id, k) { if (G.P[id].c !== G.me) return; drill(+id, k); save(); render(); drillSheet(+id); toast(k === 'team' ? `${last(G.P[id])} is back on team focus` : k === 'rest' ? `${last(G.P[id])} gets extra rest` : `${last(G.P[id])} will work on ${SKILLS[k].toLowerCase()}`); },
  coachpick() { const n = coachesPick(); save(); render(); workSheet(); toast(`${count(n, 'player')} given a skill to work on`); }, allteam() { G.ind = {}; save(); render(); workSheet(); }, coach(k) { const v = coachLv(k); if (hireCoach(k)) { save(); render(); workSheet(); toast(v ? `Your ${COACH[k][0].toLowerCase()} is better now` : `${COACH[k][0]} hired`); } },
  hire() { if (hire()) { save(); render(); toast('A new scout has joined'); } }, reports() { tab = 'market'; tm = 'buy'; A.kd('scout'); view.scrollTop = 0; },
  cons() { consSheet(); }, con(id) { cy = 0; conSheet(+id); }, cony(y) { cy = +y; conSheet(A.cid); },
  conok(id, f) { const p = G.P[id], r = agree(+id, cy, +f); save(); render(); if (r === 'ok') { p.c === G.me && ending().length ? consSheet() : close(); toast(p.c === G.me ? `${last(p)} has signed until season ${p.ce}` : `${last(p)} will join you when the season ends`); } else { conSheet(+id); toast(r); } },
  out(id) { id = +id; const p = G.P[id], no = noLoan(p), L = no ? [] : takers(p);
    open(head(`Loan out ${last(p)}`) + (no || !L.length ? `<p style="margin-bottom:16px">${no || `No club wants ${p.n} on loan now.`}</p>${btn('info:' + id, 'Back', 'alt')}` : `<p style="margin-bottom:12px">Young players improve faster when they play. ${last(p)} stays until the season ends, and the other club pays the wages. You can call them back at any time.</p><div class="opts">${L.map(x => `<button data-act="lend:${id}:${x.c}"><b>${club(x.c).name}</b><span class="sm">${divs()[club(x.c).div]}, rated ${Math.round(x.s)}. ${x.st ? '<span class="good">Should start most matches.</span>' : 'Would have to fight for a place.'}</span></button>`).join('')}</div>`)); },
  lend(id, c) { const p = G.P[id], r = lend(+id, +c); if (r === 'ok') { sel = null; save(); close(); render(); toast(`${last(p)} has joined ${club(+c).name} on loan`); } else toast(r); },
  borrow(id) { const p = G.P[id], r = borrow(+id); if (r === 'ok') { save(); close(); render(); toast(`${last(p)} has joined on loan`); } else toast(r); },
  back(id) { const p = G.P[id], r = endLoan(+id); if (r === 'ok') { sel = null; save(); close(); render(); toast(p.c === G.me ? `${last(p)} is back with you` : `${last(p)} has gone back`); } else toast(r); },
  buy(id) { const p = G.P[id], m = p && deal(+id); if (!m) return; const l = loan(+id); if (p.c === G.me || l && l.o === G.me) return profile(+id); if (l) return profile(+id, `<p>${p.n} is out on loan until the season ends.</p>`); if (going(+id)) return profile(+id, `<p>${noTalk(p)}</p>`);
    const lent = (canBorrow(p) ? `<div style="margin:12px 0">${btn('borrow:' + id, `Borrow until the season ends, ${cash(loanFee(p))}`, kd === 'loan' ? '' : 'alt')}<p class="sm dim" style="margin-top:6px">You also pay their wages of ${wk(wage(p))} a week.</p></div>` : ''), main = kd === 'loan' && lent ? 'alt' : '';
    profile(+id, (kd === 'loan' ? lent : '') + (m.c < 0 ? btn(`bid:${id}:1`, `Pay a ${cash(m.price)} signing fee`) : G.cold.includes(+id) ? '<p>They have stopped talking until after the next match.</p>' : `<div class="stack">${btn(`bid:${id}:1`, `Pay ${cash(m.price)}`, main)}<div class="g2">${btn(`bid:${id}:0.9`, `Offer ${cash(m.price * .9)}`, 'alt')}${btn(`bid:${id}:0.8`, `Offer ${cash(m.price * .8)}`, 'alt')}</div><p class="sm dim">${m.ap ? `${know(p) ? `Worth ${cash(value(p))}, but not` : 'Not'} for sale, so ${club(p.c).name} want more. ` : ''}They would sign for ${count(signFor(p), 'season')} after this one, on ${cash(askPay(p, signFor(p), 'buy'))} a week. A low offer may end the talks. You have ${cash(me().money)}.</p></div>`) + (canFree(p) ? `<div style="margin-top:12px">${btn('con:' + id, 'Sign for free at the end of the season', 'alt')}</div>` : '') + (kd === 'loan' ? '' : lent) + `<div style="margin-top:12px">${btn('short:' + id, G.short.includes(+id) ? 'Remove from shortlist' : 'Add to shortlist', 'alt')}</div>`); },
  bid(id, f) { const n = G.P[id].n, r = bid(+id, +f); save(); if (r === 'ok') { close(); toast(`${n} has signed`); } else { toast(r); if (G.cold.includes(+id)) close(); } render(); },
  sell(id) { const n = G.P[id].n, r = sell(+id); if (r === 'ok') { sel = null; save(); toast(`${n} sold`); } else { save(); toast(r); } answered(); }, reject(id) { G.offers = G.offers.filter(o => o.id !== +id); save(); answered(); },
  list(id) { id = +id; const on = G.listed.includes(id); G.listed = on ? G.listed.filter(x => x !== id) : [...G.listed, id]; save(); close(); render(); toast(on ? 'Taken off the list' : 'Listed. Offers arrive after matches.'); },
  release(id) { const p = G.P[id], cost = pay(p) * 6; open(head(`Release ${p.n}?`) + `<p style="margin-bottom:16px">They leave for nothing and you pay ${cash(cost)} to end the contract.</p><div class="g2">${btn('release2:' + id, 'Release')}${btn('close', 'Keep', 'alt')}</div>`); },
  release2(id) { const p = G.P[id]; if (squad(G.me).length <= 16) return toast('You need at least 16 players.'); if (p.pos === 'GK' && squad(G.me).filter(q => q.pos === 'GK').length < 2) return toast('You cannot release your only goalkeeper.'); me().money -= pay(p) * 6; delete G.P[id]; tidy(); sel = null; syncOrder(); save(); close(); render(); toast(`${p.n} released`); },
  play() { sel = null; startMatch(); },
  pause() { paused = !paused; ctl(); }, speed() { set.speed = { 1: 2, 2: 4, 4: 0 }[set.speed] ?? 1; keepSet(); ctl(); if (!set.speed) toast('Highlights: only the big moments'); }, seeing(v) { set.speed = +v ? set.speed || 1 : 0; keepSet(); render(); },
  mtac() { cutClip(); mSel = null; tt = 'shape'; mtac(''); }, mtac2() { cutClip(); mSel = null; tt = 'team'; mtac(''); }, facts() { cutClip(); facts(); },
  tacs() { tt = 'team'; rSel = null; tacSheet(); }, tt(k) { tt = k; rSel = null; mSel = null; tacSheet(M ? mtac.note : ''); },
  ts(k, v) { if (M) M.setTac(us, { [k]: +v }); else me().tac[k] = +v; kept(); },
  rsel(id) { rSel = rSel === +id ? null : +id; tacSheet(M ? mtac.note : ''); }, rset(id, k) { if (M) M.setRole(us, +id, k); else me().roles[id] = k; rSel = null; kept(); },
  mset(id) { if (M) M.setMark(us, +id); else me().mark = +id; kept(); },
  psave(i) { const b = board0(); G.plans[i] = { form: b.form, tac: { ...b.tac }, roles: { ...b.roles } }; kept(); toast(`Saved as tactic ${+i + 1}`); },
  puse(i) {
    const p = G.plans[i]; if (!p) return; const roles = { ...p.roles };
    if (M) { M.teams[us].roles = roles; M.setTac(us, p.tac); M.setForm(us, p.form); } else Object.assign(me(), { form: p.form, tac: { ...p.tac }, roles });
    kept(); toast(`Tactic ${+i + 1} is on`);
  },
  ready(i) { const t = fullTac(PLANS[i][2]); if (M) M.setTac(us, t); else me().tac = t; kept(); },
  scout() { scoutSheet(); }, try(k, v) { me().tac[k] = +v; save(); render(); scoutSheet(); }, smark(id) { me().mark = me().mark === +id ? 0 : +id; save(); render(); scoutSheet(); },
  mpos(id) {
    id = +id; const a = M.on(us, id); if (!a) return; if (a.role === 'GK' && a.p.pos === 'GK') return toast(`${last(a.p)} stays in goal`); // so a slip cannot put a striker between the posts
    if (!mSel || mSel === id) { mSel = mSel === id ? null : id; return mtac(); }
    const b = M.on(us, mSel), goal = a.role === 'GK' ? b : b && b.role === 'GK' ? a : null; moved(M.swap(us, mSel, id)); if (goal) toast(`${last(goal.p)} is now in goal`);
  },
  mslot(i) { if (!mSel) return toast('Tap a player first, then the space.'); i = +i; const g = M.on(us, mSel); if (g && g.role === 'GK') return toast('Someone has to stay in goal. Tap a team-mate to swap.'); moved(M.takeSlot(us, mSel, i)); },
  msub() { cutClip(); sOff = sOn = null; msub(); }, pickoff(id) { sOff = sOff === +id ? null : +id; trySub(); }, pickon(id) { sOn = sOn === +id ? null : +id; trySub(); },
  mform(f) { mSel = null; M.setForm(us, f); keepMatch(); mtac(); },
  talk(k) { const d = M.score[us] - M.score[1 - us]; // right words depend on the score, with some luck
    const e = { praise: d > 0 ? .03 : d === 0 ? .01 : -.03, calm: d > 0 ? .01 : .02, demand: d < 0 ? .04 : d === 0 ? .02 : -.02 }[k] + rnd(-.02, .02); M.boost[us] = 1 + e; close(); M.resume(); keepMatch(true); $('#say').textContent = e > .015 ? 'The players come out fired up.' : e < -.01 ? 'That did not go down well in the dressing room.' : 'The players take it on board.'; },
  skip() { open(head('Skip to full time?') + `<p style="margin-bottom:16px">Your assistant makes the changes for the rest of the match.</p>${btn('skip2', 'Skip to the result')}`); },
  skip2() { sheetClose = null; close(); cutClip(); lateRed = null; M.finish(); seen = M.events.length; keepMatch(true); },
  async after() { if (busy || !M) return; if (F.k) return A.afterCup(); busy = true; sheetClose = null;
    open(`<h2>Other results</h2><div class="bar" style="margin-top:14px"><i id="rp" style="width:0"></i></div>`, null); cancelAnimationFrame(raf);
    const m = M, r = G.round, todo = otherFixtures(F), sims = []; // a few at a time, so the phone stays responsive
    for (const x of todo) { if (sims.length % 2 === 0) { $('#rp').style.width = sims.length / todo.length * 100 + '%'; await new Promise(r => setTimeout(r)); } sims.push([x, makeMatch(x).finish()]); }
    playRound(F, m, sims); M = null; F = null; G.live = null; ro.disconnect(); save(); swell(0, 0); tab = 'home'; busy = false;
    open(head(`Round ${r + 1} results`) + `<div style="margin:0 -16px 16px">${G.fix.filter(f => f.r === r && f.d === me().div).map(fx).join('')}</div>${btn('close', 'Back to the club')}`, () => { if (G.over) A.sacked(); else render(); }); },
  afterCup() {
    const f = F, m = M; sheetClose = null; cancelAnimationFrame(raf); playCup(f, m); M = null; F = null; G.live = null; ro.disconnect(); save(); swell(0, 0); tab = 'home';
    const c = G.cups.find(c => c.k === f.k), pay = G.lr[2];
    open(head(`${cupName(c)}`) + `<p style="margin-bottom:10px">${cupState(c)}${pay ? ` The match brought in ${cash(pay)}.` : ''}</p><h3 style="margin-bottom:6px">${stageName(c, f.st)}</h3><div style="margin:0 -16px 16px">${c.f.filter(x => x[0] === f.st).sort((a, b) => mineIn(c, b) - mineIn(c, a)).map(x => fx(rowFix(x))).join('')}</div><div class="stack">${btn('cupsee:' + c.k, 'See the whole competition', 'alt')}${btn('close', 'Back to the club')}</div>`, () => { if (G.over) A.sacked(); else render(); }); },
  cupsee(k) { sheetClose = null; close(); ck = k; sub = 'cup'; tab = 'league'; render(); view.scrollTop = 0; }, ck(k) { ck = k; render(); }, far() { toast('This player is at a club abroad and not for sale to you.'); },
  season() { if (G.round < rounds() || nextFix()) return; const s = endSeason(); save(); sel = null; div = null;
    const won = s.pos === 1, up = s.up.includes(G.me), dn = s.down.includes(G.me);
    open(head(won ? 'Champions' : up ? 'Promoted' : dn ? 'Relegated' : `You finished ${ord(s.pos)}`, false) + `<div class="row" style="margin-bottom:14px">${crest(me()).replace('class="crest"', 'class="crest" style="width:72px;height:84px;flex:none"')}<p>${won ? `${me().name} win the ${divs()[s.div]}. ` : ''}${up ? `You will play in ${theDiv(divs()[0])} next season. ` : dn ? `You will play in ${theDiv(divs()[1])} next season. ` : ''}Prize money of ${cash(s.prize)} is in the bank.</p></div><ul class="list">${[...s.champs.map((c, i) => [`${divs()[i]} winners`, club(c).name]), ...(s.cups || []).map(c => [`${c[0]} winners`, c[1]]), ...(s.eu ? [['Next season', `You play in the ${s.eu}`]] : []), ['Going up', s.up.map(c => club(c).name).join(', ')], ['Going down', s.down.map(c => club(c).name).join(', ')], ['Top scorer', `${s.top[0]}, ${s.top[1]}`], ...s.obj.map(([t, y, rw]) => [t, y ? `Done, ${cash(rw)}` : 'Missed']), ...(s.out.length ? [['Retired', s.out.join(', ')]] : []), ...(s.left && s.left.length ? [['Left when their contracts ended', s.left.join(', ')]] : []), ...(s.back && s.back.length ? [['Back from loan', s.back.join(', ')]] : []), ...(s.joined && s.joined.length ? [['Joined for free', s.joined.join(', ')]] : [])].map(([a, b]) => `<li class="row"><span class="dim" style="flex:none;max-width:48%">${a}</span><span class="r grow">${b}</span></li>`).join('')}</ul><h3 style="margin:14px 0 4px">From the academy</h3>${s.youth.map(i => { const p = G.P[i]; return `<div class="row" style="padding:6px 0"><span class="pos" style="width:38px">${p.st}</span><span class="grow">${p.n}, ${p.age}</span><span class="num" style="font-size:22px">${ovr(p)}</span></div>`; }).join('')}<div style="margin-top:16px">${btn('close', `Start season ${G.season}`)}</div>`, () => { if (G.over) A.sacked(); else render(); }); },
  sacked() { const L = G.clubs.filter(c => c.id !== G.me).sort((a, b) => Math.abs(repNeed(strength(a.id)) - G.rep + 10) - Math.abs(repNeed(strength(b.id)) - G.rep + 10)).slice(0, 6); chooser(L, 'job', 'You have been sacked', `${me().name} have let you go. These clubs would take you on.`); }
};
document.addEventListener('click', e => { // a tap on open grass moves the picked player there
  const z = e.target.closest('#board'); if (!z || e.target.closest('[data-act]')) return; if (!mSel) return toast('Tap a player first, then the space.');
  const r = z.getBoundingClientRect(), g = M.on(us, mSel); if (g && g.role === 'GK') return toast('Someone has to stay in goal. Tap a team-mate to swap.');
  moved(M.moveTo(us, mSel, ((e.clientX - r.left) / r.width * 100 - 11) / 78, (89 - (e.clientY - r.top) / r.height * 100) / 98));
});
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; const [f, ...a] = b.dataset.act.split(':'); A[f](...a); });
shade.addEventListener('click', () => { if (!busy && !(M && (M.over || M.waiting))) close(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !sheet.hidden && !busy && !(M && (M.over || M.waiting))) close(); if (e.key === ' ' && M && sheet.hidden && e.target === document.body) { e.preventDefault(); A.pause(); } });
document.addEventListener('change', e => { const k = e.target.dataset.kick; if (!k) return; (M ? M.teams[us].sets : me().sets)[k] = +e.target.value; if (M) keepMatch(true); else save(); });
document.addEventListener('input', e => { const w = e.target.dataset.own; if (w && nc) { nc[w] = e.target.value; return ncFresh(); } if (e.target.id === 'q') { query = e.target.value; $('#res').innerHTML = found(); } });
addEventListener('pagehide', () => keepMatch(true));
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (M && !busy) { if (!paused) { paused = true; ctl(); } keepMatch(true); } if (ac) ac.suspend(); push(); } else if (ac && set.sound) ac.resume(); });

/* ---------- start ---------- */
function boot(d) {
  title(); const settle = () => { if (cloudReady) return; cloudReady = true; if (d && d.go && local) { tab = d.tab; query = d.query || ''; A.resume(); } else title(); };
  setTimeout(settle, 7000); findCloud().catch(() => { }).then(settle);
  window.claude?.hot?.snapshot(() => ({ go: !!(G && G.me >= 0 && !nav.hidden || M), tab, query }));
}
if (window.claude?.hot?.ready) window.claude.hot.ready(boot); else boot(window.claude?.hot?.data);
}
