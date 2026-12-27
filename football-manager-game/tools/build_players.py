"""Builds players.json (real squads) from downloaded data. Usage: build_players.py DATA_DIR
DATA_DIR/top.csv      huggingface.co/datasets/minmaxxxer/transfermarkt-player-market-values-2026-11 (CC BY 4.0)
DATA_DIR/players.csv  huggingface.co/datasets/ngeorgea/transfermarkt-player-scores (CC0)
DATA_DIR/wiki.json    from tools/fetch_squads.py, English Wikipedia (CC BY-SA 4.0): {club: [[name, "GK|DF|MF|FW", shirt number, birth year or 0], ...]} for the second divisions
Ratings are this game's own estimate, worked out from market value and age."""
import csv, json, math, os, re, sys, unicodedata, collections
D = sys.argv[1]; HERE = os.path.dirname(os.path.abspath(__file__)) + '/../'
STYLE = {'Goalkeeper': 'GK', 'Centre-Back': 'CB', 'Left-Back': 'LB', 'Right-Back': 'RB', 'Defensive Midfield': 'DM', 'Central Midfield': 'CM', 'Attacking Midfield': 'AM',
         'Left Midfield': 'LM', 'Right Midfield': 'RM', 'Left Winger': 'LW', 'Right Winger': 'RW', 'Second Striker': 'ST', 'Centre-Forward': 'ST'}
GROUP = dict(GK='GK', CB='DF', LB='DF', RB='DF', DM='MF', CM='MF', AM='MF', LM='MF', RM='MF', LW='FW', RW='FW', ST='FW')
WANT = {'DF': dict(CB=4, LB=2, RB=2), 'MF': dict(CM=3, DM=2, AM=1), 'FW': dict(ST=3, LW=1, RW=1)}
def settle(rows):  # the source only says defender, midfielder or forward for some: they take the places their squad is shortest of
    have = collections.Counter(r[1] for r in rows)
    out = []
    for r in rows:
        if r[1][0] == '?':
            w = WANT[r[1][1:]]; st = min(w, key=lambda k: have[k] / w[k]); have[st] += 1; r = (r[0], st, *r[2:])
        out.append(r)
    return out
TOP = {  # our name: source name, where they differ by more than FC/AC and the like
 'Brighton': 'Brighton & Hove Albion', 'Bournemouth': 'AFC Bournemouth', 'Atlético Madrid': 'Atlético de Madrid', 'Athletic Club': 'Athletic Bilbao', 'Real Betis': 'Real Betis Balompié',
 'Celta Vigo': 'Celta de Vigo', 'Espanyol': 'RCD Espanyol Barcelona', 'Osasuna': 'CA Osasuna', 'Alavés': 'Deportivo Alavés', 'Deportivo La Coruña': 'Deportivo A Coruña', 'Inter': 'Inter Milan',
 'Bologna': 'Bologna FC 1909', 'Como': 'Como 1907', 'Parma': 'Parma Calcio 1913', 'Bayern Munich': 'FC Bayern Munich', 'Bayer Leverkusen': 'Bayer 04 Leverkusen', 'Hoffenheim': 'TSG 1899 Hoffenheim',
 'Mainz 05': '1.FSV Mainz 05', 'Mönchengladbach': 'Borussia Mönchengladbach', 'Union Berlin': '1.FC Union Berlin', 'Werder Bremen': 'SV Werder Bremen', '1. FC Köln': '1.FC Köln', 'Schalke 04': 'FC Schalke 04',
 'SV Elversberg': 'SV 07 Elversberg', 'SC Paderborn': 'SC Paderborn 07', 'Marseille': 'Olympique Marseille', 'Lyon': 'Olympique Lyon', 'Strasbourg': 'RC Strasbourg Alsace', 'Rennes': 'Stade Rennais FC', 'Brest': 'Stade Brestois 29'}
SECOND = {'West Ham United': 'West Ham United', 'Wolverhampton Wanderers': 'Wolverhampton Wanderers', 'Burnley': 'Burnley FC', 'Girona': 'Girona FC', 'Mallorca': 'RCD Mallorca', 'Real Oviedo': 'Real Oviedo',
 'Hellas Verona': 'Hellas Verona', 'Cremonese': 'US Cremonese', 'Pisa': 'Pisa Sporting Club', 'VfL Wolfsburg': 'VfL Wolfsburg', 'FC St. Pauli': 'FC St. Pauli', '1. FC Heidenheim': '1. Fußballclub Heidenheim 1846', 'Nantes': 'FC Nantes', 'Metz': 'FC Metz'}
fold = lambda s: re.sub(r'[^a-z ]', '', unicodedata.normalize('NFKD', s.replace('ø', 'o').replace('ł', 'l').replace('ı', 'i')).encode('ascii', 'ignore').decode().lower()).strip()

def age_factor(a): return 1.3 if a < 24 else 1.1 if a < 29 else .85 if a < 31 else .55 if a < 33 else .28
def rating(mv, age, st):
    r = 40 + math.log(max(mv, 60000) / (20000 * age_factor(age))) / .165   # the inverse of value() in game.js
    if st == 'GK': r += 2.5                                                 # the market pays less for keepers
    now = r - max(0, 22 - age) * 1.1                                        # teenagers are priced on promise
    return min(94, max(48, round(now))), min(96, max(48, round(r + max(0, 24 - age) * .9)))

