/* Match engine: a real 2D simulation. Every match in the league runs through this,
   whether it is drawn on screen or played out headless. No DOM in this file.
   World is metres, 68 wide by 105 long. Side 0 attacks towards y = 0. */
const PW = 68, PH = 105, MIN_PER_SEC = 0.42;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const logi = x => 1 / (1 + Math.exp(-x));
const hyp = (a, b, c, d) => Math.sqrt((a - c) * (a - c) + (b - d) * (b - d));

/* role, x (0 left .. 1 right), depth (0 own goal .. 1 their goal). Always ordered back to front. */
const row = (role, d, xs) => xs.map(x => [role, x, d]);
const GKS = ['GK', .5, .03];
const FORMS = {
  '4-4-2': [GKS, ...row('DF', .24, [.14, .37, .63, .86]), ...row('MF', .5, [.13, .38, .62, .87]), ...row('FW', .77, [.37, .63])],
  '4-3-3': [GKS, ...row('DF', .24, [.14, .37, .63, .86]), ...row('MF', .5, [.26, .5, .74]), ...row('FW', .77, [.17, .5, .83])],
  '4-2-3-1': [GKS, ...row('DF', .23, [.14, .37, .63, .86]), ...row('MF', .42, [.36, .64]), ...row('MF', .62, [.17, .5, .83]), ['FW', .5, .8]],
  '3-5-2': [GKS, ...row('DF', .23, [.25, .5, .75]), ...row('MF', .49, [.09, .3, .5, .7, .91]), ...row('FW', .77, [.37, .63])],
  '5-3-2': [GKS, ...row('DF', .23, [.1, .3, .5, .7, .9]), ...row('MF', .49, [.26, .5, .74]), ...row('FW', .75, [.37, .63])],
  '3-4-3': [GKS, ...row('DF', .24, [.25, .5, .75]), ...row('MF', .5, [.12, .38, .62, .88]), ...row('FW', .78, [.2, .5, .8])]
};

const WEIGHTS = {
  GK: { ref: 1 },
  DF: { def: .55, phy: .2, pac: .15, pas: .1 },
  MF: { pas: .4, dri: .25, def: .15, phy: .1, sho: .1 },
  FW: { sho: .45, pac: .25, dri: .2, phy: .1 }
};

/* ---- tactics: every setting runs from -1 to 1 and is paid for somewhere else ---- */
const TAC = { ment: 0, press: 0, pass: 0, line: 0, wide: 0, tempo: 0, tackle: 0, brk: 0, focus: 0 }; // focus: -1 left, 1 right, 2 middle
const fullTac = t => { const { width = 0, role, ...o } = t || {}; return { ...TAC, wide: width, ...o }; }; // an earlier version said width, and kept hold and forward in role
const oldRoles = t => Object.fromEntries(Object.entries((t && t.role) || {}).filter(([, v]) => v).map(([id, v]) => [id, v > 0 ? 'fwd' : 'hold']));
const BREAK = 2.6; // match minutes after winning the ball that count as a break
/* roles: where on the pitch they suit, small changes to a player's attributes (k), and how tiring they are (en).
   up and down are the two halves of the one-line explanation shown to the manager */
const JOBS = {
  sweep: { n: 'Sweeper keeper', at: 'GK', k: { ref: .96, pas: 1.05 }, up: 'Clears balls played behind your defence', down: 'saves a few less shots' },
  ball: { n: 'Ball-playing defender', at: 'CB', k: { pas: 1.14, dri: 1.1, def: .95 }, up: 'Starts attacks with better passes', down: 'weaker in the tackle' },
  stop: { n: 'Stopper', at: 'CB', k: { def: 1.09, pas: .92 }, up: 'Steps out to win more tackles', down: 'leaves space behind for fast strikers' },
  afb: { n: 'Attacking full-back', at: 'FB', k: { dri: 1.05, def: .96 }, en: 1.15, up: 'Joins every attack out wide', down: 'leaves their side open and tires' },
  sfb: { n: 'Defensive full-back', at: 'FB', k: { def: 1.09, dri: .92, pas: .96 }, en: .95, up: 'Stays back and defends better', down: 'adds little going forward' },
  pm: { n: 'Playmaker', at: 'MF', k: { pas: 1.12, dri: 1.04, def: .84 }, up: 'Sees more of the ball and passes better', down: 'wins it back less' },
  bw: { n: 'Ball winner', at: 'MF', k: { def: 1.2, phy: 1.05, pas: .92, sho: .9 }, foul: 1.5, up: 'Wins more tackles in midfield', down: 'fouls more and passes worse' },
  run: { n: 'Box-to-box', at: 'MF', k: { sho: 1.06, def: .92 }, en: 1.25, up: 'Arrives late in the box to shoot', down: 'tires fast and leaves gaps in midfield' },
  wing: { n: 'Winger', at: 'W', k: { dri: 1.1, pac: 1.02, def: .84, sho: .95 }, up: 'Beats defenders and crosses from the line', down: 'helps less in defence' },
  tm: { n: 'Target man', at: 'FW', k: { phy: 1.14, pac: .9, dri: .92 }, up: 'Wins headers and holds up long balls', down: 'rarely gets behind a defence' },
  po: { n: 'Poacher', at: 'FW', k: { sho: 1.09, pas: .84, def: .7 }, up: 'Finishes better and runs in behind', down: 'does little else for the team' },
  ff: { n: 'Deep forward', at: 'FW', k: { pas: 1.16, dri: 1.08, sho: .95 }, up: 'Drops off to link midfield and attack', down: 'is in the box less often' },
  pf: { n: 'Pressing forward', at: 'FW', k: { def: 1.4, phy: 1.04, sho: .94 }, en: 1.25, up: 'Hurries defenders into mistakes', down: 'tires fast and finishes worse' },
  fwd: { n: 'Push forward', at: 'OUT', k: {}, en: 1.18, up: 'Joins the attack whenever you have the ball', down: 'gets back late and tires faster' },
  hold: { n: 'Hold back', at: 'OUT', k: {}, en: .94, up: 'Keeps their place and guards against breaks', down: 'gives you one less player in attack' }
};
const spots = (role, x) => [...areas(role, x), ...(role === 'GK' ? [] : ['OUT'])];
const areas = (role, x) => role === 'DF' ? [x < .2 || x > .8 ? 'FB' : 'CB'] : role === 'MF' ? ['MF', ...(x < .25 || x > .75 ? ['W'] : [])] : role === 'FW' ? ['FW', ...(x < .25 || x > .75 ? ['W'] : [])] : ['GK'];
const jobsFor = (role, x) => Object.keys(JOBS).filter(k => spots(role, x).includes(JOBS[k].at));
/* what computer managers ask of a player, from their strengths */
function autoJob(p, role, x, tac) {
  if (p.pos !== role) return '';
  const at = spots(role, x);
  if (at.includes('GK')) return tac.line > 0 ? 'sweep' : '';
  if (at.includes('CB')) return p.pas > p.def - 12 ? 'ball' : p.def > p.pas + 30 && tac.line < 1 ? 'stop' : '';
  if (at.includes('FB')) return tac.ment > 0 || (p.pac > p.def + 4 && tac.ment >= 0) ? 'afb' : p.def > p.pac + 6 || tac.ment < 0 ? 'sfb' : '';
  if (at.includes('W') && p.dri > p.pas + 2) return 'wing';
  if (role === 'MF') return p.def > p.pas + 4 ? 'bw' : p.pas > p.sho + 14 ? 'pm' : p.phy > 74 && p.sho > p.def ? 'run' : '';
  return p.phy > p.pac + 6 ? 'tm' : p.pac > p.phy + 10 ? 'po' : p.pas > p.sho - 6 ? 'ff' : tac.press > 0 ? 'pf' : '';
}
/* set pieces: who is best at each, unless the manager has chosen */
/* the same for formations, so each is worth picking for its shape */
const SHAPE = { '4-4-2': [.96, 1.1], '4-3-3': [1.18, .89], '3-5-2': [.98, 1.06], '5-3-2': [1.03, .93] };
const NOJOB = { k: {} }, JOBD = { afb: .1, sfb: -.07, ball: .02, run: .05, ff: -.13, pm: -.02, fwd: .07, hold: -.07 }; // JOBD: how much further forward they go with the ball
/* match-ups: long balls beat a high press, width beats a narrow side, speed beats a high line (and patience a deep one) */
const CLASH = { long: .08, wide: .08, fast: .2 };
const BEHIND = { p: .03, hi: .9, lo: .6 };
const KICK = { cor: p => p.pas, fk: p => (p.sho + p.pas) / 2, pen: p => p.sho };
/* the price list, tuned over many thousands of simulated matches: [our chances, their chances] for the low and the high end */
const COST = {
  ment: [[1.16, .8], [.98, 1.24]], press: [[.96, .97], [.98, 1.08]], pass: [[1.1, .98], [.99, 1.04]],
  line: [[.92, .92], [1, 1.02]], wide: [[.9, .95], [1.15, 1.04]], tempo: [[.87, .95], [1.08, 1.08]], brk: [[1.07, .92], [1, 1.02]]
};
/* the exact position of a place in the formation: DF, MF and FW are the lines, these are the jobs people know */
const spotOf = (role, x, d) => role === 'GK' ? 'GK' : role === 'DF' ? (x < .2 ? 'LB' : x > .8 ? 'RB' : 'CB') : role === 'MF' ? (x < .25 ? 'LM' : x > .75 ? 'RM' : d < .45 ? 'DM' : d > .57 ? 'AM' : 'CM') : x < .25 ? 'LW' : x > .75 ? 'RW' : 'ST';
/* how well someone does away from their own position. In the same line .95 unless it is here, in another line .85 */
const NEAR = { 'CM DM': .985, 'AM CM': .985, 'LM RM': .98, 'LW RW': .98, 'LB RB': .96, 'CB LB': .94, 'CB RB': .94, 'LW ST': .965, 'RW ST': .965, 'AM LM': .97, 'AM RM': .97, 'CM LM': .96, 'CM RM': .96, 'DM LM': .93, 'DM RM': .93, 'LM LW': .98, 'RM RW': .98, 'LM RW': .96, 'LW RM': .96, 'LB LM': .96, 'RB RM': .96, 'CB DM': .94, 'AM LW': .96, 'AM RW': .96, 'AM ST': .95 };
const fitAt = (p, role, spot) => p.pos !== role && (role === 'GK' || p.pos === 'GK') ? .55 : !p.st || !spot || p.st === spot ? (p.pos === role ? 1 : .9) : NEAR[p.st < spot ? p.st + ' ' + spot : spot + ' ' + p.st] || (p.pos === role ? .95 : .85);
function rate(p, role, spot) {
  let t = 0;
  for (const k in WEIGHTS[role]) t += p[k] * WEIGHTS[role][k];
  return t * fitAt(p, role, spot);
}
const ovr = p => Math.round(rate(p, p.pos));

