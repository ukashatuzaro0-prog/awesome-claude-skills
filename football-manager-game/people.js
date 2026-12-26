/* Personalities, player talks, the chairman and the manager's own career. No DOM in this file. */

/* Dealt out at random, for invented and real players alike: a game trait, not a claim about the person.
   talk = change in morale when you praise, challenge or reassure them. wait = matches on the bench before they complain. */
const TRAITS = {
  leader: { n: 'Leader', d: 'Lifts the whole team while on the pitch.', talk: [3, 6, 2], wait: 5 },
  pro: { n: 'Model professional', d: 'Trains hard, improves faster and lasts longer.', talk: [3, 6, 1], wait: 7 },
  fiery: { n: 'Fiery', d: 'Wins more tackles and picks up more cards.', talk: [6, -7, 3], wait: 3 },
  ambitious: { n: 'Ambitious', d: 'Wants the biggest stage, and first-team football.', talk: [4, 5, -2], wait: 3 },
  loyal: { n: 'Loyal', d: 'Rarely complains and may turn down a move.', talk: [6, 1, 5], wait: 9 },
  relaxed: { n: 'Easy-going', d: 'Never too high or too low after a result.', talk: [3, -4, 4], wait: 8 },
  perfect: { n: 'Perfectionist', d: 'Results hit their mood twice as hard.', talk: [1, 4, 7], wait: 4 },
  bigm: { n: 'Big-game player', d: 'Plays better against stronger sides.', talk: [5, 3, 1], wait: 4 }
};
const TK = Object.keys(TRAITS), trait = p => TRAITS[p.pe] || TRAITS.relaxed;

function moodAfter(p, w, rt) { // called for everyone who played
  const swing = p.pe === 'relaxed' ? .4 : p.pe === 'perfect' ? 2 : 1;
  p.mor = Math.round(clamp(p.mor + swing * (w > 0 ? 4 : w < 0 ? -4 : 0) + (rt > 7.4 ? 2 : 0), 5, 100));
}
const stamp = () => G.season * 100 + G.round;
function talkTo(id, i) { // 0 praise, 1 challenge, 2 reassure
  const p = G.P[id]; if (stamp() < (p.tk || 0)) return null; p.tk = stamp() + 3;
  const d = trait(p).talk[i] + ri(-1, 2) + (i === 0 && p.mor > 85 ? -3 : 0); p.mor = clamp(p.mor + d * 2, 5, 100); return d;
}
function concerns() { // players knocking on the office door
  G.talks = G.talks.filter(t => G.P[t.id] && G.P[t.id].c === G.me);
  for (const p of squad(G.me)) {
    if (p.pl) { p.bn = 0; if (p.pm) p.pm = 0; continue; }
    if (!ok(p)) continue; p.bn = (p.bn || 0) + 1;
    if (p.pm && stamp() >= p.pm) { p.pm = 0; p.mor = clamp(p.mor - 25, 5, 100); p.want = 1; news(`${p.n} says you broke your promise of a game, and wants to leave.`, 'bad'); continue; }
    if (G.talks.length < 2 && !p.pm && !p.want && p.bn >= trait(p).wait && ovr(p) > strength(G.me) - 4 && !G.talks.some(t => t.id === p.id) && Math.random() < .5) { G.talks.push({ id: p.id, k: 'play' }); p.bn = 0; }
  }
  if (G.talks.length < 2 && Math.random() < .06) { const c = squad(G.me).filter(p => p.pe === 'ambitious' && !p.want && ovr(p) > strength(G.me) + 3 && !G.talks.some(t => t.id === p.id)); if (c.length) G.talks.push({ id: pick(c).id, k: 'move' }); }
}
const REPLY = { play: [['promise', 'Promise a game'], ['fight', 'Earn your place'], ['go', 'You can leave']], move: [['stay', 'We need you'], ['raise', 'Pay a bonus'], ['go', 'You can leave']] };
function answer(id, k) {
  const p = G.P[id]; G.talks = G.talks.filter(t => t.id !== id); const good = ['pro', 'leader', 'loyal', 'relaxed'].includes(p.pe);
  const mood = d => { p.mor = clamp(p.mor + d, 5, 100); };
  if (k === 'promise') { p.pm = stamp() + 3; mood(12); return `${p.n} expects to play within three matches.`; }
  if (k === 'fight') { mood(good ? 6 : -14); return good ? `${p.n} nods and gets back to work.` : `${p.n} storms out.`; }
  if (k === 'go') { p.want = 1; if (!G.listed.includes(id)) G.listed.push(id); return `${p.n} is on the transfer list.`; }
  if (k === 'raise') { const n = wage(p) * 8; if (me().money < n) { mood(-6); return 'The club cannot afford a bonus.'; } me().money -= n; mood(20); return `${p.n} is happy to stay. It cost ${cash(n)}.`; }
  if (Math.random() < .5) { mood(8); return `${p.n} agrees to stay for now.`; } mood(-15); p.want = 1; return `${p.n} is not convinced and still wants to go.`;
}