js = open(HERE + 'clubs.js', encoding='utf8').read(); leagues = {}
for m in re.finditer(r"^  (\w+): \{ n:.*?`(.*?)`,\s*`(.*?)`\]", js, re.S | re.M):
    leagues[m[1]] = [[(l.split('|')[0], int(l.split('|')[7])) for l in m[i].strip().split('\n')] for i in (2, 3)]
top = list(csv.DictReader(open(D + '/top.csv', encoding='utf8'))); allp = list(csv.DictReader(open(D + '/players.csv', encoding='utf8')))
bysrc = collections.defaultdict(list)
for r in top: bysrc[r['club']].append(r)
strip = lambda s: re.sub(r'\b(fc|cf|afc|ac|as|ss|ssc|us|ud|cd|cfc|bc|aj|estac|es|losc|ogc|rc|sco|calcio|acf)\b', '', fold(s)).strip()
norm = {strip(c): c for c in bysrc}; topids = {r['player_id'] for r in top}; wiki = json.load(open(D + '/wiki.json')) if os.path.exists(D + '/wiki.json') else {}
byname = collections.defaultdict(list)
for r in allp:
    if int(r['last_season'] or 0) >= 2023: byname[fold(r['name'])].append(r)
def tidy(n): return re.sub(r'[<>&"]', '', n).replace('|', ' ').replace(';', ' ').replace('`', "'").strip()
def choose(rows, n=25):  # strongest squad of n that still has three keepers
    rows.sort(key=lambda r: -r[3]); g = [r for r in rows if r[1] == 'GK'][:3]; return g + [r for r in rows if r[1] != 'GK'][:n - len(g)]
out, report = {}, []
for lg, (d1, d2) in leagues.items():
    out[lg] = {}
    for name, base in d1:
        src = TOP.get(name) or norm.get(strip(name)); assert src in bysrc, name
        rows = []
        for r in bysrc[src]:
            if not r['position']: continue
            st = STYLE[r['position']]; age = int(r['age']); now, pot = rating(float(r['market_value_eur'] or 100000), age, st)
            rows.append((tidy(r['name']), st, age, now, pot, int(float(r['shirt_number'] or 0))))
        out[lg][name] = choose(rows); report.append((lg, 1, name, len(rows)))
    for name, base in d2:
        rows = []
        if name in wiki:
            for n, pos, no, born in wiki[name]:
                if not 1983 <= born <= 2011: born = 0   # the link led to a namesake
                if (fold(n), pos) in {(fold(q[0]), GROUP[q[1]]) for v in list(out[lg].values()) for q in v}: continue   # already listed at another club
                c = [r for r in byname.get(fold(n), []) if not born or r['date_of_birth'][:4] == str(born)]
                c = c[0] if len(c) == 1 and (born or GROUP[STYLE.get(c[0]['sub_position'], 'CM')] == pos) else None
                st = STYLE.get(c['sub_position']) if c else None
                if not st or GROUP[st] != pos: st = 'GK' if pos == 'GK' else '?' + pos
                by = born or (int(c['date_of_birth'][:4]) if c and c['date_of_birth'] else 0); age = 2026 - by if by else 0
                mv = float(c['market_value_in_eur'] or 0) if c else 0
                if mv and age: now, pot = rating(mv, age, st); now = max(base - 8, min(base + 8, now)); pot = max(now, pot)
                else: now = pot = 0      # the game picks a level that suits the club
                rows.append((tidy(n), st, age, now, pot, no))
            rows = rows if len(rows) <= 27 else choose([(*r[:3], r[3] or base - 3, *r[4:]) for r in rows], 27)
        elif name in SECOND:
            for r in allp:
                if r['current_club_name'] == SECOND[name] and r['last_season'] == '2025' and r['player_id'] not in topids and r['sub_position'] and r['date_of_birth']:
                    st = STYLE[r['sub_position']]; age = 2026 - int(r['date_of_birth'][:4]); now, pot = rating(float(r['market_value_in_eur'] or 100000), age, st); rows.append((tidy(r['name']), st, age, now, pot, 0))
            rows = choose(rows)
        rows = settle(rows)
        if rows: out[lg][name] = rows
        report.append((lg, 2, name, len(rows)))
# one record per line: league, club, squad. A player is name|style|age|rating|potential|shirt number; rating 0 = the game picks a level that suits the club
with open(HERE + 'players.json', 'w', encoding='utf8') as f:
    f.write('[\n' + ',\n'.join(json.dumps({'l': lg, 'c': n, 'p': ';'.join('|'.join(map(str, p)) for p in ps)}, ensure_ascii=False) for lg, c in out.items() for n, ps in c.items()) + '\n]\n')
for lg, d in {(r[0], r[1]) for r in report}: 
    x = [r for r in report if r[:2] == (lg, d)]; print(lg, d, 'clubs', len(x), 'with real squads', sum(r[3] >= 16 for r in x), 'players', sum(r[3] for r in x), 'short:', [(r[2], r[3]) for r in x if r[3] < 16][:30])
for lg in out:
    for n, b in leagues[lg][0] + leagues[lg][1]:
        if n in out[lg]:
            v = sorted((p[3] for p in out[lg][n]), reverse=True)[:14]; print(n, b, round(sum(v) / 14), end='; ')
    print()