/* what beats an opponent. u is their settings, A our eleven and B theirs, as {p, role, x}. Each answer is [setting, value, why, what doing the opposite costs].
   The assistant's tips are this list, and both sides are judged by it, so good advice always counts in the match */
function answers(u, A, B) {
  const L = [], add = (...a) => L.push(a), mean = (l, f) => l.length ? l.reduce((n, a) => n + f(a), 0) / l.length : 60, of = (l, r) => l.filter(a => a.role === r), top = l => of(l, 'FW').reduce((m, a) => !m || a.p.pac > m.p.pac ? a : m, null);
  const quick = top(B), ours = top(A), back = mean(of(A, 'DF'), a => a.p.pac), D = of(B, 'DF'), gap = mean(B, a => ovr(a.p)) - mean(A, a => ovr(a.p)), run = quick && quick.p.pac > back + 8;
  if (u.press > 0) add('pass', 1, 'Long passing goes over their high press.', 'Short passing plays into their high press.');
  if (u.line > 0) add('tempo', 1, ours && ours.p.pac > mean(D, a => a.p.pac) + 4 ? `Their line is high. A fast tempo lets ${ours.p.n} run in behind.` : 'Their line is high, so a fast tempo hurts them.', 'Their line is high, and a slow tempo gives them time to get back.');
  if (run) add('line', -1, `${quick.p.n} is quicker than your defence. A deep line takes the space away.`, `${quick.p.n} can run in behind your high line.`);
  if (u.line < 0) add('tempo', -1, 'They sit deep. A slow tempo works better than rushing.', 'They sit deep, so a fast tempo only rushes your attacks.');
  if (D.length) { const r = a => Math.round(rate(a.p, 'DF')), w = D.reduce((m, a) => r(a) < r(m) ? a : m); // their left is our right
    if (r(w) < mean(D, r) - 2) add('focus', w.x < .34 ? 1 : w.x > .66 ? -1 : 2, `${w.p.n} is their weakest defender, rated ${r(w)}. Attack ${w.x < .34 ? 'down your right' : w.x > .66 ? 'down your left' : 'through the middle'}.`, ''); }
  if (u.pass < 0 && !run) add('press', 1, 'They build with short passes. A high press forces mistakes.', 'They build with short passes, and standing off lets them.');
  if (u.wide < 0 && gap <= 4) add('wide', 1, 'They play narrow. Your width gets around them.', 'They play narrow, and so do you. There is no way through.');
  if (gap > 4 && !run) add('ment', -1, 'They are stronger than you. Defend keeps the score down.', 'They are stronger than you, and attacking leaves you open.');
  if (gap < -4) add('ment', 1, 'You are the stronger side. Attack makes more chances, and that suits you.', 'You are the stronger side. Defending wastes that.');
  return L;
}
const DEEP = 2.5, READ = .08; // how much each answer is worth in chances, for and against
function planFit(t, L) { // how many answers a plan uses, less the ones it gets backwards
  const use = L.filter(a => t[a[0]] === a[1]), wrong = L.filter(a => a[3] && t[a[0]] === -a[1]); const cap = v => Math.max(-3, Math.min(3, v));
  return { n: cap(use.length - wrong.length), v: cap(use.reduce((n, a) => n + (a[0] === 'line' ? DEEP : 1), 0) - wrong.length), use, wrong }; // v is what it is worth: dropping deep gives up most, so it earns most
}