/* ---------- chairman ---------- */
const CHAIR = {
  patient: { n: 'Patient', d: 'Gives managers time.', lose: .75, win: 1, cash: 1, say: ['Steady work. Keep building.', 'I am not worried yet, but I am watching.', 'Even my patience runs out.'] },
  demanding: { n: 'Demanding', d: 'Expects results every week.', lose: 1.25, win: 1.15, cash: 1.1, say: ['That is the standard. Do not let it slip.', 'I expect better than this.', 'You are close to losing this job.'] },
  ambitious: { n: 'Ambitious', d: 'Spends money and aims high.', lose: 1.1, win: 1, cash: 1.5, say: ['We are going places. Dream bigger.', 'This club should be higher up.', 'I did not invest for this.'] },
  careful: { n: 'Careful', d: 'Watches every pound.', lose: .9, win: 1, cash: .6, say: ['Good results and good books. Well done.', 'Mind the money, please.', 'This is costing the club dearly.'] }
};
const newChair = () => ({ n: pick(FIRST) + ' ' + pick(LAST), t: pick(Object.keys(CHAIR)) });
const chair = () => me().ch, chairT = () => CHAIR[chair().t], chairSays = () => chairT().say[G.board >= 60 ? 0 : G.board >= 28 ? 1 : 2];
const myGames = (from = 0) => G.fix.filter(f => f.hs !== undefined && (f.h === G.me || f.a === G.me) && f.r >= from).map(f => f.h === G.me ? [f.hs, f.as, 1] : [f.as, f.hs, 0]);
const STAT = {
  goals: () => myGames().reduce((n, g) => n + g[0], 0), home: () => myGames().filter(g => g[2] && g[0] > g[1]).length, clean: () => myGames().filter(g => !g[1]).length,
  youth: () => squad(G.me).filter(p => p.age <= 21).reduce((n, p) => n + p.ap, 0), money: () => me().money
};
function setObjectives() {
  const left = rounds() - G.round, n = size(me().div), q = 1 - (target(G.me) - 1) / (n - 1), t = chair().t; // q: 1 = favourites, 0 = outsiders
  G.exp = clamp(target(G.me) + (t === 'ambitious' ? -2 : t === 'patient' ? 1 : 0), 1, n - (me().div === 0 ? movers() : 1));
  const O = {
    goals: [Math.round(left * (.95 + q * .65)), x => `Score ${x} league goals`], home: [Math.max(1, Math.round(left / 2 * (.3 + q * .32))), x => `Win ${x} home matches`],
    clean: [Math.max(1, Math.round(left * (.17 + q * .12))), x => `Keep ${x} clean sheets`], youth: [Math.max(3, Math.round(left * .8)), x => `Give players aged 21 or under ${x} appearances`], money: [Math.round(me().money), x => `Finish the season with at least ${cash(x)}`]
  };
  const ks = ['goals', 'home', 'clean', 'youth'].sort(() => Math.random() - .5), use = t === 'careful' ? ['money', ks[0]] : ks.slice(0, 2);
  G.obj = use.map(k => { const [x, f] = O[k]; return { k, x: k === 'money' ? x : x, b: k === 'money' ? 0 : STAT[k](), t: f(x), rw: Math.round(prizeUnit() * (k === 'money' ? .5 : 1) / 10000) * 10000 }; });
  G.mini = null; G.asked = {}; setMini();
}
const prizeUnit = () => (me().div ? 250000 : 2.5e6) * chairT().cash * Math.max(1, Math.exp((me().base - (me().div ? 66 : 76)) * .08));
const objNow = o => STAT[o.k]() - o.b, objDone = o => objNow(o) >= o.x;
function setMini() {
  if (rounds() - G.round < 5) { G.mini = null; return; }
  const q = 1 - (G.exp - 1) / (size(me().div) - 1); G.mini = { from: G.round, to: G.round + 5, x: Math.round(5 * (.85 + q * 1.05)), rw: Math.round(prizeUnit() * .3 / 10000) * 10000 };
}
const miniPts = () => myGames(G.mini.from).reduce((n, g) => n + (g[0] > g[1] ? 3 : g[0] === g[1] ? 1 : 0), 0);
function reviewMini() {
  if (!G.mini || G.round < G.mini.to) { if (!G.mini) setMini(); return; }
  const p = miniPts(), won = p >= G.mini.x; G.board = clamp(G.board + (won ? 7 : -6 * chairT().lose), 0, 100); if (won) me().money += G.mini.rw;
  news(won ? `${chair().n} is pleased: ${p} points from five matches. ${cash(G.mini.rw)} added to your budget.` : `${chair().n} wanted ${G.mini.x} points from five matches. You took ${p}.`, won ? 'good' : 'bad'); setMini();
}
function askChair(k) {
  if (G.asked[k]) return 'You have already asked this season.'; G.asked[k] = 1; const roll = Math.random() * 100;
  if (k === 'funds') { if (roll < G.board * (chair().t === 'careful' ? .6 : 1.05)) { const n = Math.round(prizeUnit() * 1.6 / 10000) * 10000; me().money += n; return `“Spend it well.” ${cash(n)} is added to your budget.`; } G.board = Math.max(1, G.board - 4); return '“No. Work with what you have.”'; }
  if (roll < G.board * (chair().t === 'patient' ? 1.2 : .8)) { G.exp = Math.min(size(me().div) - 1, G.exp + 2); return `“Fair enough. Finish ${ord(G.exp)} or better.”`; } G.board = Math.max(1, G.board - 6); return '“I hired you to aim high, not to lower the bar.”';
}

