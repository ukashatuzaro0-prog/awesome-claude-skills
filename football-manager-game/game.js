/* League, clubs, money, transfers and careers. No DOM in this file. */
let G = null;
// careers started before the real leagues were added have no G.lg and keep their own two divisions
const divs = () => G.lg ? LEAGUES[G.lg].d : ['Premier Division', 'Second Division'], movers = () => G.lg ? LEAGUES[G.lg].pr : 2;
const size = d => G.clubs.reduce((n, c) => n + (c.div === d), 0), rounds = (d = me().div) => 2 * (size(d) - 1);
const rank10 = c => 1 + (place(c) - 1) * 9 / (size(club(c).div) - 1); // league position on a 1 to 10 scale
const FIRST = 'Adam Ben Callum Dan Elliot Finn George Harry Isaac Jack Kieran Liam Marcus Nathan Owen Paul Reece Sam Tom Will Ade Kofi Musa Emeka Tunde Ibrahim Yaw Sadiq Luca Marco Matteo Diego Pablo Javi Bruno Rui Tiago Nuno Hugo Theo Antoine Jules Lars Emil Oskar Nils Jan Milan Luka Ivan Kenji Haru Min Jae Omar Karim Yusuf Mateus Rafa Leon Felix'.split(' ');
const LAST = 'Archer Barlow Cole Dawes Ellison Frost Grant Hale Ingram Jarvis Keane Lowe Marsh Nolan Oakes Pryce Quinn Rowe Shaw Tate Vance Ward York Afolabi Boateng Danso Eze Bello Mensah Okoro Sarr Traore Bianchi Conti Ferri Romano Alves Costa Darvelo Lopes Morilla Navarro Ortega Reyes Sandoval Vidal Blanc Dubois Laurent Moreau Berg Dahl Holmby Lind Novak Petrov Kovac Horvat Sato Mori Tanaka Park Kim Haddad Nasser Aziz Becker Vogel Krause Weiss'.split(' ');
const OFFS = {
  GK: { pac: -25, sho: -45, pas: -12, dri: -30, def: -30, phy: 0, ref: 0 }, DF: { pac: -4, sho: -24, pas: -8, dri: -12, def: 2, phy: 4, ref: -50 },
  MF: { pac: 0, sho: -8, pas: 3, dri: 2, def: -7, phy: -3, ref: -50 }, FW: { pac: 3, sho: 2, pas: -8, dri: 0, def: -32, phy: -2, ref: -50 }
};
const KEYS = ['pac', 'sho', 'pas', 'dri', 'def', 'phy', 'ref'];
const ri = (a, b) => Math.floor(rnd(a, b + 1));

function nameFor(c) { const L = G.lg && c >= 0 && Math.random() < .6 && LEAGUES[G.lg]; return L ? pick(L.first.split(' ')) + ' ' + pick(L.last.split(' ')) : pick(FIRST) + ' ' + pick(LAST); }
// real players: a style decides the shape of their ratings, market value and age decide the level
const SIDE = { back: { pac: 10, dri: 8, pas: 6, phy: -5, sho: 4 }, mid: { pac: 9, dri: 6, def: -2 }, wing: { pac: 9, dri: 9, pas: 6, sho: -5, phy: -9 } };
const STYLES = { GK: ['GK', 'Goalkeeper'], LB: ['DF', 'Left-back', SIDE.back], CB: ['DF', 'Centre-back', { pac: -3, phy: 4 }], RB: ['DF', 'Right-back', SIDE.back],
  DM: ['MF', 'Defensive midfielder', { def: 13, sho: -5, phy: 7, dri: -3 }], CM: ['MF', 'Central midfielder', {}], AM: ['MF', 'Attacking midfielder', { sho: 8, dri: 6, def: -10 }], LM: ['MF', 'Left midfielder', SIDE.mid], RM: ['MF', 'Right midfielder', SIDE.mid],
  LW: ['FW', 'Left winger', SIDE.wing], ST: ['FW', 'Striker', { sho: 4, phy: 5, pac: -2 }], RW: ['FW', 'Right winger', SIDE.wing] };