class Match {
  /* team: {club, xi:[11 players by slot], bench:[players], form, tac:{ment,press,pass}, ai:bool} */
  constructor(home, away) {
    this.teams = [home, away];
    this.clock = 0; this.half = 1; this.score = [0, 0];
    this.over = false; this.waiting = false; this.hold = 0; this.after = null; this.mode = 'play';
    this.events = []; this.stats = [0, 1].map(() => ({ shots: 0, on: 0, xg: 0, corners: 0, fouls: 0, pass: 0, passOk: 0, poss: 0 }));
    this.subs = [5, 5]; this.boost = [1, 1]; this.used = [new Set(), new Set()];
    this.ag = []; this.gone = []; this.mkr = [null, null]; this.mkt = [null, null]; this.ln = [.7, .7];
    for (const t of this.teams) { t.tac = fullTac(t.tac); t.base = { ...t.tac }; t.roles = t.roles || {}; t.sets = t.sets || {}; }
    this.level = [home, away].map(t => t.xi.reduce((n, p) => n + rate(p, p.pos), 0) / t.xi.length);
    this.b = { x: PW / 2, y: PH / 2, own: null, fl: null };
    this.last = 0; this.aiT = 60; this.added = [1 + Math.floor(rnd(3)), 2 + Math.floor(rnd(4))];
    this.start = 0;
    [home, away].forEach((t, s) => t.xi.forEach((p, i) => {
      this.used[s].add(p.id);
      const a = this.mk(p, s, i), [x, y] = this.world(s, a.fx, a.d * .52);
      a.x = x; a.y = y; this.ag.push(a);
    }));
    for (const s of [0, 1]) if (this.teams[s].mark) this.setMark(s, this.teams[s].mark);
    this.had = 0; this.wonAt = this.cutT = -9; this.cutK = 0; // who has the ball, since when, and the last time a winger beat their man
    this.lead = [false, false]; this.start = Math.random() < .5 ? 0 : 1;
    this.kick(this.start, 1.2);
  }
  mk(p, s, i) {
    const f = FORMS[this.teams[s].form][i];
    return { p, s, i, role: f[0], fx: f[1], d: f[2], at: fitAt(p, f[0], spotOf(...f)), job: this.jobOf(p, s, f[0], f[1]), lift: this.lift(p, s), x: 0, y: 0, vx: 0, vy: 0, en: p.fit ?? 95, cd: 0, think: .4, yel: 0, rt: 6.2, g: 0, as: 0, ph: rnd(6), dir: s ? Math.PI / 2 : -Math.PI / 2, mins: this.clock, run: 0, stun: 0, hot: 0, sp: 0, mt: 0, mk: null, red: 0, inj: 0, leftAt: 0 };
  }
  jobOf(p, s, role, x) { const t = this.teams[s], j = t.roles && t.roles[p.id]; return t.ai && !j ? autoJob(p, role, x, t.tac) : j && jobsFor(role, x).includes(j) ? j : ''; }
  setTac(s, tac) { Object.assign(this.teams[s].tac, tac); if (this.teams[s].ai) for (const a of this.side(s)) a.job = this.jobOf(a.p, s, a.role, a.fx); }
  setRole(s, id, job) { const a = this.on(s, id); this.teams[s].roles[id] = job; if (a) a.job = this.jobOf(a.p, s, a.role, a.fx); }
  kicker(s, kind) { const L = this.side(s).filter(q => q.role !== 'GK'), id = (this.teams[s].sets || {})[kind]; return L.find(q => q.p.id === id) || L.sort((p, q) => KICK[kind](q.p) - KICK[kind](p.p))[0]; }
  setMark(s, id) { // one of ours follows one of theirs: whoever suits it best and plays nearest
    const t = this.ag.find(a => a.s !== s && a.p.id === id && a.role !== 'GK'); this.teams[s].mark = t ? id : 0; this.mkt[s] = t || null; if (!t) { this.mkr[s] = null; return; }
    this.mkr[s] = this.side(s).filter(a => a.role === 'DF' || a.role === 'MF').sort((a, b) => fit(b) - fit(a))[0] || null;
    function fit(a) { return rate(a.p, 'DF') * .6 + a.p.pac * .25 + (a.role === 'DF' && t.role === 'FW' || a.role === 'MF' && t.role === 'MF' ? 14 : 0) - Math.abs(a.fx - (1 - t.fx)) * 22; }
  }
  lift(p, s) { // small personality effects
    const big = p.pe === 'bigm' && this.level && this.level[1 - s] > this.level[s] + 1; return big ? 1.04 : 1;
  }
  world(s, fx, d) { return s ? [PW - fx * PW, d * PH] : [fx * PW, PH - d * PH]; }
  prog(s, y) { return s ? y / PH : 1 - y / PH; }
  goalY(s) { return s ? PH : 0; }           // y of the goal that side s attacks
  side(s) { return this.ag.filter(a => a.s === s); }
  gk(s) { return this.ag.find(a => a.s === s && a.role === 'GK') || this.side(s)[0]; }
  eff(a, k) {
    const p = a.p, fitRole = a.at || (a.at = fitAt(p, a.role, spotOf(a.role, a.fx, a.d)));
    return p[k] * fitRole * (.78 + .22 * a.en / 100) * (.96 + (p.mor ?? 60) / 1250) * this.boost[a.s] * (this.edge ? this.edge[a.s] : 1) * a.lift * ((JOBS[a.job] || NOJOB).k[k] || 1) * (this.mkt && this.mkt[1 - a.s] === a && this.held(1 - a.s) ? .9 : 1) * (k === 'def' && p.pe === 'fiery' ? 1.04 : 1) * (this.lead[a.s] ? 1.012 : 1) * (a.s || this.nt ? 1 : 1.025); // nt: a neutral ground
  }
  held(s) { const m = this.mkr[s], t = this.mkt[s]; return !!m && hyp(m.x, m.y, t.x, t.y) < 6; }
  log(type, s, a, extra) {
    this.events.push({ min: this.minute(), type, s, p: a && a.p, ...extra });
  }
  minute() { return this.half === 1 && this.clock > 45 ? '45+' + Math.ceil(this.clock - 45) : this.half === 2 && this.clock > 90 ? '90+' + Math.ceil(this.clock - 90) : String(clamp(Math.ceil(this.clock), 1, 120)); }
  // what follows a stoppage is kept as data, [THEN name, ...values], so a match can be saved at any moment
  pause(t, mode, ...next) { this.hold = t; this.mode = mode; this.after = next; }
  give(a, think) { this.b.own = a; this.b.fl = null; this.b.x = a.x; this.b.y = a.y; this.last = a.s; a.think = think ?? rnd(.25, .75) * (1 - (this.teams[a.s].tac.tempo || 0) * .3); a.cd = 0; if (this.had !== a.s) { this.had = a.s; this.wonAt = this.clock; } }
  breaking(s) { return this.had === s && this.clock - this.wonAt < BREAK; }
  lane(a) { const x = a.s ? 1 - a.x / PW : a.x / PW; return x < .34 ? -1 : x > .66 ? 1 : 2; }

  kick(s, t) {
    this.b.own = null; this.b.fl = null; this.b.x = PW / 2; this.b.y = PH / 2; this.passer = null; this.kickS = s;
    this.pause(t, 'kick', 'kicked', s);
  }
  near(x, y, f) {
    let best = null, bd = 1e9;
    for (const a of this.ag) if (f(a)) { const d = hyp(a.x, a.y, x, y); if (d < bd) { bd = d; best = a; } }
    return best;
  }
  ahead(s) { const g = (this.ko && this.ko.agg) || [0, 0]; return this.score[s] + g[s] - this.score[1 - s] - g[1 - s]; } // over both legs when there are two
  won() { return Math.sign(this.ahead(0) || (this.pens ? this.pens[0] - this.pens[1] : 0)); } // 1 home, -1 away
  shootout() { // the chosen taker goes first, then the best strikers of a ball
    const L = [0, 1].map(s => { const k = this.kicker(s, 'pen'); return this.side(s).sort((a, b) => (b === k) - (a === k) || (a.role === 'GK') - (b.role === 'GK') || KICK.pen(b.p) - KICK.pen(a.p)); }), n = [0, 0], P = [0, 0]; this.kicks = [];
    for (let i = 0; i < 60; i++) {
      const s = i % 2, a = L[s][n[s] % L[s].length], ok = Math.random() < clamp(.75 + (this.eff(a, 'sho') - this.eff(this.gk(1 - s), 'ref')) * .004, .5, .92);
      n[s]++; P[s] += ok; this.kicks.push([s, a.p.id, ok ? 1 : 0]);
      if (n[0] <= 5 && n[1] <= 5 ? P[0] > P[1] + 5 - n[1] || P[1] > P[0] + 5 - n[0] || (n[0] === 5 && n[1] === 5 && P[0] !== P[1]) : n[0] === n[1] && P[0] !== P[1]) break;
    }
    this.pens = P[0] === P[1] ? [P[0] + 1, P[1]] : P;
  }
  resume(talk) { // after half-time
    if (!this.waiting) return;
    this.waiting = false; this.half = 2; this.clock = 45;
    for (const a of this.ag) a.en = Math.min(100, a.en + 6);
    this.kick(1 - this.start, 1.2);
  }

  step(dt) {
    if (this.over || this.waiting) return;
    this.clock += dt * MIN_PER_SEC;
    const lim = this.half < 3 ? (this.half === 1 ? 45 : 90) + this.added[this.half - 1] : this.half === 3 ? 105 : 120;
    if (this.clock >= lim && this.mode === 'play' && !(this.b.fl && this.b.fl.shot)) {
      if (this.half === 1) { this.waiting = true; this.log('ht'); }
      else if (this.half === 2 && this.ko && !this.ahead(0)) { // a cup tie that needs a winner goes to extra time, with one more change each
        this.log('et'); this.half = 3; this.clock = 90; this.aiT = 95; this.subs = this.subs.map(n => n + 1); for (const a of this.ag) a.en = Math.min(100, a.en + 4); this.kick(this.start, 1.2);
      } else if (this.half === 3) { this.half = 4; this.clock = 105; this.kick(1 - this.start, 1.2); }
      else { if (this.half === 4 && !this.ahead(0)) this.shootout(); this.over = true; this.log('ft'); for (const a of this.ag) a.mins = Math.min(this.half > 2 ? 120 : 90, this.clock) - a.mins; }
      return;
    }
    if (this.clock > this.aiT) { this.aiT += 5; this.teams.forEach((t, s) => t.ai && this.manage(s)); }
    this.move(dt);
    if (this.hold > 0) { this.hold -= dt; if (this.hold <= 0) { const f = this.after; this.after = null; this.mode = 'play'; if (f) THEN[f[0]].call(this, ...f.slice(1)); } return; }
    const b = this.b;
    this.stats[this.last].poss += dt;
    if (b.fl) this.fly(dt);
    else if (b.own) this.carry(dt);
    else this.give(this.near(b.x, b.y, () => true));
  }