/* ---------- the manager's career ---------- */
const repNeed = s => clamp(Math.round((s - 58) * 3), 4, 96); // reputation a club of this strength looks for
const under = c => place(c) - target(c);                     // places below expectation
function jobMarket() {
  G.jobs = G.jobs.filter(j => j.c !== G.me && G.round - j.r < 4);
  if (G.round > 4 && Math.random() < .4) {
    const c = G.clubs.filter(c => c.id !== G.me && !G.jobs.some(j => j.c === c.id) && under(c.id) >= 4); if (c.length) addJob(pick(c).id, true);
  }
}
function addJob(c, say) {
  const s = strength(c), ask = G.rep >= repNeed(s) + 2 && s > strength(G.me) - 3 && Math.random() < .5; G.jobs.push({ c, r: G.round, ask: ask ? 1 : 0 });
  if (ask) news(`${club(c).name} would like you as their manager. See your career on the Club page.`, 'good'); else if (say) news(`${club(c).name} have sacked their manager. The job is open.`);
}
function applyJob(c) { // true if they say yes
  const j = G.jobs.find(j => j.c === c); if (!j) return false; const yes = j.ask || G.rep + rnd(-8, 8) >= repNeed(strength(c)); G.jobs = G.jobs.filter(x => x !== j); return yes;
}
function abroadOffers() {
  if (!G.lg) return []; const all = [];
  for (const k in LEAGUES) if (k !== G.lg) LEAGUES[k].t.forEach((rows, d) => rows.split('\n').forEach((l, i) => { const f = l.split('|'), gap = repNeed(+f[7] + 1) - G.rep; if (gap < 4 && gap > -22) all.push({ lg: k, n: f[0], d: LEAGUES[k].d[d] }); }));
  return all.sort(() => Math.random() - .5).slice(0, 3);
}
function moveAbroad(lg, name) { // a new country starts from its current real squads; your record comes with you
  const { hist, rep, season, train } = G, plans = G.plans.map(p => p && { ...p, roles: {} }); newGame(lg); Object.assign(G, { hist, rep, season, train, plans }); takeJob(G.clubs.find(c => c.name === name).id);
}