const WANT = { GK: { GK: 1 }, DF: { CB: 4, LB: 2, RB: 2 }, MF: { CM: 3, DM: 2, AM: 1, LM: .6, RM: .6 }, FW: { ST: 3, LW: 1, RW: 1 } }; // a balanced squad
function lacking(L, pos) { // the position this squad is shortest of in that line
  const n = k => L.filter(p => p.st === k).length / WANT[pos][k]; return Object.keys(WANT[pos]).reduce((m, k) => n(k) < n(m) ? k : m);
}
/* careers from before exact positions: real players get theirs from the squad lists, everyone else by what they are good at and what the club needs */
function settle(g) {
  const real = {}; for (const c of Object.values(SQUADS[g.lg] || {})) for (const l of c.split(';')) { const [n, st] = l.split('|'); real[n] = n in real && real[n] !== st ? '' : st; }
  const C = {}; for (const p of Object.values(g.P)) { const st = (p.rl || !WORLD.real) && real[p.n]; if (st && STYLES[st][0] === p.pos) p.st = st; (C[p.c] = C[p.c] || []).push(p); }
  for (const L of Object.values(C)) for (const p of L.sort((a, b) => a.id - b.id)) if (!STYLES[p.st]) {
    const old = p.st, few = (a, b) => L.filter(q => q.st === a).length <= L.filter(q => q.st === b).length ? a : b, wide = p.pac + p.dri - p.phy - p.def;
    p.st = p.pos === 'GK' ? 'GK' : old === 'FB' ? few('LB', 'RB') : old === 'WG' ? few('LW', 'RW') : old === 'WM' ? few('LM', 'RM') : lacking(L, p.pos);
    if (!old && p.pos !== 'GK') { const s = lacking(L.filter(q => q !== p), p.pos), side = s[0] === 'L' || s[0] === 'R'; if (side) { const mate = L.filter(q => q.id > p.id && !q.st && q.pos === p.pos); if (mate.some(q => q.pac + q.dri - q.phy - q.def > wide)) p.st = { DF: 'CB', MF: 'CM', FW: 'ST' }[p.pos]; } } // the quicker ones go out wide
  }
}
const SQUADS = {}; // league > club > squad, from players.json (made by tools/build_players.py)
function loadSquads(rows) { let n = 0; for (const r of rows) (SQUADS[r.l] = SQUADS[r.l] || {})[r.c] = String(r.p).replace(/[<>&"]/g, '').replace(/\|(FB|WG|WM)\|/g, (m, k) => `|${'LR'[n++ % 2]}${{ FB: 'B', WG: 'W', WM: 'M' }[k]}|`); }
function mkReal(line, c, base) {
  const [n, st, age, r, pot, no] = line.split('|'), p = mkPlayer(STYLES[st][0], +r || Math.round(base + rnd(-5, 3)), +age || ri(20, 31), c, st);
  Object.assign(p, { n, no: +no }, WORLD.real ? { sk: 2, hr: 0, rl: 1 } : {}); if (+pot) p.pot = Math.max(+pot, ovr(p)); return p; // one neutral look for real people, rather than a guess at theirs
}
function mkPlayer(pos, target, age, c, st) {
  st = st || lacking(c >= 0 ? squad(c) : Object.values(G.P).filter(p => p.c < 0), pos);
  const p = { id: ++G.nid, n: nameFor(c), pos, age, c, fit: ri(88, 100), mor: ri(50, 72), inj: 0, susp: 0, yc: 0, g: 0, a: 0, ap: 0, rs: 0, no: 0, sk: ri(0, 4), hr: ri(0, 5), pl: 0, up: 0, pac: 0, sho: 0, pas: 0, dri: 0, def: 0, phy: 0, ref: 0, pot: 0, st, pe: pick(TK), tk: 0, bn: 0, pm: 0, want: 0, rl: 0 }, shape = st && STYLES[st][2] || {};
  for (const k of KEYS) p[k] = clamp(target + OFFS[pos][k] + (shape[k] || 0) + (st ? ri(-3, 3) : ri(-7, 7)), 8, 97);
  const d = target - rate(p, pos); for (const k in WEIGHTS[pos]) p[k] = clamp(Math.round(p[k] + d), 10, 98);
  p.pot = clamp(ovr(p) + (age < 24 ? ri(2, 5 + (24 - age) * 2) : ri(0, 2)), ovr(p), 94);
  p.ce = term(p); p.wg = 0; G.P[p.id] = p; return p;
}
function value(p) {
  const o = ovr(p), f = p.age < 24 ? 1.15 + Math.max(0, p.pot - o) * .05 : p.age < 29 ? 1.1 : p.age < 31 ? .85 : p.age < 33 ? .55 : .28;
  const v = 20000 * Math.exp((o - 40) * .165) * f; return Math.max(15000, Math.round(v / (v > 1e6 ? 50000 : 5000)) * (v > 1e6 ? 50000 : 5000));
}
const wage = p => { const v = value(p); return Math.round((900 + Math.min(v, 5e6) * .0024 + Math.max(0, v - 5e6) * .0011) / 100) * 100; };
const squad = c => c >= 1000 ? Object.values(foreign(c).P) : Object.values(G.P).filter(p => p.c === c); // 1000 and up: clubs from other countries, see people.js
const ok = p => !p.inj && !p.susp;
const club = i => i >= 1000 ? foreign(i).club : G.clubs[i];
const who = id => id >= 1e6 ? foreign(Math.floor(id / 1000)).P[id] : G.P[id];
const me = () => G.clubs[G.me];
const avail = c => squad(c).filter(ok);
const strength = c => { const s = squad(c); if (!s.length) return 60; s.sort((a, b) => ovr(b) - ovr(a)); const t = s.slice(0, 14); return t.reduce((n, p) => n + ovr(p), 0) / t.length; };

function number(c) {
  const used = new Set(squad(c).map(p => p.no).filter(Boolean)); let n = 1;
  for (const p of squad(c).sort((a, b) => 'GDMF'.indexOf(a.pos[0]) - 'GDMF'.indexOf(b.pos[0]))) if (!p.no) { while (used.has(n)) n++; p.no = n; used.add(n); }
}
function newGame(lg) {
  G = { v: 2, lg, cid: Date.now(), nid: 0, P: {}, clubs: [], season: 1, round: 0, me: -1, order: [], news: [], offers: [], market: [], listed: [], board: 60, hist: [], train: 'tec', fin: [], fix: null, over: null, plans: [null, null, null], short: [], cold: [], jobs: [], talks: [], moves: [], abroad: [], pre: [], ren: 0, loans: [], kn: [], sj: [], met: [], nr: 0, ind: {}, df: 'normal' };
  LEAGUES[lg].t.forEach((rows, div) => rows.split('\n').forEach(l => {
    const [name, sh, c1, c2, pat, ground, cap, r] = l.split('|'), base = +r, id = G.clubs.length;
    G.clubs.push({ id, name, sh, c1, c2, pat, ground, div, base, cap: Math.round(cap * 1000), money: Math.round((div ? 12 * Math.exp((base - 62) * .12) : 25 * Math.exp((base - 70) * .19))) * 1e5, stad: 1, tg: div ? 1 : 2, ya: div ? 1 : 2, form: pick(Object.keys(FORMS)), tac: { ment: 0, press: ri(-1, 1), pass: ri(-1, 1) } });
    const real = (SQUADS[lg] || {})[name], k = G.clubs[id]; k.ch = newChair();
    if (real) { const seen = new Set(); for (const p of real.split(';').map(l => mkReal(l, id, base))) { if (seen.has(p.no)) p.no = 0; seen.add(p.no); } if (squad(id).length > 15) k.base = Math.round(strength(id)); }
    fill(id, base - 1, true); k.fund = fundFor(k);
  }));
  for (const c of G.clubs) setWay(c.id);
  schedule(); startCups(0); refreshMarket();
}
function fill(c, base, fresh) {
  const need = { GK: 2, DF: 7, MF: 7, FW: 4 };
  for (const pos in need) {
    let n = squad(c).filter(p => p.pos === pos).length;
    for (; n < need[pos]; n++) { const star = fresh && n < need[pos] / 2; mkPlayer(pos, Math.round(base + (star ? rnd(-1, 5) : rnd(-8, 1))), fresh ? ri(18, 33) : ri(17, 21), c); }
  }
  number(c);
}
function schedule() {
  G.fix = [];
  for (const d of [0, 1]) {
    const t = G.clubs.filter(c => c.div === d).map(c => c.id).sort(() => Math.random() - .5), n = t.length;
    for (let r = 0; r < n - 1; r++) {
      for (let i = 0; i < n / 2; i++) { let h = t[i], a = t[n - 1 - i]; if ((r + i) % 2) [h, a] = [a, h]; G.fix.push({ r, d, h, a }, { r: r + n - 1, d, h: a, a: h }); }
      t.splice(1, 0, t.pop());
    }
  }
}
function table(d) {
  const T = {}; for (const c of G.clubs) if (c.div === d) T[c.id] = { id: c.id, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0, f: [] };
  for (const f of G.fix) if (f.d === d && f.hs !== undefined) for (const [me, op, x, y] of [[f.h, f.a, f.hs, f.as], [f.a, f.h, f.as, f.hs]]) {
    const t = T[me]; t.p++; t.gf += x; t.ga += y; if (x > y) { t.w++; t.pts += 3; } else if (x === y) { t.d++; t.pts++; } else t.l++; t.f.push([f.r, x > y ? 'W' : x === y ? 'D' : 'L']);
  }
  return Object.values(T).map(t => (t.f = t.f.sort((a, b) => a[0] - b[0]).map(x => x[1]).slice(-5), t)).sort((a, b) => b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf || G.clubs[a.id].name.localeCompare(G.clubs[b.id].name));
}
const place = c => table(club(c).div).findIndex(t => t.id === c) + 1;
const nextFix = (c = G.me) => (c === G.me && cupTie()) || G.fix.find(f => f.r === G.round && (f.h === c || f.a === c));
const target = c => { const d = club(c).div; return G.clubs.filter(x => x.div === d).map(x => [x.id, strength(x.id)]).sort((a, b) => b[1] - a[1]).findIndex(x => x[0] === c) + 1; };

function autoPick(list, form) {
  const left = list.filter(ok), xi = [], sc = (p, f) => rate(p, f[0], spotOf(...f)) * (.7 + .3 * p.fit / 100);
  const order = FORMS[form].map((f, i) => i).sort((a, b) => ['GK', 'FW', 'DF', 'MF'].indexOf(FORMS[form][a][0]) - ['GK', 'FW', 'DF', 'MF'].indexOf(FORMS[form][b][0]));
  for (const i of order) {
    if (!left.length) break; const r = FORMS[form][i];
    const b = left.reduce((m, p) => sc(p, r) > sc(m, r) ? p : m); xi[i] = b; left.splice(left.indexOf(b), 1);
  }
  // then swap people about while that makes a better team, so nobody good is wasted out of position
  const F = FORMS[form], V = new Map(), v = (p, i) => { let m = V.get(p); if (!m) V.set(p, m = []); return m[i] ?? (m[i] = sc(p, F[i])); };
  for (let go = xi.length > 10 && 1, n = 0; go && n < 12; n++) { go = 0;
    for (let i = 1; i < 11; i++) {
      for (let j = i + 1; j < 11; j++) if (v(xi[i], j) + v(xi[j], i) > v(xi[i], i) + v(xi[j], j) + .01) { [xi[i], xi[j]] = [xi[j], xi[i]]; go = 1; }
      left.forEach((p, k) => { if (v(p, i) > v(xi[i], i) + .01) { left[k] = xi[i]; xi[i] = p; go = 1; } });
    }
  }
  left.sort((a, b) => ovr(b) - ovr(a)); const gi = left.findIndex(p => p.pos === 'GK'); if (gi > 0) left.unshift(left.splice(gi, 1)[0]);
  return { xi, rest: left };
}
function autoOrder() {
  const { xi, rest } = autoPick(squad(G.me), me().form); const no = squad(G.me).filter(p => !ok(p));
  G.order = [...xi, ...rest, ...no].map(p => p.id);
}
function syncOrder() {
  const s = squad(G.me), ids = new Set(s.map(p => p.id));
  const o = G.order.map(i => ids.has(i) ? i : 0), extra = s.filter(p => !o.includes(p.id)).map(p => p.id);
  for (let i = 0; i < 11; i++) if (!o[i]) { // a sold starter: promote the best fit
    const f = FORMS[me().form][i], r = f[0], sp = spotOf(...f), c = [...o.slice(11).filter(Boolean), ...extra].map(x => G.P[x]).filter(Boolean); if (!c.length) continue;
    const b = c.reduce((m, p) => rate(p, r, sp) * (ok(p) ? 1 : .1) > rate(m, r, sp) * (ok(m) ? 1 : .1) ? p : m), j = o.indexOf(b.id); if (j >= 0) o[j] = 0; else extra.splice(extra.indexOf(b.id), 1); o[i] = b.id;
  }
  G.order = [...o.filter(Boolean), ...extra];
}
function repair() { // swap unavailable starters; returns the changes made
  syncOrder(); const out = [];
  for (let i = 0; i < 11; i++) { const p = G.P[G.order[i]]; if (ok(p)) continue; const f = FORMS[me().form][i], r = f[0], sp = spotOf(...f);
    const c = G.order.slice(11).map(x => G.P[x]).filter(ok); if (!c.length) continue;
    const b = c.reduce((m, q) => rate(q, r, sp) > rate(m, r, sp) ? q : m), j = G.order.indexOf(b.id); G.order[i] = b.id; G.order[j] = p.id; out.push([p, b]); }
  return out;
}
function side(c) {
  const k = club(c);
  if (c === G.me) { const o = G.order.map(i => G.P[i]); return { club: k, xi: o.slice(0, 11), bench: o.slice(11).filter(ok).slice(0, 7), form: k.form, tac: { ...k.tac }, ai: false, roles: { ...k.roles }, sets: { ...k.sets }, mark: k.mark || 0 }; }
  const { xi, rest } = autoPick(squad(c), k.form); return { club: k, xi, bench: rest.slice(0, 7), form: k.form, tac: fullTac(k.tac), ai: true, roles: {}, sets: {}, mark: 0 };
}
/* how hard a career is: us, them = how much each side lifts its game in our matches, lose = how fast the chairman loses faith */
const HARD = {
  easy: { n: 'Easy', us: 1.05, them: 1, lose: .6, d: 'Your players do better in matches, and the chairman is slower to lose faith in you.' },
  normal: { n: 'Normal', us: 1, them: 1, lose: 1, d: 'Every club plays by the same rules.' },
  hard: { n: 'Hard', us: 1, them: 1.035, lose: 1.3, d: 'Other clubs do a little better against you, and the chairman is quicker to lose faith in you.' }
};
const hard = () => HARD[G.df] || HARD.normal;
const makeMatch = f => { const h = side(f.h), a = side(f.a); prepare(h, a); prepare(a, h); const m = new Match(h, a); m.ko = f.ko || null; m.nt = f.nt ? 1 : 0; if (f.h === G.me || f.a === G.me) m.edge = f.h === G.me ? [hard().us, hard().them] : [hard().them, hard().us]; return m; };

/* ---------- how clubs like to play ---------- */
const WAYS = { // the words, the settings, and which squads they suit (each strength is compared with the rest of the division)
  press: ['press high and try to win the ball early', { press: 1, line: 1, tempo: 1, tackle: 1 }, s => s.pac + s.phy * .5 + s.lead * 2],
  poss: ['keep the ball with short, patient passing', { pass: -1, tempo: -1, line: 1, brk: -1 }, s => s.pas * 1.6 + s.lead * 3],
  count: ['sit deep and break quickly', { line: -1, press: -1, pass: 1, brk: 1 }, s => s.fast * .8 - s.lead * 3],
  block: ['defend deep and narrow, and give little away', { ment: -1, line: -1, press: -1, wide: -1, brk: -1 }, s => s.def * 1.4 - s.lead * 4],
  wing: ['attack down both wings', { wide: 1, tempo: 1 }, s => s.dri * .8 + s.pac * .6],
  long: ['play long and direct', { pass: 1, press: 1, wide: 1 }, s => s.phy * 1.4 - s.lead * 2],
  attack: ['throw players forward', { ment: 1, press: 1 }, s => s.sho * 1.4 + s.lead * 2],
  mixed: ['play a balanced game', {}, () => 1]
};
/* ready-made plans for the manager */
const PLANS = [
  ['Balanced', 'No risks and no surprises.', {}],
  ['Keep the ball', 'Short, patient passing that starves them of chances.', { pass: -1, tempo: -1, wide: 1, line: 1, brk: -1 }],
  ['High press', 'Win it back early. Tiring, and open to quick forwards.', { press: 1, line: 1, tempo: 1, tackle: 1 }],
  ['Counter-attack', 'Sit off them, then break at speed.', { press: -1, line: -1, pass: 1, brk: 1 }],
  ['Wing play', 'Stretch the pitch and attack early. Open at both ends.', { ment: 1, wide: 1, tempo: 1 }],
  ['Shut the door', 'Few goals at either end. Good for holding a lead.', { ment: -1, press: -1, line: -1, wide: -1, brk: -1 }]
];
const samePlan = t => PLANS.findIndex(p => Object.entries(fullTac(p[2])).every(([k, v]) => t[k] === v));
const avg = (L, k) => L.length ? L.reduce((n, p) => n + p[k], 0) / L.length : 60;
function squadShape(c) {
  const L = squad(c).filter(p => p.pos !== 'GK').sort((a, b) => ovr(b) - ovr(a)).slice(0, 14), s = {}; for (const k of ['pac', 'sho', 'pas', 'dri', 'def', 'phy']) s[k] = avg(L, k);
  s.fast = avg(L.filter(p => p.pos === 'FW'), 'pac'); const m = ['pac', 'sho', 'pas', 'dri', 'def', 'phy'].reduce((n, k) => n + s[k], 0) / 6; for (const k in s) s[k] -= m; // what they are good at, not how good they are
  const n = size(club(c).div); s.lead = (n / 2 - target(c)) / n * 2; return s;
}
let usual = {}; // the average club in a division
function setWay(c, keep) {
  const k = club(c), s = squadShape(c), key = [G.cid, G.season, k.div].join(); if (!usual[key]) { const L = G.clubs.filter(x => x.div === k.div).map(x => squadShape(x.id)); usual = { [key]: Object.fromEntries(Object.keys(s).map(q => [q, avg(L, q)])) }; }
  for (const q in s) if (q !== 'lead') s[q] -= usual[key][q];
  if (!keep || !WAYS[k.way]) k.way = Object.keys(WAYS).map(w => [w, WAYS[w][2](s) + rnd(12)]).sort((a, b) => b[1] - a[1])[0][0]; k.tac = fullTac(WAYS[k.way][1]);
}
/* computer managers look at the opponent too, though not every time */
function prepare(t, o) {
  if (!t.ai || Math.random() < .45) return; const u = fullTac(o.tac), front = p => p.filter(q => q.pos === 'FW').reduce((n, q) => Math.max(n, q.pac), 0), back = avg(t.xi.filter(p => p.pos === 'DF'), 'pac');
  if (t.tac.line > 0 && front(o.xi) > back + 12) t.tac.line = 0; else if (u.press > 0 && t.tac.pass < 1) t.tac.pass++; else if (u.line > 0 && t.tac.tempo < 1) t.tac.tempo++; else if (u.line < 0 && t.tac.tempo > -1) t.tac.tempo--;
  const star = [...o.xi].filter(p => p.pos !== 'GK').sort((a, b) => ovr(b) - ovr(a))[0]; if (star && ovr(star) > t.xi.reduce((n, p) => n + ovr(p), 0) / t.xi.length + 5 && Math.random() < .5) t.mark = star.id;
}
/* the assistant's look at the next opponent: every line here is something the match engine really does */
function scout(c) {
  const k = club(c), t = fullTac(k.tac), { xi } = autoPick(squad(c), k.form), us = G.order.slice(0, 11).map(i => G.P[i]).filter(Boolean), of = (L, r) => L.filter(p => p.pos === r), best = L => [...L].sort((a, b) => b.pac - a.pac)[0];
  const quick = best(of(xi, 'FW')), ours = best(of(us, 'FW')), theirBack = avg(of(xi, 'DF'), 'pac'), ourBack = avg(of(us, 'DF'), 'pac'), stars = xi.filter(p => p.pos !== 'GK').sort((a, b) => ovr(b) - ovr(a)), tips = [];
  if (t.press > 0) tips.push(['pass', 1, 'Long passing goes over their high press.']);
  if (t.line > 0) tips.push(['tempo', 1, ours && ours.pac > theirBack + 4 ? `Their line is high. A fast tempo lets ${ours.n} run in behind.` : 'Their line is high, so a fast tempo hurts them.']);
  if (quick && quick.pac > ourBack + 8) tips.push(['line', -1, `${quick.n} is quicker than your defence. A deep line takes the space away.`]);
  if (t.line < 0) tips.push(['tempo', -1, 'They sit deep. A slow tempo works better than rushing.']);
  const F = FORMS[k.form], weak = xi.map((p, i) => ({ p, r: Math.round(rate(p, 'DF')), role: F[i][0], x: F[i][1] })).filter(a => a.role === 'DF').sort((a, b) => a.r - b.r)[0]; // their left is our right
  if (weak && weak.r < avg(of(xi, 'DF').map(p => ({ r: rate(p, 'DF') })), 'r') - 2) tips.push(['focus', weak.x < .34 ? 1 : weak.x > .66 ? -1 : 2, `${weak.p.n} is their weakest defender, rated ${weak.r}. Attack ${weak.x < .34 ? 'down your right' : weak.x > .66 ? 'down your left' : 'through the middle'}.`]);
  if (t.wide > 0) tips.push(['wide', 1, 'They play wide. Match their width to keep the game tight, or go narrow for an open one.']);
  if (t.wide < 0) tips.push(['wide', 1, 'They play narrow. Your width opens the game up at both ends.']);
  const gap = strength(c) - strength(G.me); if (gap > 4) tips.push(['ment', -1, 'They are stronger than you. Defend keeps the score down.']); else if (gap < -4) tips.push(['ment', 1, 'You are the stronger side. Attack makes more chances for both teams, and that suits you.']);
  if (!tips.length) tips.push([null, 0, `${stars[0].n} is their best player. Think about man-marking.`]);
  return { way: WAYS[k.way] ? WAYS[k.way][0] : WAYS.mixed[0], tac: t, form: k.form, xi, stars: stars.slice(0, 3), tips, theirBack, ourBack, quick, ours };
}

function apply(f, m) {
  f.hs = m.score[0]; f.as = m.score[1];
  for (const a of m.all()) {
    const p = a.p, w = m.score[a.s] - m.score[1 - a.s]; p.ap++; p.g += a.g; p.a += a.as; p.rs += clamp(a.rt, 3.5, 10); p.fit = Math.round(a.en);
    moodAfter(p, w, a.rt); p.pl = 1;
    if (a.yel && !a.red) { p.yc++; if (p.yc % 5 === 0) p.susp = 1; } if (a.red) p.susp = a.yel ? 1 : 2; if (a.inj) p.inj = a.inj;
  }
}
function news(t, k) { G.news.unshift({ r: G.round, s: G.season, t, k: k || '' }); G.news.length = Math.min(G.news.length, 24); }

// The other division may have more or fewer rounds, so it keeps pace: both finish together.
function otherFixtures(f) {
  const d = me().div, upTo = Math.floor((G.round + 1) * rounds(1 - d) / rounds(d));
  return G.fix.filter(x => x !== f && x.hs === undefined && (x.d === d ? x.r === G.round : x.r < upTo)).sort((a, b) => a.r - b.r);
}
const gateNow = (c = me()) => { const att = Math.round(c.cap * clamp(.55 + G.board / 300 + (10 - rank10(G.me)) * .022, .4, 1)); return [att * (c.div ? 17 : 27), att]; };
function playRound(f, m, sims) { // everything that happens after the user's match
  sims = sims || otherFixtures(f).map(x => [x, makeMatch(x).finish()]);
  for (const p of Object.values(G.P)) { p.pl = 0; if (p.inj) p.inj--; if (p.susp) p.susp--; }
  apply(f, m); for (const [x, r] of sims) apply(x, r);
  const home = f.h === G.me, d = home ? f.hs - f.as : f.as - f.hs, opp = club(home ? f.a : f.h), gap = strength(G.me) - strength(opp.id);
  const ct = chairT(); G.board = clamp(G.board + clamp(26 / rounds(), .6, 1) * (d < 0 ? ct.lose : d > 0 ? ct.win : 1) * ((d > 0 ? 4 + (gap < -1 ? 3 : 0) : d < 0 ? -4 - (gap > 1 ? 3 : 0) : gap > 2 ? -1 : 1) + (Math.abs(d) > 2 ? Math.sign(d) : 0)), 0, 100);
  const c = me(), pos = rank10(G.me);
  const [gate, att] = home ? gateNow() : [0, 0];
  const sponsor = Math.round((c.div ? 42000 * Math.exp(Math.max(0, c.base - 62) * .06) : 260000 * Math.exp(Math.max(0, c.base - 70) * .11)) * (1 + (10 - pos) * .03)), wages = squad(G.me).reduce((t, p) => t + pay(p), 0), up = (c.stad + c.tg + c.ya - 3 + scoutsOf(c) - 2 + coachSum(c)) * 6000;
  c.money += gate + sponsor - wages - up; G.fin.unshift({ r: G.round, gate, sponsor, wages, up, att }); G.fin.length = Math.min(G.fin.length, 18);
  if (c.money < 0) { G.board = Math.max(0, G.board - 3); news('The club is overdrawn. The board wants players sold.', 'bad'); }
  { const was = Object.keys(G.ind).filter(ownWork).map(i => [G.P[i], ovr(G.P[i])]); for (const p of Object.values(G.P)) weekly(p); const L = was.filter(([p, o]) => ovr(p) > o); if (L.length) news(`Individual training is paying off for ${L.map(([p]) => `${p.n} (now ${ovr(p)})`).join(', ')}.`, 'good'); }
  for (const p of squad(G.me)) { if (p.inj) p.pl && news(`${p.n} is injured and out for ${p.inj} ${p.inj > 1 ? 'matches' : 'match'}.`, 'bad'); else if (p.susp && p.pl) news(`${p.n} is suspended for ${p.susp} ${p.susp > 1 ? 'matches' : 'match'}.`, 'bad'); }
  G.rep = clamp(G.rep + (d > 0 ? (gap < 0 ? .7 : .35) : d < 0 ? (gap > 0 ? -.6 : -.3) : 0), 1, 99);
  G.lr = null; G.round++; cups(); concerns(); contracts(); loansWeek(); scoutsWeek(); reviewMini(); jobMarket(); topUp(); if (Math.random() < .8) clubDeal(); offers(); refreshMarket(); syncOrder();
  if (G.board <= 0) G.over = 'sacked'; else if (G.board < 20) news('The board is losing patience. Results must improve.', 'bad');
}
const FOCUS = { fit: ['phy', 'pac'], att: ['sho', 'dri'], def: ['def', 'phy'], tec: ['pas', 'dri'] };
function weekly(p) {
  const pace = 18 / rounds(), mine = p.c === G.me, c = p.c >= 0 ? club(p.c) : null, tg = c ? c.tg : 1, own = ownWork(p.id), rest = own === 'rest', work = !rest && own;
  p.fit = Math.min(100, p.fit + (rest ? 40 : mine && G.train === 'fit' ? 34 : 27) + tg * 1.5 - Math.max(0, p.age - 30)); p.fit = Math.round(p.fit);
  if (!p.pl && p.c >= 0 && ovr(p) > 60 && mine) p.mor = Math.max(20, p.mor - 1);
  const o = ovr(p), keys = Object.keys(WEIGHTS[p.pos]), bump = v => { const f = v > 0 && work && Math.random() < .45 && Math.random() < easy(p, work) ? work : mine && p.pos !== 'GK' && Math.random() < .5 ? pick(FOCUS[G.train]) : pick(keys); if (v < 0 && f === work && Math.random() < .6) return; p[f] = clamp(p[f] + v, 8, 98); };
  if (o < p.pot && p.age < 28) { if (!rest && Math.random() < ((p.age < 22 ? .3 : .17) + tg * .05 + (mine ? coachLv(p.pos, c) * .06 : 0) + (work ? .04 : 0) + (p.pl ? loan(p.id) ? .6 : .12 : 0) + (p.pe === 'pro' ? .12 : 0)) * clamp((92 - o) / 24, .1, 1) * pace * (p.pos === 'GK' ? .3 : 1)) { bump(1); bump(1); } }
  else if (p.age > 31 && Math.random() < (p.age - 30) * (p.pe === 'pro' ? .018 : .035) * pace) bump(-1);
  if (mine && ovr(p) > o) p.up = (p.up || 0) + 1;
}

/* ---------- transfers ---------- */
function refreshMarket() {
  const lv = G.me >= 0 ? strength(G.me) : 66;
  G.market = G.market.filter(m => G.P[m.id] && G.P[m.id].c === m.c && Math.random() < .55); G.cold = [];
  for (const p of Object.values(G.P)) if (p.c === -1 && Math.random() < .4) { delete G.P[p.id]; G.market = G.market.filter(m => m.id !== p.id); }
  const have = new Set(G.market.map(m => m.id));
  const pool = Object.values(G.P).filter(p => p.c >= 0 && p.c !== G.me && !have.has(p.id) && !going(p.id) && !loan(p.id) && Math.abs(ovr(p) - lv - 1) < 8).sort(() => Math.random() - .5);
  while (G.market.length < 15 && pool.length) { const p = pool.pop(); G.market.push({ id: p.id, c: p.c, price: Math.round(value(p) * shorter(p) * rnd(1, 1.35) / 5000) * 5000 }); }
  if (G.me >= 0) for (let i = 0; i < 2; i++) { const p = mkPlayer(pick(['GK', 'DF', 'MF', 'FW']), Math.round(Math.min(lv, 74) + rnd(-9, 0)), ri(24, 34), -1); G.market.push({ id: p.id, c: -1, price: signFee(p) }); }
}
const signFee = p => Math.max(5000, Math.round(value(p) * .8 / 5000) * 5000); // a free agent has no club to pay, but wants a signing fee
function tidy() { // drop anything that points at a player who has left
  const mine = x => G.P[x] && G.P[x].c === G.me;
  for (const i in G.ind) if (!mine(i) && !(loan(+i) && loan(+i).o === G.me)) delete G.ind[i];
  G.talks = G.talks.filter(t => mine(t.id)); G.offers = G.offers.filter(o => mine(o.id) && club(o.c)); G.listed = G.listed.filter(mine); G.market = G.market.filter(m => G.P[m.id] && G.P[m.id].c === m.c);
  G.offers = G.offers.filter(o => club(o.c).fund >= o.fee); G.short = G.short.filter(i => G.P[i] && G.P[i].c !== G.me);
  const c = me(); if (c && c.sets) { for (const i in c.roles) if (!mine(i) || !c.roles[i]) delete c.roles[i]; for (const k in c.sets) if (!mine(c.sets[k])) delete c.sets[k]; if (!G.P[c.mark]) c.mark = 0; }
}
/* what the other clubs can spend: about twice the price of a player at their level, topped up over the season */
const fundFor = c => Math.round(2.2e4 * Math.exp((c.base - 40) * .165) * 2.2 / 1e5) * 1e5 || 1e5;
const topUp = () => { for (const c of G.clubs) if (c.id !== G.me) c.fund = Math.round(Math.max(c.fund, Math.min(fundFor(c) * 2, c.fund + fundFor(c) * .8 / rounds()))); };
/* the one price for a player at another club: the listed price, or a premium that stays the same all season if they are not for sale */
function deal(id) {
  const p = G.P[id], m = G.market.find(x => x.id === id), l = loan(id); if (l) return { id, c: l.o, price: Math.round(value(p) * shorter(p) * 1.25 / 5000) * 5000, ap: 1 }; if (m) return m;
  const h = Math.abs(Math.sin(id * 12.9898 + G.season * 78.233) * 43758.5453) % 1; return { id, c: p.c, price: Math.round(value(p) * shorter(p) * (1.35 + h * .45) / 5000) * 5000, ap: 1 };
}
function bid(id, frac) { // returns 'ok' or a reason
  const m = deal(id), p = G.P[id], cost = Math.round(m.price * frac / 5000) * 5000;
  if (going(id)) return `${p.n} has already agreed to join ${club(going(id).c).name}.`;
  const l = loan(id); if (l && p.c !== G.me) return `${p.n} is out on loan.`;
  if (!l && squad(G.me).length >= 30) return 'Your squad is full. 30 players is the limit.';
  if (me().money < cost) return 'You cannot afford that fee.';
  if (G.cold.includes(id)) return 'They have stopped talking until after the next match.';
  if (ovr(p) > strength(G.me) + (p.pe === 'ambitious' ? 5 : 9)) { G.cold.push(id); return `${p.n} is not interested in joining a club of your level.`; }
  if (frac < 1 && Math.random() > (frac >= .9 ? .6 : .25)) { G.cold.push(id); return `${club(p.c).name} turned the offer down.`; }
  me().money -= cost; const from = m.c; G.loans = G.loans.filter(x => x !== l); if (from >= 0) club(from).fund += cost;
  [p.wg, p.ce] = [askPay(p, signFor(p), 'buy'), G.season + signFor(p)]; p.c = G.me; p.pd = cost; p.sn = G.season; p.no = 0; p.mor = 70; p.want = 0; p.bn = 0; p.pm = 0; G.market = G.market.filter(x => x.id !== id); number(G.me); if (from >= 0) fill(from, club(from).base - 3);
  syncOrder(); news(`${p.n} signs ${from < 0 ? 'as a free agent' : 'from ' + club(from).name} for ${cash(cost)}.`, 'good'); return 'ok';
}
const room = c => c.fund - G.offers.reduce((n, o) => n + (o.c === c.id ? o.fee : 0), 0); // what is left after the offers they have already made
const buyers = (p, least) => G.clubs.filter(c => c.id !== G.me && room(c) >= least && Math.abs(strength(c.id) - ovr(p)) < 10);
function offers() {
  G.offers = G.offers.filter(o => G.P[o.id] && G.P[o.id].c === G.me && o.r >= G.round - 1);
  for (const p of squad(G.me)) {
    const l = G.listed.includes(p.id) || p.want, vl = value(p) * shorter(p); if (loan(p.id) || going(p.id) || G.offers.some(o => o.id === p.id) || Math.random() > (l ? .6 : .012 * Math.max(1, ovr(p) - strength(G.me)))) continue;
    const cap = p.sn === G.season ? p.pd : Infinity; // no quick profit: buyers know what you just paid
    let fee = Math.min(cap, Math.round(vl * (l ? rnd(.75, 1.1) : rnd(1.05, 1.5)) / 5000) * 5000);
    const can = buyers(p, Math.min(cap, vl * (l ? .75 : 1.05))); if (!can.length) continue;
    const b = pick(can); fee = Math.min(fee, Math.floor(room(b) / 5000) * 5000);
    G.offers.push({ id: p.id, c: b.id, r: G.round, fee });
  }
}
function sell(id) {
  const o = G.offers.find(x => x.id === id), p = G.P[id]; if (!o) return 'That offer is no longer there.';
  if (squad(G.me).length <= 16) return 'You need at least 16 players.';
  if (p.pos === 'GK' && squad(G.me).filter(q => q.pos === 'GK').length < 2) return 'You cannot sell your only goalkeeper.';
  if (p.pe === 'loyal' && !p.want && !G.listed.includes(id) && Math.random() < .6) { G.offers = G.offers.filter(x => x !== o); p.mor = clamp(p.mor + 6, 5, 100); return `${p.n} loves it here and turned the move down.`; }
  learn(id); p.c = o.c; p.pd = 0; p.sn = 0; p.no = 0; p.want = 0; p.wg = 0; p.ce = G.season + signFor(p); G.talks = G.talks.filter(t => t.id !== id); number(o.c); me().money += o.fee; club(o.c).fund -= o.fee; G.offers = G.offers.filter(x => x !== o); G.listed = G.listed.filter(x => x !== id);
  const s = squad(o.c); if (s.length > 32) { const w = s.filter(q => q.pos === p.pos && q !== p && !loan(q.id)).sort((a, b) => ovr(a) - ovr(b))[0]; if (w) delete G.P[w.id]; }
  syncOrder(); news(`${p.n} joins ${club(o.c).name} for ${cash(o.fee)}.`); return 'ok';
}
const cash = n => (n < 0 ? '-' : '') + '£' + (Math.abs(n) >= 1e6 ? (Math.abs(n) / 1e6).toFixed(Math.abs(n) >= 1e7 ? 1 : 2).replace(/\.?0+$/, '') + 'm' : Math.abs(n) >= 1000 ? Math.round(Math.abs(n) / 1000) + 'k' : Math.abs(n));
const upCost = (k, c = me()) => ({ stad: 700000, tg: 450000, ya: 350000 })[k] * 1.8 ** (c[k] - 1) * (c.div ? 1 : 2) * (G.lg ? Math.max(1, c.cap / 20000) : 1);
function upgrade(k) {
  const c = me(), n = upCost(k); if (c[k] >= 6 || c.money < n) return false; c.money -= n; c[k]++;
  if (k === 'stad') c.cap = Math.round(c.cap * 1.18 / 500) * 500; news({ stad: `${c.ground} now holds ${c.cap.toLocaleString('en-GB')}.`, tg: 'The new training ground is open.', ya: 'The academy has been expanded.' }[k], 'good'); return true;
}

/* ---------- seasons ---------- */
const goingUp = T => T.filter(t => !RESERVES.includes(club(t.id).name)).slice(0, movers()).map(t => t.id);
function endSeason() {
  const T = [table(0), table(1)], d = me().div, pos = place(G.me), exp = G.exp, sum = { cn: me().name, dn: divs()[me().div], season: G.season, div: d, pos, club: G.me, champs: [T[0][0].id, T[1][0].id], up: goingUp(T[1]), down: T[0].slice(-movers()).map(t => t.id) }, r10 = rank10(G.me);
  const next = cupPlaces(T[0].map(t => t.id)); sum.cups = G.cups.filter(c => c.w !== undefined).map(c => [cupName(c), club(c.w).name, c.w === G.me ? 1 : 0]); sum.eu = next && (next.cl.includes(G.me) ? WORLD.euro.cl[0] : next.el.includes(G.me) ? WORLD.euro.el[0] : '');
  sum.prize = Math.round((d ? 900000 : 6e6) * (11 - r10) / 10 / 50000) * 50000 + (sum.up.includes(G.me) ? 2500000 : 0); me().money += sum.prize;
  const sc = Object.values(G.P).filter(p => p.c >= 0 && club(p.c).div === d).sort((a, b) => b.g - a.g)[0]; sum.top = [sc.n, sc.g, sc.c];
  G.board = clamp(G.board + (exp - pos) * 45 / (size(d) - 1) + (pos === 1 ? 20 : 0) + (sum.up.includes(G.me) ? 15 : 0) - (sum.down.includes(G.me) ? 25 : 0), 0, 100);
  sum.obj = G.obj.map(o => [o.t, objDone(o) ? 1 : 0, o.rw]); for (const o of G.obj) { if (objDone(o)) { me().money += o.rw; G.board = clamp(G.board + 6, 0, 100); } else G.board = clamp(G.board - 5 * chairT().lose, 0, 100); }
  G.rep = clamp(G.rep + (exp - pos) * 12 / size(d) + (pos === 1 ? (d ? 5 : 9) : 0) + (sum.up.includes(G.me) ? 5 : 0) - (sum.down.includes(G.me) ? 6 : 0), 1, 99);
  G.met = [...metNow()]; loansEnd(sum); G.hist.unshift(sum); sum.out = []; sum.youth = [];
  for (const i of sum.up) { club(i).div = 0; club(i).base += 4; } for (const i of sum.down) { club(i).div = 1; club(i).base -= 3; }
  for (const p of Object.values(G.P)) {
    p.age++; if (p.age > 34 && Math.random() < (p.age - 33) * .28) { if (p.c === G.me) sum.out.push(p.n); delete G.P[p.id]; continue; }
    Object.assign(p, { g: 0, a: 0, ap: 0, rs: 0, yc: 0, susp: 0, inj: 0, fit: 100, up: 0, mor: Math.round(p.mor * .5 + 30) });
  }
  contractsEnd(sum);
  const c = me(), n = squad(G.me).length > 26 ? 1 : ri(2, 3);
  for (let i = 0; i < n; i++) { const y = mkPlayer(pick(['GK', 'DF', 'DF', 'MF', 'MF', 'FW', 'FW']), Math.round((c.div ? 47 : 53) + c.ya * 2 + rnd(-3, 5)), ri(16, 18), G.me); y.pot = clamp(y.pot + ri(4, 8) + c.ya * 2, 0, 94); sum.youth.push(y.id); }
  for (const k of G.clubs) { fill(k.id, k.base - 3); if (k.id !== G.me) { k.form = Math.random() < .3 ? pick(Object.keys(FORMS)) : k.form; setWay(k.id, Math.random() < .65); } }
  G.season++; G.round = 0; G.offers = []; G.listed = []; G.fin = []; G.news = []; G.cs = {}; G.lr = null; schedule(); startCups(0, next); for (const c of G.clubs) c.fund = clamp(c.fund, fundFor(c), fundFor(c) * 2); for (let i = 0; i < 24; i++) clubDeal(); refreshMarket(); syncOrder(); G.talks = []; G.jobs = []; for (const p of squad(G.me)) { p.bn = 0; p.pm = 0; p.wg = p.wg || wage(p); }
  for (const c of G.clubs.filter(c => c.id !== G.me).sort(() => Math.random() - .5).slice(0, 5)) addJob(c.id); G.abroad = abroadOffers(); setObjectives(); news(`Season ${G.season} begins. The chairman wants a finish of ${ord(G.exp)} or better.`); cupNews(); endingNews();
  if (G.board <= 0) G.over = 'sacked'; else G.board = Math.max(G.board, 25); return sum; // survivors get a little breathing space
}
const ord = n => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');
function takeJob(i) {
  G.sj = []; G.nr = 0; G.ind = {}; if (G.me >= 0 && G.me !== i) { setWay(G.me); for (const p of squad(G.me)) p.wg = 0; } G.me = i; for (const p of squad(i)) p.wg = wage(p); G.over = null; G.board = 60; G.offers = []; G.listed = []; G.fin = []; G.news = []; Object.assign(me(), { tac: fullTac(), roles: {}, sets: {}, mark: 0 });
  G.round = Math.min(...G.fix.filter(f => f.d === me().div && f.hs === undefined).map(f => f.r), rounds()); G.abroad = []; G.talks = []; G.jobs = (G.jobs || []).filter(j => j.c !== i); if (G.rep === undefined) G.rep = repNeed(strength(i)); autoOrder(); setObjectives(); G.market = G.market.filter(m => m.c !== i); refreshMarket(); G.cs = {}; G.lr = null; cups(); news(`Welcome to ${me().name}. Chairman ${chair().n} wants a finish of ${ord(G.exp)} or better.`); cupNews(); endingNews();
}

/* ---------- compact saves: players and fixtures as rows ---------- */
const PK = ['id', 'n', 'pos', 'age', 'c', 'fit', 'mor', 'inj', 'susp', 'yc', 'g', 'a', 'ap', 'rs', 'no', 'sk', 'hr', 'pl', 'up', 'pot', ...KEYS, 'st', 'pe', 'tk', 'bn', 'pm', 'want', 'rl', 'pd', 'sn', 'ce', 'wg']; // only ever add to the end
const pack = g => JSON.stringify({ ...g, P: Object.values(g.P).map(p => PK.map(k => k === 'rs' ? Math.round(p.rs * 10) / 10 : p[k] ?? 0)), fix: g.fix.map(f => f.hs === undefined ? [f.r, f.d, f.h, f.a] : [f.r, f.d, f.h, f.a, f.hs, f.as]) });
function unpack(s) {
  const g = JSON.parse(s); if (!g) return null;
  if (Array.isArray(g.P)) g.P = Object.fromEntries(g.P.map(r => [r[0], Object.fromEntries(PK.map((k, i) => [k, r[i]]))]));
  if (Array.isArray(g.fix[0])) g.fix = g.fix.map(([r, d, h, a, hs, as]) => hs === undefined ? { r, d, h, a } : { r, d, h, a, hs, as });
  return migrate(g);
}