  move(dt) {
    this.lead = [0, 1].map(s => this.ag.some(a => a.s === s && a.p.pe === 'leader'));
    const b = this.b, ps = b.fl ? b.fl.s : b.own ? b.own.s : this.last, bx = b.x / PW;
    // offside line for each side: depth of deepest outfield defender
    const line = [0, 1].map(s => { let m = .5; for (const a of this.ag) if (a.s !== s && a.role !== 'GK') m = Math.max(m, this.prog(s, a.y)); return m; });
    this.ln = line; let press = []; const quick = this.breaking(ps);
    if (this.mode === 'play') {
      const ds = 1 - ps, t = this.teams[ds].tac, deep = this.prog(ds, b.y);
      const lim = [.6, .78, .95][t.press + 1];
      if (deep < lim && !(b.own && b.own.role === 'GK'))
        press = this.side(ds).filter(a => a.role !== 'GK').sort((p, q) => hyp(p.x, p.y, b.x, b.y) - hyp(q.x, q.y, b.x, b.y)).slice(0, t.press === 1 ? 2 : 1);
      if (this.mode === 'play' && deep < .97) for (const a of this.ag) if (a.s === ds && a.job === 'pf' && !press.includes(a) && b.own && b.own.role !== 'GK' && hyp(a.x, a.y, b.x, b.y) < 24) press.push(a);
    }
    for (const a of this.ag) {
      const s = a.s, tac = this.teams[s].tac, bd = this.prog(s, b.y), has = s === ps;
      let tx, ty, urgent = false, sp = 1;
      if (this.mode === 'kick') [tx, ty] = this.world(s, a.fx, a.role === 'GK' ? .03 : Math.min(a.d * .58, .47));
      else if (this.mode === 'goal' && s === this.scorer.s && a.role !== 'GK') { tx = this.scorer.x < PW / 2 ? 5 : PW - 5; ty = this.goalY(s) + (s ? -8 : 8); if (a !== this.scorer) { tx += (a.i % 4 - 1.5) * 2.4; ty += (a.i % 3) * 2.4 * (s ? -1 : 1); } urgent = true; }
      else if (this.mode === 'corner' && a.role !== 'GK') {
        const att = s === this.cs, gy = this.goalY(this.cs), sg = this.cs ? -1 : 1; urgent = true; sp = 1.5;
        if (a === this.taker) { tx = this.b.x; ty = this.b.y; sp = 3; }
        else if (att) { if (a.role === 'DF' && a.i % 2) [tx, ty] = this.world(s, a.fx, .55); else { tx = PW / 2 + ((a.i * 37 % 11) - 5) * 2; ty = gy + sg * (6 + (a.i * 13 % 9)); } }
        else { tx = PW / 2 + ((a.i * 29 % 11) - 5) * 1.9; ty = gy + sg * (4 + (a.i * 17 % 9)); }
      }
      else if (this.mode === 'pen' && a.role !== 'GK') { if (a === this.taker) { tx = this.b.x; ty = this.b.y + (this.cs ? -1 : 1); sp = 2.5; urgent = true; } else { tx = 8 + a.i * 5; ty = this.goalY(this.cs) + (this.cs ? -1 : 1) * (19 + a.s * 2 + a.i % 3); sp = 1.4; urgent = true; } }
      else if (a.role === 'GK') { const d = this.mode === 'pen' ? .005 : has ? .035 + bd * .1 : .012 + clamp(bd - .25, 0, .5) * .1; [tx, ty] = this.world(s, .5, d); tx = PW / 2 + (b.x - PW / 2) * .16; if (b.fl && b.fl.shot && b.fl.s !== s) { tx = clamp(b.fl.x1, PW / 2 - 3.6, PW / 2 + 3.6); if (b.fl.res === 'goal') tx = PW / 2 + (tx - PW / 2) * .4; urgent = true; } }
      else if (b.own === a) { // dribble at goal, drifting away from the nearest marker
        const gy = this.goalY(s), sg = s ? 1 : -1, o = this.near(a.x, a.y, q => q.s !== s && q.role !== 'GK');
        const pr = this.prog(s, a.y); tx = a.x + (PW / 2 - a.x) * (pr > .7 ? .3 : .06); ty = a.y + sg * 8;
        if (o) { const d = hyp(o.x, o.y, a.x, a.y); if (d < 7) tx += (a.x >= o.x ? 1 : -1) * (7 - d) * .9; }
        tx = clamp(tx, 2, PW - 2); ty = s ? Math.min(ty, gy - 3) : Math.max(ty, gy + 3); urgent = true; sp = .84;
      }
      else if (b.fl && b.fl.to === a) { tx = b.fl.x1; ty = b.fl.y1; urgent = true; sp = b.fl.thru ? 1.3 : 1.12; }
      else if (!has && this.mkr && this.mkr[s] === a) { const t = this.mkt[s]; tx = t.x + (b.x - t.x) * .08; ty = t.y + (s ? -1.4 : 1.4); urgent = true; }
      else if (press.includes(a)) { tx = b.x; ty = b.y + (s ? -.6 : .6); urgent = true; }
      else {
        let d, x;
        if (has) {
          d = a.d * .68 + (bd - .5) * .62 + .17 + tac.ment * .05 + (a.role === 'DF' ? tac.line * .03 : 0) + (JOBD[a.job] || 0) + (quick && a.role !== 'DF' ? tac.brk * .04 : 0);
          if (a.role === 'FW') d += .06; if (bd > .68 && ((a.role === 'FW' || (a.role === 'MF' && (a.d > .55 || a.i % 2 || a.job === 'run')) || a.job === 'afb' || a.job === 'fwd') && a.job !== 'ff' && a.job !== 'sfb' && a.job !== 'hold')) d = Math.max(d, .84 + (a.i % 3) * .025); d = Math.min(d, Math.max(line[s] + (a.run > 0 ? .14 : bd > .68 ? .07 : 0), bd));
          x = .5 + (a.fx - .5) * (1.06 + tac.wide * .16 + (a.job === 'wing' ? .1 : 0)) + (bx - .5) * .12 + Math.sin(this.clock * 1.7 + a.i * 2) * .03 + (tac.focus === 2 ? 0 : tac.focus * .03);
          if (bd > .7 && a.role !== 'DF' && (a.fx < .3 ? bx > .4 : a.fx > .7 && bx < .6) && a.job !== 'wing') x = .5 + (x - .5) * .5; // far-side winger arrives in the box
        } else {
          d = a.d * .5 + bd * .4 - .04 + tac.press * .03 + tac.ment * .02 + tac.line * (a.role === 'DF' ? .06 : a.role === 'MF' ? .045 : .015) + (a.job === 'po' ? .08 : a.job === 'stop' ? .025 : a.job === 'bw' ? .01 : a.job === 'fwd' ? .06 : a.job === 'hold' ? -.04 : 0) + (a.role === 'FW' ? tac.brk * .09 : 0);
          if (a.role === 'DF') d = Math.min(d, Math.max(.09, bd - .03));
          x = .5 + (a.fx - .5) * (.76 + tac.wide * .07) + (bx - .5) * .34;
          const f = this.teams[1 - s].tac.focus; if (f === 2) x = .5 + (x - .5) * .95; else if (f) x -= f * .045; // a side that always attacks one way is easier to read
        }
        [tx, ty] = this.world(s, clamp(x, .04, .96), clamp(d, .05, .96));
        if (!has && a.role !== 'FW') { // pick up the closest runner, goal side
          if ((a.mt -= dt) <= 0 || !a.mk || a.mk.leftAt) { a.mt = rnd(.2, .35); a.mk = this.near(tx, ty, q => q.s !== s && q.role !== 'GK'); }
          const o = a.mk;
          if (o && hyp(o.x, o.y, tx, ty) < 13) { const w = a.role === 'DF' ? .42 : .25; tx += (o.x - tx) * w; ty += (o.y + (s ? -1.6 : 1.6) - ty) * w; }
        }
      }
      a.run -= dt; a.hot *= 1 - dt * .022; if (a.run < -4 && a.role !== 'DF' && Math.random() < dt * .5) a.run = 2;
      if (!has && quick && a.job === 'fwd') sp *= .88;
      if (a.stun > 0) { a.stun -= dt; sp *= .25; }
      const dx = tx - a.x, dy = ty - a.y, dist = Math.sqrt(dx * dx + dy * dy) || 1e-6;
      const mx = (5 + clamp(a.p.pac / 100, .2, 1) * 3.6) * (.82 + .18 * a.en / 100) * sp;
      const v = Math.min(mx, dist * (urgent ? 6 : 1.6)), k = Math.min(1, dt * 7);
      a.vx += (dx / dist * v - a.vx) * k; a.vy += (dy / dist * v - a.vy) * k;
      a.x = clamp(a.x + a.vx * dt, -1, PW + 1); a.y = clamp(a.y + a.vy * dt, -1, PH + 1);
      const spd = Math.sqrt(a.vx * a.vx + a.vy * a.vy); a.ph += spd * dt * 1.7;
      a.sp = spd;
      const want = spd > 1.2 ? Math.atan2(a.vy, a.vx) : Math.atan2(b.y - a.y, b.x - a.x);
      a.dir += Math.atan2(Math.sin(want - a.dir), Math.cos(want - a.dir)) * Math.min(1, dt * 9);
      a.cd -= dt;
      a.en = Math.max(20, a.en - dt * MIN_PER_SEC * (a.role === 'GK' ? .08 : (.27 + (tac.press + 1) * .055 + (tac.tempo || 0) * .03) * ((JOBS[a.job] || NOJOB).en || 1) * (this.mkr && this.mkr[s] === a ? 1.12 : 1) * (1.45 - a.p.phy / 160)));
    }
    if (b.own) { b.x = b.own.x + Math.cos(b.own.dir) * .8; b.y = b.own.y + Math.sin(b.own.dir) * .8; }
  }
  thru(a) { // a ball in behind the defence: depends on the space there, the runner's legs and the pass
    const s = a.s, o = 1 - s, t = this.teams[s].tac, u = this.teams[o].tac, pr = this.prog(s, a.y);
    if (a.role === 'GK' || pr < .28 || pr > .7 || this.ln[s] > .86) return false;
    const D = this.side(o).filter(q => q.role === 'DF'), stop = D.some(q => q.job === 'stop');
    if (Math.random() > BEHIND.p * (1 + (u.line || 0) * (u.line > 0 ? BEHIND.hi : BEHIND.lo)) * (1 + t.pass * .3 + (t.tempo || 0) * .15) * (stop ? 1.3 : 1)) return false;
    const R = this.side(s).filter(q => q !== a && (q.role === 'FW' || q.job === 'run' || q.job === 'wing')); if (!R.length) return false;
    const go = q => this.eff(q, 'pac') + (q.job === 'po' ? 6 : q.job === 'tm' || q.job === 'ff' ? -8 : 0), r = R.reduce((m, q) => go(q) + rnd(12) > go(m) + rnd(12) ? q : m);
    const slow = D.length ? D.reduce((n, q) => n + this.eff(q, 'pac'), 0) / D.length : 40, st = this.stats[s]; st.pass++;
    if (Math.random() < .1 + (u.line > 0 ? .08 : 0)) { this.log('offside', s, r); this.passer = null; this.last = o; this.b.own = null; const n = this.near(r.x, r.y, q => q.s === o && q.role !== 'GK') || this.gk(o); return this.pause(.8, 'hold', 'free', n, r), true; }
    const gk = this.gk(o), ok = Math.random() < logi((go(r) - slow) / 9 + (this.eff(a, 'pas') - 62) / 28 - .5 - (gk.job === 'sweep' ? .7 : 0));
    const y = clamp(Math.max(this.ln[s] + .1, .78), .78, .87), tx = clamp(r.x + (PW / 2 - r.x) * .4, 8, PW - 8), ty = s ? y * PH : PH - y * PH, T = Math.max(hyp(a.x, a.y, tx, ty) / 24, hyp(r.x, r.y, tx, ty) / 11);
    this.b.own = null; a.cd = .5; if (ok) { st.passOk++; st.thru = (st.thru || 0) + 1; a.rt += .06; this.log('thru', s, r); for (const q of D) q.stun = Math.max(q.stun, .35); }
    this.b.fl = { s, x0: this.b.x, y0: this.b.y, x1: tx, y1: ty, t: 0, T, to: ok ? r : gk.job === 'sweep' || Math.random() < .5 ? gk : this.near(tx, ty, q => q.s === o && q.role !== 'GK') || gk, from: a, thru: 1, bad: !ok, out: false, high: .3 };
    return true;
  }
  p01(a, k) { return clamp(this.eff(a, k) / 100, .2, 1.05); }

