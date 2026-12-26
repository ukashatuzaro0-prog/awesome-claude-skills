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
    if (loan(p.id)) continue; if (p.pl) { p.bn = 0; if (p.pm) p.pm = 0; continue; }
    if (!ok(p)) continue; p.bn = (p.bn || 0) + 1;
    if (p.pm && stamp() >= p.pm) { p.pm = 0; p.mor = clamp(p.mor - 25, 5, 100); p.want = 1; news(`${p.n} says you broke your promise of a game, and wants to leave.`, 'bad'); continue; }
    if (G.talks.length < 2 && !p.pm && !p.want && p.bn >= trait(p).wait && ovr(p) > strength(G.me) - 4 && !G.talks.some(t => t.id === p.id) && Math.random() < .5) { G.talks.push({ id: p.id, k: 'play' }); p.bn = 0; }
  }
  if (G.talks.length < 2 && Math.random() < .06) { const c = squad(G.me).filter(p => p.pe === 'ambitious' && !p.want && !loan(p.id) && ovr(p) > strength(G.me) + 3 && !G.talks.some(t => t.id === p.id)); if (c.length) G.talks.push({ id: pick(c).id, k: 'move' }); }
}
const REPLY = { play: [['promise', 'Promise a game'], ['fight', 'Earn your place'], ['go', 'You can leave']], move: [['stay', 'We need you'], ['raise', 'Pay a bonus'], ['go', 'You can leave']], free: [['deal', 'Offer a contract'], ['bye', 'Let them go']] };
function answer(id, k) {
  const p = G.P[id], tk = G.talks.find(t => t.id === id); G.talks = G.talks.filter(t => t.id !== id); if (k === 'bye') { G.pre.push({ id, c: tk.c }); return `${p.n} will join ${club(tk.c).name} when the season ends.`; } const good = ['pro', 'leader', 'loyal', 'relaxed'].includes(p.pe);
  const mood = d => { p.mor = clamp(p.mor + d, 5, 100); };
  if (k === 'promise') { p.pm = stamp() + 3; mood(12); return `${p.n} expects to play within three matches.`; }
  if (k === 'fight') { mood(good ? 6 : -14); return good ? `${p.n} nods and gets back to work.` : `${p.n} storms out.`; }
  if (k === 'go') { p.want = 1; if (!G.listed.includes(id)) G.listed.push(id); return `${p.n} is on the transfer list.`; }
  if (k === 'raise') { const n = pay(p) * 8; if (me().money < n) { mood(-6); return 'The club cannot afford a bonus.'; } me().money -= n; mood(20); return `${p.n} is happy to stay. It cost ${cash(n)}.`; }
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
  goals: () => myGames().reduce((n, g) => n + g[0], 0), home: () => myGames().filter(g => g[2] && g[0] > g[1]).length, clean: () => myGames().filter(g => !g[1]).length, cup: () => cupRun(),
  youth: () => squad(G.me).filter(p => p.age <= 21 && !loan(p.id)).reduce((n, p) => n + p.ap, 0), money: () => me().money
};
function setObjectives() {
  const left = rounds() - G.round, n = size(me().div), q = 1 - (target(G.me) - 1) / (n - 1), t = chair().t; // q: 1 = favourites, 0 = outsiders
  G.exp = clamp(target(G.me) + (t === 'ambitious' ? -2 : t === 'patient' ? 1 : 0), 1, n - (me().div === 0 ? movers() : 1));
  const O = {
    goals: [Math.round(left * (.95 + q * .65)), x => `Score ${x} league goals`], home: [Math.max(1, Math.round(left / 2 * (.3 + q * .32))), x => `Win ${x} home league matches`],
    clean: [Math.max(1, Math.round(left * (.17 + q * .12))), x => `Keep ${x} clean sheets in the league`], youth: [Math.max(3, Math.round(left * .8)), x => `Give players aged 21 or under ${x} appearances`], money: [Math.round(me().money), x => `Finish the season with at least ${cash(x)}`]
  };
  const dom = G.cups.find(c => c.k === 'dom'); if (dom && !G.round && dom.on.includes(G.me)) { const x = clamp(Math.round(dom.n - 4 + q * 2 + (t === 'ambitious' ? 1 : 0)), 1, dom.n - 1); O.cup = [x + 1, () => `Reach the ${stageName(dom, x).toLowerCase()} of the ${cupName(dom)}`]; }
  const ks = ['goals', 'home', 'clean', 'youth', ...(O.cup ? ['cup', 'cup'] : [])].sort(() => Math.random() - .5), use = t === 'careful' ? ['money', ks[0]] : [...new Set(ks)].slice(0, 2);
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
/* your own club: G.own = { lg, of: the real club it replaces, keep: 1 if its players stayed, and the LOOK }. The club itself carries own: 1 */
const LOOK = ['name', 'sh', 'c1', 'c2', 'pat', 'ground', 'bd'];
const plainText = (s, n) => [...String(s).replace(/[^\p{L}\p{M}\p{N} .'’-]/gu, '')].slice(0, n).join('').replace(/\s+/g, ' ').trim();
const autoShort = (name, id = -1) => { const w = plainText(name, 22).toUpperCase().match(/[\p{L}\p{N}]+/gu) || [], a = w.join(''), used = new Set(G.clubs.filter(c => c.id !== id).map(c => c.sh)), T = [a.slice(0, 3)]; if (w.length > 2) T.unshift(w.map(x => [...x][0]).join('').slice(0, 3)); for (let i = 1; i < a.length; i++) for (let j = i + 1; j < a.length; j++) T.push(a[0] + a[i] + a[j]); return T.find(t => t.length === 3 && !used.has(t)) || T[0]; };
function lookWrong(o, id = -1) { // why this name cannot be used, or ''
  const same = (a, b) => a.toLowerCase() === b.toLowerCase(), L = G.clubs.filter(c => c.id !== id), t = L.find(c => same(c.sh, o.sh));
  return [...o.name].length < 3 ? 'Give your club a name of at least three letters.' : L.some(c => same(c.name, o.name)) ? `${L.find(c => same(c.name, o.name)).name} already play in this country. Pick another name.` : [...o.sh].length < 2 ? 'The short name needs two or three letters.' : t ? `${t.name} already use ${t.sh}. Pick another short name.` : '';
}
function setLook(id, o) { for (const k of LOOK) club(id)[k] = o[k]; if (G.own) Object.assign(G.own, Object.fromEntries(LOOK.map(k => [k, o[k]]))); }
function takePlace(id, o, keep) { // before the first match of a career
  const c = club(id), of = c.name; if (!keep) { for (const p of squad(id)) delete G.P[p.id]; fill(id, c.base - 1, true); c.base = Math.round(strength(id)); const last = new Set(); for (const p of squad(id)) { for (let i = 0; i < 30 && last.has(p.n.split(' ').pop()); i++) p.n = nameFor(id); last.add(p.n.split(' ').pop()); } G.market = G.market.filter(m => G.P[m.id]); }
  c.own = 1; c.ch = newChair(); G.own = { lg: G.lg, of, keep: keep ? 1 : 0 }; setLook(id, o);
}
const nameAt = (lg, n) => G.own && G.own.lg === lg && G.own.of === n ? G.own.name : n; // offers from the country your own club plays in
function moveAbroad(lg, name) { // a new country starts from its current real squads; your record comes with you
  const { hist, rep, season, train, own } = G, plans = G.plans.map(p => p && { ...p, roles: {} }); newGame(lg); const to = G.clubs.find(c => c.name === name).id; if (own && own.lg === lg) takePlace(G.clubs.find(c => c.name === own.of).id, own, own.keep); else if (own) G.own = own; for (const p of Object.values(G.P)) p.ce += season - 1; Object.assign(G, { hist, rep, season, train, plans }); takeJob(to);
}

/* ---------- transfers between the other clubs ---------- */
function clubDeal() {
  const b = pick(G.clubs); if (b.id === G.me || squad(b.id).length > 27) return; const s = strength(b.id);
  const c = Object.values(G.P).filter(p => p.c >= 0 && p.c !== b.id && p.c !== G.me && p.pl !== 2 && !going(p.id) && !loan(p.id) && value(p) < room(b) * .75 && ovr(p) > s - 3 && ovr(p) < s + 5); if (!c.length) return;
  const p = pick(c), from = p.c, mates = squad(from); if (mates.length < 21 || mates.filter(q => q.pos === p.pos).length <= ({ GK: 2, DF: 7, MF: 6, FW: 4 })[p.pos]) return;
  const fee = Math.round(value(p) * rnd(.95, 1.25) / 5000) * 5000; b.fund -= fee; club(from).fund += fee; p.c = b.id; p.no = 0; p.ce = G.season + signFor(p); number(b.id);
  G.market = G.market.filter(m => m.id !== p.id); G.moves.unshift({ n: p.n, a: club(from).name, b: b.name, f: fee, r: G.round, s: G.season }); G.moves.length = Math.min(G.moves.length, 15);
}

/* ---------- contracts: ce is the last season of the deal, wg the agreed weekly wage (kept for your own players only) ---------- */
/* Lengths at the start of a career are dealt out by the game. The squad data does not say when the real ones end. */
const term = p => { const h = Math.abs(Math.sin(p.id * 78.233 + (G.cid || 0) % 1000) * 43758.5453) % 1, L = p.age < 22 ? [1, 2, 3, 3] : p.age < 31 ? [0, 1, 1, 2, 2, 3, 3, 4] : p.age < 33 ? [0, 1, 1, 2] : [0, 1]; return (G.season || 1) + L[Math.floor(h * L.length)]; };
const pay = p => p.wg || wage(p), going = id => G.pre.find(x => x.id === id), seasonsLeft = p => p.ce - G.season; // 0: ends when this season does
const shorter = p => seasonsLeft(p) <= 0 ? .75 : seasonsLeft(p) === 1 ? .92 : 1; // clubs pay less for a player who will soon be free
const longest = p => p.age < 31 ? 4 : p.age < 33 ? 2 : 1, signFor = p => Math.min(3, longest(p));
const openNow = () => G.round >= Math.ceil(rounds() / 2); // from half-way, players in their last season may agree to join another club
const ending = () => squad(G.me).filter(p => seasonsLeft(p) <= 0 && !going(p.id) && !loan(p.id)).sort((a, b) => ovr(b) - ovr(a));
const canFree = p => p.c >= 0 && p.c !== G.me && openNow() && G.round < rounds() && seasonsLeft(p) <= 0 && p.age < 34 && !going(p.id) && !loan(p.id);
const FREE_MAX = 4, freeIn = () => G.pre.filter(x => x.c === G.me).length; // free moves the board allows for one summer
const freeFee = p => Math.max(5000, Math.round(value(p) * .3 / 5000) * 5000);
function askPay(p, y, k = '') { // the weekly wage a player wants for y more seasons. k: '' your own player, 'buy' for a fee, 'free' without one
  const h = Math.abs(Math.sin(p.id * 45.164 + G.season * 12.98) * 24634.634) % 1, up = p.age < 25 && p.pot > ovr(p) + 3 ? .05 : p.age > 28 ? -.03 : .01;
  let f = (k === 'free' ? 1.3 : k ? 1.1 : 1.04 + clamp((60 - p.mor) / 160, -.08, .25) + (p.want ? .2 : 0)) * (p.pe === 'ambitious' ? 1.1 : p.pe === 'loyal' && !k ? .92 : 1) * (.96 + h * .1) * (1 + up * (y - 1));
  return Math.round(Math.max(wage(p) * f, !k && p.age < 30 ? pay(p) : 0) / 100) * 100;
}
const lengths = p => { const from = p.c === G.me ? Math.max(1, seasonsLeft(p) + 1) : 1, L = []; for (let y = from; y <= longest(p); y++) L.push(y); return L; }; // seasons after this one
function noTalk(p) { // why a player will not discuss a contract now, or ''
  const g = going(p.id), mine = p.c === G.me; if (loan(p.id)) return `${p.n} is on loan. Contracts wait until the season ends.`; if (g) return g.c === G.me ? `${p.n} joins you when the season ends.` : `${p.n} has agreed to join ${club(g.c).name} when the season ends.`;
  if (G.cold.includes(p.id)) return `${p.n} has stopped talking until after the next match.`;
  if (!mine) return !canFree(p) ? `${p.n} cannot agree a free move now.` : ovr(p) > strength(G.me) + (p.pe === 'ambitious' ? 5 : 9) ? `${p.n} is not interested in joining a club of your level.` : squad(G.me).length - squad(G.me).filter(q => seasonsLeft(q) <= 0).length + freeIn() >= 30 ? 'Your squad for next season is full.' : freeIn() >= FREE_MAX ? `The board allows ${FREE_MAX} free signings a season, and you have made them.` : '';
  if (seasonsLeft(p) > 1) return `${p.n} is settled, with ${seasonsLeft(p)} seasons left after this one. Talk again when one is left.`;
  if (!lengths(p).length) return `At ${p.age}, ${p.n} signs for one season at a time. Talk again next season.`;
  if (p.want && p.mor < 70) return `${p.n} wants to leave and will not sign. Morale of 70 or more would change that.`;
  return p.mor < 35 ? `${p.n} is too unhappy to sign. Win some games, or have a word.` : '';
}
function agree(id, y, frac) { // returns 'ok' or a reason
  const p = G.P[id], no = noTalk(p), mine = p.c === G.me; if (no) return no; const w = Math.round(askPay(p, y, mine ? '' : 'free') * frac / 100) * 100, fee = mine ? 0 : freeFee(p);
  if (!lengths(p).includes(y)) return 'That length is not possible.'; if (me().money < fee) return 'You cannot afford the signing fee.';
  if (frac < 1 && Math.random() > (frac >= .9 ? .5 : .2) + (mine && p.pe === 'loyal' ? .2 : 0)) { G.cold.push(id); if (mine) p.mor = clamp(p.mor - 4, 5, 100); return `${p.n} turned that down and wants a break from the talks.`; }
  if (!mine) { me().money -= fee; G.pre.push({ id, c: G.me, w, y, f: fee }); news(`${p.n} will join from ${club(p.c).name} for free when the season ends.`, 'good'); return 'ok'; }
  p.ce = G.season + y; p.wg = w; p.want = 0; p.mor = clamp(p.mor + 8, 5, 100); G.talks = G.talks.filter(t => t.id !== id); G.listed = G.listed.filter(x => x !== id); news(`${p.n} signs a new contract until the end of season ${p.ce}.`, 'good'); return 'ok';
}
function suitor(p, reach = 99) { // the club that suits a free player best
  const L = G.clubs.filter(c => c.id !== G.me && c.id !== p.c && squad(c.id).length < 28).map(c => [Math.abs(strength(c.id) - ovr(p)), c]).filter(x => x[0] < reach).map(([d, c]) => [d + rnd(0, 4), c]).sort((a, b) => a[0] - b[0]); return L.length ? L[0][1].id : -1;
}
function contracts() { // after every league match
  G.pre = G.pre.filter(x => G.P[x.id] && G.P[x.id].c !== x.c); if (!openNow() || G.round >= rounds()) return;
  const last = Object.values(G.P).filter(p => p.c >= 0 && p.c !== G.me && p.ce <= G.season && !loan(p.id));
  if (G.ren !== G.season) { G.ren = G.season; for (const p of last) if (Math.random() < .85) p.ce = G.season + ri(Math.min(2, longest(p)), longest(p)); const L = ending(); if (L.length) news(`Other clubs can now talk to your players whose contracts end this season: ${L.map(p => p.n).join(', ')}.`, 'bad'); }
  const left = last.filter(p => p.ce <= G.season && !going(p.id) && !G.short.includes(p.id)); if (left.length && Math.random() < .5) { const p = pick(left), c = suitor(p, 8); if (c >= 0) G.pre.push({ id: p.id, c }); }
  for (const t of G.talks.filter(t => t.k === 'free' && G.round - t.r >= 3)) { const p = G.P[t.id]; G.talks = G.talks.filter(x => x !== t); if (p.pe === 'loyal' && !p.want) { news(`${p.n} turned ${club(t.c).name} down, but still has no new contract.`); continue; } G.pre.push({ id: p.id, c: t.c }); news(`${p.n} has agreed to join ${club(t.c).name} for free when the season ends.`, 'bad'); }
  for (const p of ending()) if (p.age < 34 && G.talks.filter(t => t.k === 'free').length < 2 && !G.talks.some(t => t.id === p.id) && Math.random() < 3.2 / rounds()) { const c = suitor(p, 8); if (c >= 0) G.talks.push({ id: p.id, k: 'free', c, r: G.round }); }
}
function contractsEnd(sum) { // the last day of the season, before the new one is set up
  sum.left = []; sum.joined = []; const S = G.season, move = (p, c, y, w, f) => { const from = p.c; Object.assign(p, { c, no: 0, want: 0, wg: w || 0, ce: S + y, pd: f || 0, sn: c === G.me ? S + 1 : 0 }); if (c === G.me) { p.mor = 70; sum.joined.push(p.n); } number(c); if (from === G.me) learn(p.id); if (from === G.me) sum.left.push(`${p.n} (${club(c).name})`); else if (c !== G.me && ovr(p) > strength(G.me) - 4) G.moves.unshift({ n: p.n, a: club(from).name, b: club(c).name, f: 0, r: G.round, s: S }); };
  for (const p of Object.values(G.P)) {
    if (p.c < 0 || p.ce > S) continue; const g = going(p.id);
    if (g) { move(p, g.c, g.y || signFor(p), g.w, g.f); continue; }
    if (p.c === G.me) { const c = suitor(p); if (c >= 0) move(p, c, signFor(p)); else { sum.left.push(p.n); delete G.P[p.id]; } continue; }
    const mates = squad(p.c), c = Math.random() < .3 && mates.length > 20 && mates.filter(q => q.pos === p.pos).length > ({ GK: 2, DF: 7, MF: 6, FW: 4 })[p.pos] ? suitor(p, 8) : -1;
    if (c >= 0) move(p, c, signFor(p)); else p.ce = S + ri(Math.min(2, longest(p)), longest(p));
  }
  G.pre = []; G.moves.length = Math.min(G.moves.length, 15);
}
/* ---------- loans: always until the end of the season. G.loans holds { id, o: owner, r: rating at the start, ap, g: at the start, b: matches without playing } ---------- */
const loan = id => G.loans.find(l => l.id === id), LOAN_IN = 4, LOAN_OUT = 6;
const loansIn = () => G.loans.filter(l => l.o !== G.me && G.P[l.id].c === G.me), loansOut = () => G.loans.filter(l => l.o === G.me);
const loansOpen = () => G.round < rounds() - 5;
const loanFee = p => Math.max(5000, Math.round(value(p) * .13 * (rounds() - G.round) / rounds() / 5000) * 5000);
function spare(c) { // young players a club can do without: outside its best eleven and its fourteen best
  const s = squad(c).sort((a, b) => ovr(b) - ovr(a)), xi = new Set(autoPick(s.map(p => ({ ...p, inj: 0, susp: 0, fit: 100 })), club(c).form).xi.filter(Boolean).map(p => p.id));
  return s.slice(14).filter(p => p.age <= 24 && !xi.has(p.id) && ok(p) && seasonsLeft(p) >= 1 && !loan(p.id) && !going(p.id));
}
const lendable = () => { const lv = strength(G.me); return !loansOpen() ? [] : G.clubs.filter(c => c.id !== G.me).flatMap(c => spare(c.id)).filter(p => ovr(p) > lv - 12 && ovr(p) <= lv + 2); };
const canBorrow = p => p.c >= 0 && p.c !== G.me && loansOpen() && ovr(p) > strength(G.me) - 12 && ovr(p) <= strength(G.me) + 2 && spare(p.c).includes(p);
function shift(p, c) { p.c = c; p.no = 0; p.bn = 0; p.pm = 0; number(c); G.market = G.market.filter(m => m.id !== p.id); }
function borrow(id) { // returns 'ok' or a reason
  const p = G.P[id], fee = loanFee(p); if (!canBorrow(p)) return `${club(p.c).name} will not lend ${p.n} now.`;
  if (loansIn().length >= LOAN_IN) return `${LOAN_IN} borrowed players is the limit.`; if (squad(G.me).length >= 30) return 'Your squad is full. 30 players is the limit.'; if (me().money < fee) return 'You cannot afford the loan fee.';
  const o = p.c; me().money -= fee; club(o).fund += fee; G.loans.push({ id, o, r: ovr(p), ap: p.ap, g: p.g, b: 0 }); p.wg = wage(p); shift(p, G.me); fill(o, club(o).base - 3); syncOrder(); news(`${p.n} joins on loan from ${club(o).name}.`, 'good'); return 'ok';
}
function noLoan(p) { // why one of your players cannot go out on loan now, or ''
  return !loansOpen() ? 'Loans are closed for the last five rounds.' : seasonsLeft(p) < 1 ? 'The contract ends this season. Sign a new one before a loan.' : p.inj ? 'Injured players cannot go on loan.' : loansOut().length >= LOAN_OUT ? `${LOAN_OUT} players out on loan is the limit.` : squad(G.me).length <= 16 ? 'You need at least 16 players.' : p.pos === 'GK' && squad(G.me).filter(q => q.pos === 'GK').length < 2 ? 'You need another goalkeeper first.' : '';
}
function starts(p, c) { return squad(c).filter(q => q.pos === p.pos && q.id !== p.id && ovr(q) >= ovr(p)).length < FORMS[club(c).form].filter(f => f[0] === p.pos).length; }
function takers(p) { // up to four clubs: the best levels where the player should start, then one where they would have to fight for it
  const L = G.clubs.filter(c => c.id !== G.me && squad(c.id).length < 29).map(c => ({ c: c.id, s: strength(c.id) })).filter(x => x.s <= strength(G.me) + 1 && ovr(p) >= x.s - 11 && ovr(p) <= x.s + 8).map(x => ({ ...x, st: starts(p, x.c) })).sort((a, b) => b.s - a.s);
  const yes = L.filter(x => x.st).slice(0, 3), no = L.filter(x => !x.st).slice(-1); return [...yes, ...no];
}
function lend(id, c) { // returns 'ok' or a reason
  const p = G.P[id], no = noLoan(p); if (no) return no; if (!takers(p).some(x => x.c === c)) return `${club(c).name} have changed their mind.`;
  G.loans.push({ id, o: G.me, r: ovr(p), ap: p.ap, g: p.g, b: 0 }); shift(p, c); p.mor = clamp(p.mor + 5, 5, 100); tidy(); syncOrder(); news(`${p.n} joins ${club(c).name} on loan.`); return 'ok';
}
function endLoan(id) { // call your player back, or send a borrowed one home
  const l = loan(id), p = G.P[id], was = p.c; if (l.o === G.me && squad(G.me).length >= 30) return 'Your squad is full. 30 players is the limit.'; if (was === G.me && squad(G.me).length <= 16) return 'You need at least 16 players.'; if (was === G.me && p.pos === 'GK' && squad(G.me).filter(q => q.pos === 'GK').length < 2) return 'You need another goalkeeper first.';
  G.loans = G.loans.filter(x => x !== l); if (was === G.me) { p.wg = 0; learn(id); } shift(p, l.o); if (was !== G.me) fill(was, club(was).base - 3); tidy(); syncOrder(); news(l.o === G.me ? `${p.n} is back from ${club(was).name}.` : `${p.n} goes back to ${club(l.o).name}.`); return 'ok';
}
function loansWeek() { for (const l of loansOut()) { const p = G.P[l.id]; l.b = p.pl ? 0 : ok(p) ? l.b + 1 : l.b; if (l.b === 5) news(`${p.n} has not played for five matches at ${club(p.c).name}. You can call them back.`, 'bad'); } }
const loanLine = l => { const p = G.P[l.id], d = ovr(p) - l.r; return `${p.ap - l.ap} played${p.g > l.g ? `, ${p.g - l.g} scored` : ''}${d ? `, rating ${d > 0 ? 'up' : 'down'} ${Math.abs(d)}` : ''}`; };
function loansEnd(sum) { sum.back = []; for (const l of G.loans) { const p = G.P[l.id]; if (l.o === G.me) sum.back.push(`${p.n} (${loanLine(l)})`); if (p.c === G.me) { p.wg = 0; learn(l.id); } shift(p, l.o); } G.loans = []; }

/* ---------- scouting: G.kn = players with a report, newest first. G.sj = what each busy scout is doing, t matches to go ---------- */
const scoutsOf = c => c.sco || 2, SCOUT_MAX = 4, freeScouts = () => scoutsOf(me()) - G.sj.length;
const learn = (...ids) => { G.kn = [...new Set([...ids, ...G.kn])].filter(i => G.P[i]).slice(0, 120); };
let metKey = '', metSet = null;
function metNow() { // clubs you have played this season, and the next one, whose report is on your desk
  const f = nextFix(), key = [G.cid, G.lg, G.season, G.round, G.me, f && f.h, f && f.a, f && f.k].join(); if (key === metKey) return metSet; const S = new Set(), add = (h, a) => { if (h === G.me) S.add(a); else if (a === G.me) S.add(h); };
  for (const x of G.fix) if (x.hs !== undefined) add(x.h, x.a); for (const c of G.cups) for (const x of c.f) if (x[3] !== undefined) add(x[1], x[2]); if (f) add(f.h, f.a); metKey = key; return metSet = S;
}
/* 2: everything, 1: the real rating but not how far they can go, 0: a range */
const know = p => p.c === G.me || loan(p.id) || G.kn.includes(p.id) ? 2 : p.c >= 0 && (metNow().has(p.c) || G.met.includes(p.c)) ? 1 : 0;
function span(p) { const o = ovr(p), h = Math.abs(Math.sin(p.id * 31.417 + G.season * 7.7) * 15731.743) % 1, lo = Math.min(o - Math.floor(h * 7), 93); return [lo, lo + 6]; } // always holds the real rating, never says where
const ratingShown = p => know(p) ? ovr(p) : span(p)[0] + 3; // for sorting lists without giving the answer away
const growth = p => p.pot - ovr(p) > 9 ? 3 : p.pot - ovr(p) > 4 ? 2 : p.pot > ovr(p) ? 1 : 0;
const watching = id => G.sj.find(j => j.id === id);
function watch(id) { // returns 'ok' or a reason
  if (G.kn.includes(id)) return 'You already have a report.'; if (watching(id)) return 'A scout is already watching them.'; if (freeScouts() < 1) return 'All your scouts are busy.'; G.sj.push({ id, t: 2 }); return 'ok';
}
const HUNT = { now: ['Best now', 'the best players who might join you'], young: ['Young talent', 'players aged 21 or under who can improve'], cheap: ['In budget', 'good players you can afford'] };
function hunt(pos, w) { if (freeScouts() < 1) return 'All your scouts are busy.'; G.sj.push({ pos, w, t: 3 }); return 'ok'; }
function finds(pos, w) { // three players who fit, not always the top three
  const lv = strength(G.me), L = Object.values(G.P).filter(p => p.c >= 0 && p.c !== G.me && (pos === 'all' || p.pos === pos) && !G.kn.includes(p.id) && !watching(p.id) && !going(p.id) && !loan(p.id) && ovr(p) <= lv + (p.pe === 'ambitious' ? 5 : 9) && (w === 'young' ? p.age <= 21 && ovr(p) > lv - 16 && growth(p) > 1 : ovr(p) > lv - 10) && (w !== 'cheap' || deal(p.id).price <= me().money));
  return L.map(p => [w === 'young' ? p.pot : ovr(p) + (w === 'now' ? 0 : p.age < 28 ? 2 : 0), p]).sort((a, b) => b[0] - a[0]).slice(0, 9).sort(() => Math.random() - .5).slice(0, 3).map(x => x[1]);
}
function scoutsWeek() {
  for (const j of G.sj) j.t--; const done = G.sj.filter(j => j.t <= 0); G.sj = G.sj.filter(j => j.t > 0);
  for (const j of done) {
    if (j.id) { const p = G.P[j.id]; if (!p || p.c === G.me) continue; learn(p.id); G.nr++; news(`Scout report: ${p.n}, ${p.pos}, rated ${ovr(p)}. ${GROW[growth(p)]}.`, 'good'); continue; }
    const L = finds(j.pos, j.w); if (!L.length) { news('Your scout came back without finding anyone who fits.'); continue; } learn(...L.map(p => p.id)); G.nr += L.length; news(`Your scout recommends ${L.map(p => `${p.n} (${p.pos}, ${ovr(p)})`).join(', ')}.`, 'good');
  }
}
const GROW = ['At their peak', 'Close to their peak', 'Plenty of room to grow', 'Could be outstanding'], GROW2 = ['at peak', 'near peak', 'can improve', 'big talent'];
const scoutCost = (c = me()) => Math.round((c.div ? 250000 : 1e6) * (scoutsOf(c) - 1) * (G.lg ? Math.max(1, c.cap / 30000) : 1) / 10000) * 10000;
function hire() { const c = me(), n = scoutCost(); if (scoutsOf(c) >= SCOUT_MAX || c.money < n) return false; c.money -= n; c.sco = scoutsOf(c) + 1; return true; }

/* ---------- individual training: G.ind = { player: [skill or 'rest', what it was when they began] }. Coaches: club.co = { GK, DF, MF, FW }, 0 to 3 ---------- */
const SKILLS = { ref: 'Goalkeeping', pac: 'Pace', sho: 'Shooting', pas: 'Passing', dri: 'Dribbling', def: 'Defending', phy: 'Strength', rest: 'Extra rest' };
const COACH = { GK: ['Goalkeeping coach', 'goalkeepers'], DF: ['Defence coach', 'defenders'], MF: ['Midfield coach', 'midfielders'], FW: ['Attack coach', 'forwards'] }, COACH_MAX = 3;
const coachLv = (pos, c = me()) => c && c.co && c.co[pos] || 0, coachSum = c => c.co ? Object.values(c.co).reduce((a, b) => a + b, 0) : 0;
const coachCost = (pos, c = me()) => Math.round((c.div ? 200000 : 600000) * 2 ** coachLv(pos, c) * (G.lg ? Math.max(1, c.cap / 30000) : 1) / 10000) * 10000;
function hireCoach(pos) { const c = me(), n = coachCost(pos); if (coachLv(pos) >= COACH_MAX || c.money < n) return false; c.money -= n; c.co = { ...c.co, [pos]: coachLv(pos) + 1 }; return true; }
const ownWork = id => G.ind[id] && G.P[id] && G.P[id].c === G.me ? G.ind[id][0] : ''; // nothing while they are out on loan
const easy = (p, k) => clamp(1 - (p[k] - ovr(p)) / 20, .15, 1); // a skill far above the rest of their game is slow to raise
const canGrow = p => p.age < 28 && ovr(p) < p.pot;
const skillsFor = p => p.pos === 'GK' ? ['ref', 'pas', 'phy', 'pac'] : ['pac', 'sho', 'pas', 'dri', 'def', 'phy'];
const drill = (id, k) => { if (k === 'team') delete G.ind[id]; else G.ind[id] = [k, k === 'rest' ? 0 : G.P[id][k]]; };
const bestSkill = p => Object.entries(WEIGHTS[p.pos]).map(([k, w]) => [w * easy(p, k), k]).sort((a, b) => b[0] - a[0])[0][1];
function coachesPick() { let n = 0; for (const p of squad(G.me)) if (!G.ind[p.id] && canGrow(p)) { drill(p.id, bestSkill(p)); n++; } return n; }

function endingNews() { const L = ending(); if (L.length) news(`${L.length} ${L.length > 1 ? 'contracts end' : 'contract ends'} this season. See Contracts on the Squad page.`); }

/* ---------- cups: one for the country, and two for Europe ---------- */
const HOME_CUP = { eng: ['FA Cup', 'Wembley Stadium'], esp: ['Copa del Rey', 'Neutral ground'], ita: ['Coppa Italia', 'Stadio Olimpico'], ger: ['DFB-Pokal', 'Olympiastadion'], fra: ['Coupe de France', 'Stade de France'] };
const cupName = c => c.k === 'cl' ? 'Champions League' : c.k === 'el' ? 'Europa League' : (HOME_CUP[G.lg] || ['League Cup'])[0];
const KO = ['Final', 'Semi-finals', 'Quarter-finals', 'Round of 16', 'Round of 32'], EUS = ['Quarter-final, first leg', 'Quarter-final, second leg', 'Semi-final, first leg', 'Semi-final, second leg', 'Final'];
const stageName = (c, st) => c.k !== 'dom' ? st < 6 ? `Matchday ${st + 1}` : EUS[st - 6] : st === 0 && c.pre ? 'First round' : KO[c.n - 1 - st];
/* Clubs abroad are built from the real squads whenever they are needed, always the same way, so a career does not have to store them.
   Their ids start at 1000 and their players' ids at a million. */
const LGS = Object.keys(LEAGUES), ABROAD = {};
const rowOf = id => { const li = Math.floor(id / 100) - 10, L = LEAGUES[LGS[li]], a = L.t[0].split('\n'), i = id % 100; return { lg: LGS[li], n: L.n, f: a[i].split('|') }; };
function foreign(id) {
  if (ABROAD[id]) return ABROAD[id];
  const { lg, n, f } = rowOf(id), [name, sh, c1, c2, pat, ground, cap, r] = f, base = +r, old = G, luck = Math.random; let s = id * 7919;
  const k = { id, name, sh, c1, c2, pat, ground, base, cap: Math.round(cap * 1000), div: 0, form: '4-3-3', tac: null, land: n };
  try {
    Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    G = { lg, nid: id * 1000, P: {}, clubs: [k], me: -1 }; const real = (SQUADS[lg] || {})[name], seen = new Set();
    if (real) for (const p of real.split(';').map(l => mkReal(l, 0, base))) { if (seen.has(p.no)) p.no = 0; seen.add(p.no); }
    fill(0, base - 1, true); k.form = pick(Object.keys(FORMS)); k.way = pick(Object.keys(WAYS)); k.tac = fullTac(WAYS[k.way][1]); const P = G.P; for (const p of Object.values(P)) { p.c = id; p.fit = 96; }
    return ABROAD[id] = { club: k, P };
  } finally { Math.random = luck; G = old; }
}
/* who plays in Europe: the top four of each country in the Champions League, the next three and the cup winners in the Europa League */
function cupPlaces(order) {
  if (!G.lg) return null; const W = k => (G.cups.find(c => c.k === k) || {}).w, cl = order.slice(0, 4), el = [], cw = W('dom');
  for (const k of ['cl', 'el']) { const w = W(k); if (w !== undefined && w < 1000 && !cl.includes(w) && cl.length < 5) cl.push(w); } // the holders defend their place, or step up
  if (cw !== undefined && !cl.includes(cw)) el.push(cw);
  for (const i of order) if (el.length < 4 && !cl.includes(i) && !el.includes(i)) el.push(i);
  return { cl, el };
}
function dates(frac, from, R, used) { // league rounds that each stage is played before, never two in one gap
  return frac.map(x => { if (x === 1) return R; const s = Math.round(from + x * (R - from)); for (let d = 0; d < R; d++) for (const v of [s + d, s - d]) if (v > from && v < R && !used.has(v)) { used.add(v); return v; } return R; }).sort((a, b) => a - b).map(v => Math.round(v / R * 1000) / 1000);
}
function startCups(at, places) { // at: how far into the season we are, 0 to 1
  const R = Math.min(rounds(0), rounds(1)), from = Math.ceil(at * R), left = R - from, used = new Set(); G.cups = []; G.cs = G.cs || {};
  const shuffle = L => { L = [...L]; for (let i = L.length - 1; i > 0; i--) { const j = ri(0, i); [L[i], L[j]] = [L[j], L[i]]; } return L; };
  if (G.lg && left >= 24) {
    const q = places || cupPlaces(G.clubs.filter(c => !c.div).map(c => [c.id, strength(c.id)]).sort((a, b) => b[1] - a[1]).map(x => x[0]));
    const all = LGS.map((lg, li) => lg === G.lg ? [] : LEAGUES[lg].t[0].split('\n').map((l, i) => [1000 + li * 100 + i, +l.split('|')[7] + (places ? rnd(-3.5, 3.5) : 0)]).sort((a, b) => b[1] - a[1])), sl = dates([.08, .16, .25, .33, .42, .5, .66, .71, .82, .87, 1], from, R, used);
    for (const [k, a, b] of [['cl', 0, 4], ['el', 4, 8]]) { let L = all.flatMap(x => x.slice(a, b)).sort((x, y) => y[1] - x[1]); L = [...q[k], ...L.slice(0, 20 - q[k].length).map(x => x[0])]; G.cups.push({ k, n: 11, st: 0, sl, on: L, f: phase(L, shuffle) }); }
  }
  if (left >= 10) {
    const L = G.clubs.filter(c => !RESERVES.includes(c.name)).map(c => [c.id, strength(c.id)]).sort((a, b) => b[1] - a[1]).map(x => x[0]), S = 2 ** Math.floor(Math.log2(L.length)), pre = L.length > S ? 1 : 0, n = Math.log2(S) + pre;
    const c = { k: 'dom', n, pre, st: 0, sl: dates([.06, .21, .45, .6, .79, 1].slice(-n), from, R, used), on: L, f: [] }; pairUp(c, shuffle(pre ? L.slice(-2 * (L.length - S)) : L)); G.cups.unshift(c);
  }
}
function phase(L, shuffle) { // six matchdays: nobody meets their own country or the same club twice, three at home and three away
  const land = i => i < 1000 ? -1 : Math.floor(i / 100);
  for (let go = 0; go < 400; go++) {
    const met = new Set(), F = []; let bad = false;
    for (let r = 0; r < 6 && !bad; r++) { let ok = false;
      for (let t = 0; t < 60 && !ok; t++) { const X = shuffle(L), M1 = []; while (X.length) { const a = X.pop(), j = X.findIndex(b => land(b) !== land(a) && !met.has(a + ':' + b)); if (j < 0) break; M1.push([a, X.splice(j, 1)[0]]); } if (M1.length * 2 === L.length) { ok = true; for (const [a, b] of M1) { met.add(a + ':' + b).add(b + ':' + a); F.push([r, a, b]); } } }
      bad = !ok; }
    if (bad) continue;
    const free = new Set(F); // walk round the matches in circles, so everyone hosts as often as they travel
    for (const f0 of F) { let f = f0, a = f0[1]; while (f && free.has(f)) { free.delete(f); if (f[1] !== a) { f[2] = f[1]; f[1] = a; } a = f[2]; f = [...free].find(x => x[1] === a || x[2] === a); } }
    return F;
  }
  return [];
}
const pairUp = (c, L) => { for (let i = 0; i + 1 < L.length; i += 2) c.f.push([c.st, L[i], L[i + 1]]); }; // a tie: stage, home, away, goals, goals, then penalties and extra time
const legOne = (c, f) => c.k !== 'dom' && (f[0] === 7 || f[0] === 9) ? c.f.find(x => x[0] === f[0] - 1 && x[1] === f[2] && x[2] === f[1]) : null;
const decider = (c, st) => c.k === 'dom' || st === 7 || st >= 9;
function through(c, f) { const l = legOne(c, f), d = f[3] - f[4] + (l ? l[4] - l[3] : 0) || (f[5] || 0) - (f[6] || 0); return d > 0 ? f[1] : f[2]; }
function phaseTable(c) {
  const T = {}; for (const i of new Set(c.f.filter(f => f[0] < 6).flatMap(f => [f[1], f[2]]))) T[i] = { id: +i, p: 0, gf: 0, ga: 0, pts: 0 };
  for (const f of c.f) if (f[0] < 6 && f[3] !== undefined) for (const [i, x, y] of [[f[1], f[3], f[4]], [f[2], f[4], f[3]]]) { const t = T[i]; t.p++; t.gf += x; t.ga += y; t.pts += x > y ? 3 : x === y ? 1 : 0; }
  return Object.values(T).sort((a, b) => b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf || a.id - b.id);
}
const slot = (c, st) => Math.ceil(c.sl[st] * rounds() - .03), due = c => c.w === undefined && slot(c, c.st) <= G.round;
const mineIn = (c, f) => f[1] === G.me || f[2] === G.me;
function cupTie() { // your next cup match, if it comes before the next league round
  if (G.me < 0) return null;
  for (const c of [...G.cups].sort((a, b) => a.sl[a.st] - b.sl[b.st])) { if (!due(c)) continue; const f = c.f.find(f => f[0] === c.st && f[3] === undefined && mineIn(c, f)); if (f) return tieOf(c, f); }
  return null;
}
function tieOf(c, f) { const l = legOne(c, f); return { k: c.k, st: f[0], r: G.round, h: f[1], a: f[2], nt: f[0] === c.n - 1 ? 1 : 0, ko: decider(c, f[0]) ? { agg: l ? [l[4], l[3]] : [0, 0] } : null, two: !!l }; }
function luckOf(x) { let n = 0, p = Math.exp(-x), s = p, u = Math.random(); while (u > s && n < 9) { n++; p *= x / n; s += p; } return n; }
function quickTie(c, f) { // a cup tie you are not in: a result from the two squads, without playing it out
  const [, h, a] = f, t = tieOf(c, f), d = strength(h) - strength(a), x = 1.27 * Math.exp(d * .053 + (t.nt ? 0 : .07)), y = 1.27 * Math.exp(-d * .053 - (t.nt ? 0 : .07)); f[3] = luckOf(x); f[4] = luckOf(y);
  if (t.ko && f[3] + t.ko.agg[0] === f[4] + t.ko.agg[1]) { f[7] = 1; f[3] += luckOf(x / 3.5); f[4] += luckOf(y / 3.5); if (f[3] + t.ko.agg[0] === f[4] + t.ko.agg[1]) { const p = pick([[4, 3], [5, 4], [4, 2], [3, 2], [5, 3]]); [f[5], f[6]] = Math.random() < .5 ? p : [p[1], p[0]]; } }
  for (const i of [h, a]) if (i < 1000) for (const p of autoPick(squad(i), club(i).form).xi) if (p) p.fit = Math.max(50, p.fit - 9); // midweek legs cost the others too
}
function cups() { // play every cup stage that is due, apart from your own ties, and make the next draw
  for (let go = 0; go < 40; go++) {
    const c = G.cups.find(c => due(c) && !c.f.some(f => f[0] === c.st && f[3] === undefined && mineIn(c, f))); if (!c) return;
    const T = c.f.filter(f => f[0] === c.st); for (const f of T) if (f[3] === undefined) quickTie(c, f); advance(c, T);
  }
}
function advance(c, T) {
  const was = c.on.includes(G.me), st = c.st, W = decider(c, st) ? T.map(f => through(c, f)) : [];
  if (st === c.n - 1) { c.w = W[0]; c.on = [c.w]; if (c.w !== G.me) news(`${club(c.w).name} win the ${cupName(c)}.`); return; }
  c.st++;
  if (c.k === 'dom') { const out = T.map(f => f[1] + f[2] - through(c, f)); c.on = c.on.filter(i => !out.includes(i)); pairUp(c, c.on.map(i => [Math.random(), i]).sort((a, b) => a[0] - b[0]).map(x => x[1])); }
  else if (st < 5) return;
  else if (st === 5) { c.on = phaseTable(c).slice(0, 8).map(t => t.id); legs(c, [[0, 7], [3, 4], [1, 6], [2, 5]].map(([a, b]) => [c.on[b], c.on[a]])); } // the higher side is at home second
  else if (st === 7) { c.on = W; legs(c, [[W[0], W[1]], [W[2], W[3]]]); }
  else if (st === 9) { c.on = W; pairUp(c, W); }
  else return;
  if (!was) return; const f = c.f.find(f => f[0] === c.st && mineIn(c, f));
  if (f) news(`${cupName(c)}: you ${f[0] === c.n - 1 ? 'are in the final against' : f[1] === G.me ? 'are at home to' : 'travel to'} ${club(f[1] + f[2] - G.me).name}${f[0] === c.n - 1 ? '' : ` in the ${stageName(c, f[0]).toLowerCase()}`}.`, 'good');
  else if (st === 5) news(`${cupName(c)}: you finish ${ord(phaseTable(c).findIndex(t => t.id === G.me) + 1)} and go out. Only the top eight go on.`, 'bad');
}
const legs = (c, L) => { for (const [h, a] of L) c.f.push([c.st, h, a]); for (const [h, a] of L) c.f.push([c.st + 1, a, h]); };
/* what a run is worth, before the size of the club's division is taken into account */
const CUP_PAY = { dom: n => 2.4e6 / 2 ** n, cl: st => st < 6 ? 6e5 : [0, 2e6, 0, 3e6, 6e6][st - 6], el: st => st < 6 ? 2.4e5 : [0, 8e5, 0, 1.2e6, 2.5e6][st - 6] };
function playCup(f, m) { // everything that happens after your cup match
  const c = G.cups.find(c => c.k === f.k), row = c.f.find(x => x[0] === f.st && x[1] === f.h && x[2] === f.a), s = f.h === G.me ? 0 : 1, d = m.score[s] - m.score[1 - s], opp = s ? f.h : f.a, gap = strength(G.me) - strength(opp), ct = chairT();
  row[3] = m.score[0]; row[4] = m.score[1]; if (m.pens) { row[5] = m.pens[0]; row[6] = m.pens[1]; } if (m.half > 2) row[7] = 1;
  for (const p of squad(G.me)) { if (p.inj) p.inj--; if (p.susp) p.susp--; }
  for (const a of m.all()) { const p = a.p; if (p.id >= 1e6) continue;
    moodAfter(p, a.s === s ? d : -d, a.rt); p.fit = Math.min(100, Math.round(a.en + 13)); if (a.red) p.susp = a.yel ? 1 : 2; if (a.inj) p.inj = a.inj; if (a.s !== s) continue;
    const t = G.cs[p.id] = G.cs[p.id] || [0, 0, 0]; t[0]++; t[1] += a.g; t[2] += a.as;
    if (a.inj) news(`${p.n} is injured and out for ${count2(p.inj)}.`, 'bad'); else if (a.red) news(`${p.n} is suspended for ${count2(p.susp)}.`, 'bad'); }
  let pay = f.h === G.me ? gateNow()[0] : f.nt ? gateNow()[0] / 2 : 0; const dec = !!f.ko, won = dec ? through(c, row) === G.me : d > 0, last1 = f.st === c.n - 1, k = me().div ? .5 : 1;
  if (won) pay += (c.k === 'dom' ? CUP_PAY.dom(c.n - 1 - f.st) : CUP_PAY[c.k](f.st)) * k; else if (!dec && d === 0) pay += CUP_PAY[c.k](Math.min(f.st, 5)) / 3;
  pay = Math.round(pay / 5000) * 5000; me().money += pay; G.lr = [m.score[s], m.score[1 - s], pay];
  G.board = clamp(G.board + (won ? (last1 ? 15 : 2) * ct.win : d < 0 || dec ? -(gap > 3 ? 4 : 1) * ct.lose : 0), 1, 100); G.rep = clamp(G.rep + (won ? (last1 ? (c.k === 'cl' ? 9 : c.k === 'el' ? 6 : 4) : gap < 0 ? .8 : .3) : dec ? (gap > 0 ? -.5 : 0) : 0), 1, 99);
  if (won && last1) news(`You have won the ${cupName(c)}.`, 'good'); else if (dec && !won) news(`${club(opp).name} knock you out of the ${cupName(c)}${last1 ? ' in the final' : ''}.`, 'bad');
  if (dec && !won) c.out = f.st; cups(); syncOrder();
}
const count2 = n => `${n} ${n > 1 ? 'matches' : 'match'}`;
const cupRun = () => { const c = G.cups.find(c => c.k === 'dom'); return !c ? 0 : c.w === G.me ? c.n + 1 : Math.max(0, ...c.f.filter(f => mineIn(c, f)).map(f => f[0] + 1)); };
function cupNews() { const L = G.cups.filter(c => c.k !== 'dom' && c.on.includes(G.me)).map(c => cupName(c)); if (L.length) news(`You are in the ${L.join(' and the ')}.`, 'good'); }

/* ---------- bring older saves up to date ---------- */
function migrate(g) {
  if (!g) return g; for (const p of Object.values(g.P)) { if (!TRAITS[p.pe]) p.pe = pick(TK); for (const k of ['tk', 'bn', 'pm', 'want', 'rl', 'pd', 'sn']) p[k] = p[k] || 0; p.st = p.st || ''; }
  // market entries marked ap came from opening a profile, which no longer lists anyone
  for (const c of g.clubs) { c.ch = c.ch || newChair(); if (c.fund === undefined) c.fund = fundFor(c); } g.short = g.short || []; g.cold = g.cold || []; g.market = g.market.filter(m => !m.ap);
  g.jobs = g.jobs || []; g.talks = g.talks || []; g.moves = g.moves || []; g.abroad = g.abroad || [];
  g.plans = g.plans || [null, null, null];
  const old = G; G = g; for (const c of g.clubs) if (c.id === g.me) { c.roles = c.roles || oldRoles(c.tac); c.tac = fullTac(c.tac); c.sets = c.sets || {}; c.mark = c.mark || 0; } else if (!WAYS[c.way]) setWay(c.id); else c.tac = fullTac(c.tac);
  g.cs = g.cs || {}; if (!g.cups) { startCups(g.me < 0 ? 0 : g.round / rounds()); if (g.me >= 0 && g.cups.length) news(`New this season: ${g.cups.map(cupName).join(', ')}. See Cups on the League page.`, 'good'); }
  if (!g.ind) { g.ind = {}; if (g.me >= 0) news('New: individual training and coaches. See Training on the Squad page.', 'good'); }
  g.loans = (g.loans || []).filter(l => g.P[l.id]);
  if (!g.kn) { g.kn = [...g.short]; g.sj = []; g.met = []; g.nr = 0; if (g.me >= 0) news('New: scouts. Players you have not seen show a rating range until a scout watches them. See Scouts on the Transfers page.', 'good'); }
  if (!g.pre) { // careers from before contracts: nobody is lost at the end of a season that is already well under way
    g.pre = []; g.ren = 0; const late = g.me >= 0 && g.round >= rounds() / 2; for (const p of Object.values(g.P)) { p.ce = term(p) + (late && term(p) === g.season ? 1 : 0); p.wg = p.c === g.me ? wage(p) : 0; }
    if (late) g.ren = g.season; if (g.me >= 0) news('New: players now have contracts that run out. See Contracts on the Squad page.', 'good');
  }
  if (g.me >= 0) { if (g.rep === undefined) g.rep = repNeed(strength(g.me)); for (const h of g.hist) { h.cn = h.cn || club(h.club).name; h.dn = h.dn || divs()[h.div]; } if (!g.obj) { const e = g.exp; setObjectives(); g.exp = e; } tidy(); for (const m of g.market) if (m.c < 0 && !m.price) m.price = signFee(g.P[m.id]); } G = old; return g;
}