/* ---------- transfers between the other clubs ---------- */
function clubDeal() {
  const b = pick(G.clubs); if (b.id === G.me || squad(b.id).length > 27) return; const s = strength(b.id);
  const c = Object.values(G.P).filter(p => p.c >= 0 && p.c !== b.id && p.c !== G.me && p.pl !== 2 && value(p) < room(b) * .75 && ovr(p) > s - 3 && ovr(p) < s + 5); if (!c.length) return;
  const p = pick(c), from = p.c, mates = squad(from); if (mates.length < 21 || mates.filter(q => q.pos === p.pos).length <= ({ GK: 2, DF: 7, MF: 6, FW: 4 })[p.pos]) return;
  const fee = Math.round(value(p) * rnd(.95, 1.25) / 5000) * 5000; b.fund -= fee; club(from).fund += fee; p.c = b.id; p.no = 0; number(b.id);
  G.market = G.market.filter(m => m.id !== p.id); G.moves.unshift({ n: p.n, a: club(from).name, b: b.name, f: fee, r: G.round, s: G.season }); G.moves.length = Math.min(G.moves.length, 15);
}

/* ---------- bring older saves up to date ---------- */
function migrate(g) {
  if (!g) return g; for (const p of Object.values(g.P)) { if (!TRAITS[p.pe]) p.pe = pick(TK); for (const k of ['tk', 'bn', 'pm', 'want', 'rl', 'pd', 'sn']) p[k] = p[k] || 0; p.st = p.st || ''; }
  // market entries marked ap came from opening a profile, which no longer lists anyone
  for (const c of g.clubs) { c.ch = c.ch || newChair(); if (c.fund === undefined) c.fund = fundFor(c); } g.short = g.short || []; g.cold = g.cold || []; g.market = g.market.filter(m => !m.ap);
  g.jobs = g.jobs || []; g.talks = g.talks || []; g.moves = g.moves || []; g.abroad = g.abroad || [];
  g.plans = g.plans || [null, null, null];
  const old = G; G = g; for (const c of g.clubs) if (c.id === g.me) { c.roles = c.roles || oldRoles(c.tac); c.tac = fullTac(c.tac); c.sets = c.sets || {}; c.mark = c.mark || 0; } else if (!WAYS[c.way]) setWay(c.id); else c.tac = fullTac(c.tac);
  if (g.me >= 0) { if (g.rep === undefined) g.rep = repNeed(strength(g.me)); for (const h of g.hist) { h.cn = h.cn || club(h.club).name; h.dn = h.dn || divs()[h.div]; } if (!g.obj) { const e = g.exp; setObjectives(); g.exp = e; } tidy(); for (const m of g.market) if (m.c < 0 && !m.price) m.price = signFee(g.P[m.id]); } G = old; return g;
}