  carry(dt) {
    const a = this.b.own, s = a.s;
    if (a.role !== 'GK') for (const o of this.ag) {
      if (o.s === s || o.cd > 0 || o.role === 'GK' || hyp(o.x, o.y, a.x, a.y) > 1.6) continue;
      o.cd = 1.1;
      const df = this.eff(o, 'def') * .75 + this.eff(o, 'phy') * .25, at = this.eff(a, 'dri') * .75 + this.eff(a, 'phy') * .25;
      const f = this.teams[s].tac.focus, duel = f && this.lane(a) === f ? 7 : 13; // the chosen side decides more duels on quality
      const boxed = this.prog(s, a.y) > .845 && Math.abs(a.x - PW / 2) < 20;
      if (Math.random() < (boxed ? .1 : .12) + (this.teams[o.s].tac.press + 1) * .012 + (((JOBS[o.job] || NOJOB).foul || 1) - 1) * .06 + this.teams[o.s].tac.tackle * (boxed ? .03 : .05)) return this.foul(o, a, boxed);
      if (Math.random() < logi((df - at) / duel - 1.05 + this.teams[o.s].tac.tackle * .22)) { o.rt += .07; a.rt -= .04; a.cd = 1.2; this.passer = null; return this.give(o); }
      o.stun = .6; o.cd = 1.7; a.rt += .03; if (duel < 13) { this.cutT = this.clock; this.cutK = clamp((at - df) / 45, -.15, .5); } // beating your man pulls the defence apart
    }
    a.think -= dt;
    if (a.think <= 0) this.decide(a);
  }

  decide(a) {
    const s = a.s, tac = this.teams[s].tac, gy = this.goalY(s), pr = this.prog(s, a.y);
    const dg = hyp(a.x, a.y, PW / 2, gy), o = this.near(a.x, a.y, q => q.s !== s && q.role !== 'GK'), nd = o ? hyp(o.x, o.y, a.x, a.y) : 20;
    const ang = Math.abs(a.x - PW / 2) / (Math.abs(a.y - gy) + 1);
    if (dg < 29 && a.role !== 'GK') {
      let q = dg < 11 ? 1 : dg < 17 ? .85 : dg < 23 ? .6 : a.role === 'MF' ? .45 : .2;
      if (ang > 1.4) q *= .35;
      if (Math.random() < q * (.5 + this.p01(a, 'sho') * .7)) return this.shoot(a, nd);
    }
    if (this.thru(a)) return;
    const wide = pr > .76 && Math.abs(a.x - PW / 2) > 17;
    let best = null, bs = -1e9;
    const way = pr < .72 ? tac.focus : 0, run = way && this.lane(a) === way && pr > .4 ? .3 : 0; // build up on the chosen side and take the defender on there
    const pref = [11, 16, 26][tac.pass + 1], gw = [11, 15, 20][tac.pass + 1] + (this.breaking(s) ? tac.brk * 3.5 : 0);
    for (const m of this.ag) {
      if (m.s !== s || m === a) continue;
      if (m.role === 'GK' && (pr > .35 || nd > 5)) continue;
      const lead = .55, x = clamp(m.x + m.vx * lead, 2, PW - 2), y = clamp(m.y + m.vy * lead, 3, PH - 3), D = hyp(a.x, a.y, x, y);
      if (D < 5 || D > (a.role === 'GK' ? 60 : 44)) continue;
      let open = 20, lane = 0;
      for (const q of this.ag) if (q.s !== s && q.role !== 'GK') {
        open = Math.min(open, hyp(q.x, q.y, x, y));
        const t = ((q.x - a.x) * (x - a.x) + (q.y - a.y) * (y - a.y)) / (D * D);
        if (t > .1 && t < .95 && hyp(q.x, q.y, a.x + (x - a.x) * t, a.y + (y - a.y) * t) < 1.6 + t * D * .05) lane++;
      }
      const inBox = wide && this.prog(s, y) > .84 && Math.abs(x - PW / 2) < 17;
      const v = (this.prog(s, y) - pr) * gw + Math.min(open, 8) * .28 - lane * 1.1 - Math.abs(D - pref) * .045 + (inBox ? 2.2 + (tac.wide || 0) * .8 : 0) + (way && this.lane(m) === way ? 1.8 : 0) + (m.job === 'pm' ? 1.5 : m.job === 'ff' && pr < .75 ? .8 : m.job === 'tm' && D > 18 ? 1.6 : m.job === 'wing' ? .5 : 0) + rnd(2.6) + (m.role === 'MF' && pr > .55 ? (m.d > .55 ? 2 : 2.6) : 0) - m.hot * 1.9;
      if (v > bs) { bs = v; best = { m, x, y, D, open, lane, cross: inBox }; }
    }
    if (a.role !== 'GK' && !(best && best.cross) && (!best || (nd > 5 && Math.random() < .55) || (nd > 2.5 && Math.random() < .12 + run + this.p01(a, 'dri') * .2))) { a.think = rnd(.35, .8) * (1 - (tac.tempo || 0) * .3); return; }
    if (!best) { a.think = .3; return; }
    this.pass(a, best, nd);
  }

  pass(a, t, nd) {
    const s = a.s, st = this.stats[s], tac = this.teams[s].tac, foe = this.teams[1 - s].tac; st.pass++;
    const fail = clamp(.01 + t.D * .003 + t.lane * .07 + (t.open < 2.2 ? .09 : 0) + (nd < 2.2 ? .06 : 0) + (t.cross ? .22 : 0) + (tac.tempo || 0) * .012 + (this.breaking(s) ? Math.max(0, tac.brk) * .03 : 0) - tac.pass * (foe.press || 0) * .015 - (t.D > 18 && t.m.job === 'tm' ? .05 : 0) + (foe.press > 0 ? .008 : 0) - (this.eff(a, 'pas') - 62) * .0042, .02, .75);
    let to = t.m, x1 = t.x, y1 = t.y, bad = false, out = false;
    if (Math.random() < fail) {
      bad = true; a.rt -= .05;
      const k = rnd(.55, 1.05), mx = a.x + (t.x - a.x) * k, my = a.y + (t.y - a.y) * k;
      to = this.near(mx, my, q => q.s !== s && (q.role !== 'GK' || t.cross));
      const d = hyp(to.x, to.y, mx, my);
      if (d > 9 || (Math.abs(mx - PW / 2) > 27 && Math.random() < .5)) { out = true; x1 = mx < PW / 2 ? -.5 : PW + .5; y1 = clamp(my, 4, PH - 4); }
      else { x1 = mx + (to.x - mx) * .6; y1 = my + (to.y - my) * .6; to.rt += .05; }
    } else { st.passOk++; a.rt += .03; }
    const D = hyp(a.x, a.y, x1, y1), high = t.cross || D > 27;
    this.b.own = null; a.cd = .5;
    this.b.fl = { s, x0: this.b.x, y0: this.b.y, x1, y1, t: 0, T: Math.max(.22, D / (high ? 23 : 22)), to, from: a, bad, out, cross: t.cross && !bad, high: high ? Math.min(1, D / 35) : 0 };
  }

  fly(dt) {
    const f = this.b.fl, b = this.b; f.t += dt;
    const k = Math.min(1, f.t / f.T); b.x = f.x0 + (f.x1 - f.x0) * k; b.y = f.y0 + (f.y1 - f.y0) * k;
    if (k < 1) return;
    if (f.shot) return this.shotEnd(f);
    b.fl = null;
    if (f.out) {
      const ts = 1 - f.s; this.passer = null; this.last = ts;
      const n = this.near(b.x, b.y, q => q.s === ts && q.role !== 'GK'); b.fl = null;
      return this.pause(.7, 'throw', 'throwIn', n);
    }
    let a = f.to;
    if (f.thru && this.ag.includes(a) && hyp(a.x, a.y, b.x, b.y) < 7) { a.x = b.x; a.y = b.y; }
    if (!this.ag.includes(a) || hyp(a.x, a.y, b.x, b.y) > 3.2) a = this.near(b.x, b.y, () => true);
    this.passer = a.s === f.s ? f.from : null; a.hot++;
    this.give(a, f.thru && !f.bad ? .25 : undefined); if (f.thru) return;
    if (f.cross && a === f.to) { const o = this.near(a.x, a.y, q => q.s !== a.s && q.role !== 'GK'); this.shoot(a, o ? hyp(o.x, o.y, a.x, a.y) : 9, 'head', f.q); }
  }

  read(s) { const e = q => this.side(q).map(a => ({ p: a.p, role: a.role, x: a.fx })); return planFit(this.teams[s].tac, answers(this.teams[1 - s].tac, e(s), e(1 - s))); } // how well side s has read the other
  price(s) { // what each side's settings do to a chance for side s
    const t = this.teams[s].tac, u = this.teams[1 - s].tac; let v = (SHAPE[this.teams[s].form] || [1, 1])[0] * (SHAPE[this.teams[1 - s].form] || [1, 1])[1];
    for (const k in COST) { const a = t[k], b = u[k]; if (a) v *= 1 + (COST[k][a > 0 ? 1 : 0][0] - 1) * Math.abs(a); if (b) v *= 1 + (COST[k][b > 0 ? 1 : 0][1] - 1) * Math.abs(b); }
    v *= (1 + READ * this.read(s).v) * (1 - READ * .8 * this.read(1 - s).v);
    v *= 1 + CLASH.long * t.pass * u.press - CLASH.wide * t.wide * u.wide + CLASH.fast * t.tempo * u.line;
    if (u.press * u.line < 0) v *= 1.12; // pressing and defensive line pulling apart leaves a hole in midfield
    if (u.ment < 0 && u.wide > 0) v *= 1.13; // defending while spread out leaves gaps between the players
    if (t.focus % 2) v *= .95; if (u.focus % 2) v *= 1.06; // all down one side: they know where it is coming from, and the other side is left open
    if (t.ment < 0 && t.line < 0) v *= .9; // everyone back: safe, but nobody to pass to
    for (const a of this.side(1 - s)) if (a.job === 'afb') v *= 1.015; else if (a.job === 'run') v *= 1.04; else if (a.job === 'fwd') v *= 1.06;
    for (const a of this.side(s)) if (a.job === 'afb') v *= 1.06; return v;
  }
  open(s) { // how much easier side s is to score against: a hole in the back line, and fewer players than the other side
    const X = [0, ...this.side(s).filter(a => a.role === 'DF').map(a => a.fx).sort((a, b) => a - b), 1], hole = Math.max(...X.slice(1).map((x, i) => x - X[i]));
    return (1 + clamp((hole - .28) * 2.4, 0, 1)) * (1 + .16 * clamp(this.side(1 - s).length - this.side(s).length, 0, 3));
  }
  shoot(a, nd, kind, q) {
    const s = a.s, gy = this.goalY(s), st = this.stats[s], gk = this.gk(1 - s), dg = hyp(a.x, a.y, PW / 2, gy);
    const ang = Math.abs(a.x - PW / 2) / (Math.abs(a.y - gy) + 1);
    let xg = kind === 'pen' ? .77 : 1.04 * Math.exp(-dg / 12) / (1 + ang * ang * .5) * (nd < 2 ? .72 : nd < 3.5 ? .88 : 1.08) * (kind === 'head' ? .62 : 1);
    if (!kind || kind === 'head') xg *= a.role === 'FW' && a.fx === .5 && this.side(s).length > 10 ? .58 : 1.12; // a lone centre-forward draws two markers
    if (!kind || kind === 'head') { xg *= this.open(1 - s) * this.price(s); if (kind === 'head') st.head = (st.head || 0) + 1; if (this.mkt && this.mkt[1 - s] && this.mkt[1 - s] !== a) xg *= 1.12; }
    if (kind === 'fk') xg = .075;
    if (q) xg *= q; else if (kind !== 'pen' && this.cutT > this.wonAt && this.clock - this.cutT < 1.6) xg *= 1 + this.cutK;
    st.shots++; a.hot += 2; st.xg += xg;
    const sk = kind === 'head' ? this.eff(a, 'phy') * .8 + this.eff(a, 'sho') * .2 : kind === 'fk' ? (this.eff(a, 'sho') + this.eff(a, 'pas')) / 2 : this.eff(a, 'sho');
    const pg = kind === 'pen' ? clamp(xg + (sk - this.eff(gk, 'ref')) * .005, .55, .92) : clamp(xg * Math.pow(sk / 64, kind === 'fk' ? 2 : .8) / Math.pow(this.eff(gk, 'ref') / 66, .8), .005, .85);
    let res, x1, y1 = gy;
    const r = Math.random();
    if (r < pg) { res = 'goal'; x1 = PW / 2 + rnd(-3.3, 3.3); y1 = gy + (s ? 1.6 : -1.6); }
    else if (kind !== 'pen' && nd < 3 && Math.random() < .28) { res = 'block'; x1 = a.x + (PW / 2 - a.x) * .3; y1 = a.y + (gy - a.y) * .3; }
    else if (Math.random() < .5) { res = 'save'; x1 = PW / 2 + rnd(-3, 3); y1 = gy + (s ? -1 : 1); }
    else { res = 'wide'; x1 = PW / 2 + (Math.random() < .5 ? -1 : 1) * rnd(4.4, 9); y1 = gy + (s ? 2 : -2); }
    if (res === 'goal' || res === 'save') { st.on++; a.rt += .12; }
    const big = xg > .22; this.b.own = null; this.last = s;
    this.b.fl = { s, shot: true, res, kind, big, from: a, x0: this.b.x, y0: this.b.y, x1, y1, t: 0, T: Math.max(.2, hyp(a.x, a.y, x1, y1) / 30), high: res === 'wide' ? .4 : .12, dg };
  }

  shotEnd(f) {
    const s = f.s, a = f.from, o = 1 - s, b = this.b, gk = this.gk(o); b.fl = null;
    const as = this.passer && this.passer.s === s && this.passer !== a ? this.passer : null; this.passer = null;
    if (f.res === 'goal') {
      this.score[s]++; a.g++; a.rt += 1.05; if (as && f.kind !== 'pen' && f.kind !== 'fk') { as.as++; as.rt += .65; }
      for (const q of this.ag) if (q.s === o && (q.role === 'GK' || q.role === 'DF')) q.rt -= .22; else if (q.s === s) q.rt += .08;
      this.scorer = a; this.log('goal', s, a, { as: as && f.kind !== 'pen' && f.kind !== 'fk' ? as.p : null, kind: f.kind, dg: f.dg, score: [...this.score] });
      this.last = o; return this.pause(2.4, 'goal', 'kick', o, 1.6);
    }
    if (f.kind === 'pen') this.log('penmiss', s, a);
    if (f.res === 'save') {
      gk.rt += .22; if (f.kind !== 'pen') this.log('save', s, a, { gk: gk.p, big: f.big });
      if (Math.random() < .35) return this.corner(s);
      gk.x = b.x; this.last = o; return this.pause(.5, 'hold', 'give', gk, .5);
    }
    if (f.res === 'block') {
      if (Math.random() < .35) return this.corner(s);
      return this.give(this.near(b.x, b.y, q => q.s === o || Math.random() < .35), .3);
    }
    if (f.kind !== 'pen') this.log('wide', s, a, { big: f.big });
    this.last = o; this.pause(1, 'goalkick', 'goalkick', gk);
  }

  corner(s) {
    this.stats[s].corners++; this.cs = s; this.last = s; const gy = this.goalY(s), left = this.b.x < PW / 2;
    this.b.x = left ? .5 : PW - .5; this.b.y = s ? gy - .5 : gy + .5;
    this.taker = this.kicker(s, 'cor');
    this.log('corner', s, this.taker);
    this.pause(2, 'corner', 'corner', s);
  }

  foul(o, a, boxed) {
    const s = a.s; this.stats[o.s].fouls++; o.rt -= .08; this.passer = null; const b = this.b; b.own = null; b.x = a.x; b.y = a.y; this.last = s;
    const r = Math.random() * (o.p.pe === 'fiery' ? .65 : 1);
    const card = .17 + this.teams[o.s].tac.tackle * .05;
    if (r < .006 || (r < card && o.yel)) this.sendOff(o, o.yel ? 'second' : 'red');
    else if (r < card) { o.yel = 1; o.rt -= .25; this.log('yellow', o.s, o); }
    if (Math.random() < .035) this.hurt(a);
    if (!this.ag.includes(a)) a = this.near(b.x, b.y, q => q.s === s && q.role !== 'GK');
    
    if (boxed) {
      this.cs = s; this.taker = this.kicker(s, 'pen'); this.log('pen', s, a); b.x = PW / 2; b.y = this.goalY(s) + (s ? -11 : 11);
      return this.pause(2.6, 'pen', 'pen');
    }
    const dg = hyp(b.x, b.y, PW / 2, this.goalY(s));
    if (dg < 27 && dg > 16 && Math.random() < .6) { const t = this.kicker(s, 'fk'); return this.pause(1.6, 'hold', 'shot', t, a); }
    this.pause(.8, 'hold', 'free', a, o);
  }
  leave(a) { a.mins = this.clock - a.mins; a.leftAt = this.clock; this.gone.push(a); this.ag.splice(this.ag.indexOf(a), 1);
    if (this.mkr) for (const s of [0, 1]) if (this.mkt[s] === a) { this.setMark(s, 0); this.log('unmark', s, a); } else if (this.mkr[s] === a) this.setMark(s, this.mkt[s].p.id); }
  sendOff(a, why) { a.red = 1; a.rt -= 1.2; this.leave(a); this.log('red', a.s, a, { why });
    const s = a.s, ai = this.teams[s].ai; if (a.role === 'GK') this.cover(s);
    if (!ai) return; const on = a.role === 'GK' && this.subs[s] > 0 && this.bench(s).find(p => p.pos === 'GK');
    if (on) { const off = this.side(s).filter(q => q.role === 'FW' || q.role === 'MF').sort((p, q) => rate(p.p, p.role) - rate(q.p, q.role))[0]; if (off) this.sub(s, off.p.id, on.id); }
    this.setForm(s, this.teams[s].form);
  }
  /* ---- moving players who are already on the pitch ---- */
  put(a, role, x, d) { a.role = role; a.fx = x; a.d = d; a.mk = null; a.mt = 0; a.at = fitAt(a.p, role, spotOf(role, x, d)); a.job = this.jobOf(a.p, a.s, role, x); }
  on(s, id) { return this.ag.find(a => a.s === s && a.p.id === id); }
  swap(s, id1, id2) {
    const a = this.on(s, id1), b = this.on(s, id2); if (!a || !b || a === b) return false;
    const [r, x, d, i] = [a.role, a.fx, a.d, a.i]; this.put(a, b.role, b.fx, b.d); a.i = b.i; this.put(b, r, x, d); b.i = i; return true;
  }
  moveTo(s, id, x, d) { // anywhere outfield; how deep they stand decides the role
    const a = this.on(s, id); if (!a || a.role === 'GK') return false;
    x = clamp(x, .07, .93); d = clamp(d, .16, .82); this.put(a, d < .36 ? 'DF' : d < .68 ? 'MF' : 'FW', Math.abs(x - .5) < .05 ? .5 : x, d); return true;
  }
  takeSlot(s, id, i) { // an empty place in the formation
    const a = this.on(s, id), f = FORMS[this.teams[s].form][i]; if (!a || !f || a.role === 'GK') return false;
    const held = this.side(s).find(q => q.i === i); if (held && held !== a) held.i = a.i; a.i = i; this.put(a, ...f); return true;
  }
  cover(s) { // no keeper left: the best stand-in goes in goal
    const c = this.side(s); if (!c.length || c.some(a => a.role === 'GK')) return;
    this.takeSlot(s, c.reduce((m, a) => a.p.ref - (a.role === 'DF' ? 10 : 0) > m.p.ref - (m.role === 'DF' ? 10 : 0) ? a : m).p.id, 0);
  }
  hurt(a) {
    a.inj = 1 + Math.floor(rnd(1) ** 2 * 7); this.log('injury', a.s, a);
    const t = this.teams[a.s], opts = this.bench(a.s);
    if (this.subs[a.s] > 0 && opts.length) this.sub(a.s, a.p.id, opts.reduce((m, p) => rate(p, a.role, spotOf(a.role, a.fx, a.d)) > rate(m, a.role, spotOf(a.role, a.fx, a.d)) ? p : m).id);
    else a.en = Math.min(a.en, 35);
  }
  bench(s) { return this.teams[s].bench.filter(p => !this.used[s].has(p.id)); }
  sub(s, offId, onId) {
    const a = this.ag.find(q => q.s === s && q.p.id === offId), p = this.teams[s].bench.find(q => q.id === onId);
    if (!a || !p || this.used[s].has(onId) || this.subs[s] < 1) return false;
    const n = this.mk(p, s, a.i); this.put(n, a.role, a.fx, a.d); n.x = a.x; n.y = a.y; const own = this.b.own === a;
    this.leave(a); this.ag.push(n); this.used[s].add(onId); this.subs[s]--;
    if (own) this.b.own = n; if (this.b.fl && this.b.fl.to === a) this.b.fl.to = n; if (this.taker === a) this.taker = n; if (this.scorer === a) this.scorer = n; if (this.after) this.after = this.after.map(v => v === a ? n : v);
    if (p.pos === 'GK' && n.role !== 'GK') { const g = this.side(s).find(q => q.role === 'GK'); if (!g) this.takeSlot(s, p.id, 0); else if (g.p.pos !== 'GK') this.swap(s, p.id, g.p.id); } // a real keeper relieves the stand-in
    this.log('sub', s, n, { off: a.p }); return true;
  }
  setForm(s, form) {
    this.teams[s].form = form; const F = FORMS[form], T = this.side(s);
    if (T.length > 10) { for (const a of T) this.put(a, ...F[a.i]); return; }
    // short of players: thin out the attack first, then the middle, and keep the defence whole
    const out = T.filter(a => a.role !== 'GK'), fw = F.map((f, i) => i).filter(i => F[i][0] === 'FW'), mf = F.map((f, i) => i).filter(i => F[i][0] === 'MF').sort((a, b) => Math.abs(F[a][1] - .5) - Math.abs(F[b][1] - .5) || b - a);
    const drop = [...fw.slice(1).reverse(), ...mf, fw[0]].slice(0, 10 - out.length), left = F.map((f, i) => i).filter(i => i && !drop.includes(i)), R = ['DF', 'MF', 'FW'];
    out.sort((a, b) => R.indexOf(a.p.pos) - R.indexOf(b.p.pos) || a.d - b.d);
    for (const r of R) { const L = left.filter(i => F[i][0] === r); out.splice(0, L.length).sort((a, b) => a.fx - b.fx).forEach((a, k) => { a.i = L[k]; this.put(a, ...F[L[k]]); if (r === 'FW' && fw.length > L.length) a.fx = L.length === 1 ? .5 : k ? .63 : .37; }); }
  }
  manage(s) { // computer manager: tired legs off, chase or protect the result
    const diff = this.ahead(s), t = this.teams[s];
    const b = t.base = t.base || { ...t.tac }, up = (k, v) => clamp(b[k] + v, -1, 1); let want = { ...b }, why = 'plan';
    if (diff < 0 && this.clock > (diff < -1 ? 35 : 58)) { want = { ...b, ment: 1, line: up('line', 1), tempo: 1, press: this.clock > 80 ? b.press : up('press', 1) }; why = 'chase'; }
    else if (diff > 0 && this.clock > (diff > 1 ? 60 : 72)) { want = { ...b, ment: -1, line: up('line', -1), tempo: up('tempo', -1), press: up('press', -1) }; why = 'hold'; }
    if (why !== (t.why || 'plan')) { t.why = why; this.setTac(s, want); this.log('tac', s, null, { why }); }
    if (!t.mark && this.clock > 20) { const star = this.side(1 - s).filter(a => a.role !== 'GK').sort((a, b) => b.g * 3 + b.rt - a.g * 3 - a.rt)[0]; if (star && star.g > 1) this.setMark(s, star.p.id); } // two goals earns a shadow
    if (this.subs[s] < 2 && this.clock < 80) return;
    const tired = this.side(s).filter(a => a.role !== 'GK').sort((p, q) => p.en - q.en)[0], opts = this.bench(s).filter(p => p.pos === tired?.role);
    if (tired && tired.en < 72 && opts.length) this.sub(s, tired.p.id, opts.sort((p, q) => rate(q, q.pos, spotOf(tired.role, tired.fx, tired.d)) - rate(p, p.pos, spotOf(tired.role, tired.fx, tired.d)))[0].id);
  }
  finish() { // play the rest without drawing
    for (const t of this.teams) t.ai = true;
    let n = 0; while (!this.over && n++ < 20000) { if (this.waiting) this.resume(); this.step(1 / 10); }
    return this;
  }
  all() { return [...this.ag, ...this.gone]; }
  /* the whole match as plain data: agents, players and clubs are written as references */
  freeze() {
    const all = this.all(), r = v => {
      if (typeof v === 'number') return Math.round(v * 1000) / 1000;
      if (!v || typeof v !== 'object') return v;
      const i = all.indexOf(v); if (i >= 0) return { $a: i };
      if (v instanceof Set) return { $s: [...v] };
      if (v.pos && v.n && v.pot !== undefined) return { $p: v.id };
      if (v.name && v.ground) return { $c: v.id };
      return Array.isArray(v) ? v.map(r) : obj(v);
    }, obj = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, r(v)]));
    return { on: this.ag.length, all: all.map(obj), m: obj({ ...this, ag: 0, gone: 0 }) };
  }
  static thaw(d, players, clubs) {
    const all = d.all.map(() => ({})), need = v => { if (!v) throw Error('The saved match does not fit this career'); return v; };
    const r = v => !v || typeof v !== 'object' ? v : '$a' in v ? need(all[v.$a]) : '$s' in v ? new Set(v.$s) : '$p' in v ? need(players[v.$p]) : '$c' in v ? need(clubs[v.$c]) : Array.isArray(v) ? v.map(r) : obj({}, v);
    const obj = (to, o) => { for (const k in o) to[k] = r(o[k]); return to; };
    d.all.forEach((o, i) => obj(all[i], o)); const m = obj(Object.create(Match.prototype), d.m); m.ag = all.slice(0, d.on); for (const t of m.teams) { t.roles = t.roles || oldRoles(t.tac); t.tac = fullTac(t.tac); t.base = t.base || { ...t.tac }; t.sets = t.sets || {}; } m.mkr = m.mkr || [null, null]; m.mkt = m.mkt || [null, null]; m.ln = m.ln || [.7, .7]; m.had = m.had || 0; m.wonAt = m.wonAt ?? -9; m.cutT = m.cutT ?? -9; m.cutK = m.cutK || 0; m.gone = all.slice(d.on); return m;
  }
}
/* what happens when a stoppage ends; `this` is the match */
const THEN = {
  kick(s, t) { this.kick(s, t); }, give(a, t) { this.give(a, t); },
  kicked(s) { const a = this.near(PW / 2, PH / 2, x => x.s === s && x.role !== 'GK'); a.x = PW / 2; a.y = PH / 2 + (s ? -.6 : .6); this.give(a, .2); this.wonAt = -9; },
  throwIn(n) { n.x = clamp(this.b.x, .5, PW - .5); n.y = this.b.y; this.give(n, .25); },
  goalkick(gk) { gk = this.gk(gk.s); this.b.x = PW / 2; this.give(gk, .3); },
  pen() { const t = this.taker; t.x = this.b.x; t.y = this.b.y; this.give(t); this.shoot(t, 9, 'pen'); },
  shot(t, a) { if (!this.ag.includes(t)) return this.give(a); t.x = this.b.x; t.y = this.b.y; this.give(t); this.shoot(t, 9, 'fk'); },
  free(a, o) { a.x = this.b.x; a.y = this.b.y; o.stun = 1; this.give(a, .3); },
  corner(s) {
    const tk = this.taker; tk.x = this.b.x; tk.y = this.b.y;
    const att = this.side(s).filter(a => a !== tk && a.role !== 'GK' && this.prog(s, a.y) > .8), def = this.side(1 - s);
    const lift = a => this.eff(a, 'phy') + rnd(35) + (a.role === 'DF' ? 22 : 0);
    const t = att.length ? att.reduce((m, a) => lift(a) > lift(m) ? a : m) : null;
    if (!t) return this.give(this.gk(1 - s), .5);
    this.give(tk); const ok = Math.random() < clamp(.48 + (this.eff(tk, 'pas') - 78) * .008, .2, .7);
    const d = def.reduce((m, a) => hyp(a.x, a.y, t.x, t.y) < hyp(m.x, m.y, t.x, t.y) ? a : m), to = ok ? t : d;
    this.b.own = null;
    this.b.fl = { s, x0: this.b.x, y0: this.b.y, x1: to.x, y1: to.y, t: 0, T: hyp(tk.x, tk.y, to.x, to.y) / 22, to, from: tk, bad: !ok, cross: ok, high: .8, q: clamp(1 + (this.eff(tk, 'pas') - 78) * .014, .55, 1.35) }; // a better delivery makes a better header
  }
};
