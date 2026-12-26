"""Reads second-division squads from English Wikipedia (CC BY-SA 4.0) into DATA_DIR/wiki.json. Usage: fetch_squads.py DATA_DIR"""
import csv, json, os, re, sys, time, unicodedata, urllib.error, urllib.parse, urllib.request
D = sys.argv[1]; API = 'https://en.wikipedia.org/w/api.php'
T = {'Southampton': 'Southampton F.C.', 'Middlesbrough': 'Middlesbrough F.C.', 'Sheffield United': 'Sheffield United F.C.', 'Birmingham City': 'Birmingham City F.C.', 'Norwich City': 'Norwich City F.C.', 'Wrexham': 'Wrexham A.F.C.', 'Millwall': 'Millwall F.C.', 'West Bromwich Albion': 'West Bromwich Albion F.C.', 'Derby County': 'Derby County F.C.', 'Watford': 'Watford F.C.', 'Stoke City': 'Stoke City F.C.', 'Bristol City': 'Bristol City F.C.', 'Swansea City': 'Swansea City A.F.C.', 'Queens Park Rangers': 'Queens Park Rangers F.C.', 'Preston North End': 'Preston North End F.C.', 'Blackburn Rovers': 'Blackburn Rovers F.C.', 'Portsmouth': 'Portsmouth F.C.', 'Charlton Athletic': 'Charlton Athletic F.C.', 'Cardiff City': 'Cardiff City F.C.', 'Bolton Wanderers': 'Bolton Wanderers F.C.', 'Lincoln City': 'Lincoln City F.C.',
 'West Ham United': 'West Ham United F.C.', 'Wolverhampton Wanderers': 'Wolverhampton Wanderers F.C.', 'Burnley': 'Burnley F.C.', 'Girona': 'Girona FC', 'Mallorca': 'RCD Mallorca', 'Real Oviedo': 'Real Oviedo', 'Hellas Verona': 'Hellas Verona FC', 'Cremonese': 'US Cremonese', 'Pisa': 'Pisa SC', 'VfL Wolfsburg': 'VfL Wolfsburg', 'FC St. Pauli': 'FC St. Pauli', '1. FC Heidenheim': '1. FC Heidenheim', 'Nantes': 'FC Nantes', 'Metz': 'FC Metz',
 'Almería': 'UD Almería', 'Las Palmas': 'UD Las Palmas', 'Castellón': 'CD Castellón', 'Burgos': 'Burgos CF', 'Sporting Gijón': 'Sporting de Gijón', 'Eibar': 'SD Eibar', 'Valladolid': 'Real Valladolid', 'Granada': 'Granada CF', 'Córdoba': 'Córdoba CF', 'Leganés': 'CD Leganés', 'Cádiz': 'Cádiz CF', 'Albacete': 'Albacete Balompié', 'Andorra': 'FC Andorra', 'Ceuta': 'AD Ceuta FC', 'Real Sociedad B': 'Real Sociedad B', 'Tenerife': 'CD Tenerife', 'Eldense': 'CD Eldense', 'Celta Fortuna': 'Celta Fortuna', 'Sabadell': 'CE Sabadell FC',
 'Palermo': 'Palermo FC', 'Catanzaro': 'US Catanzaro 1929', 'Modena': 'Modena FC 2018', 'Cesena': 'Cesena FC', 'Empoli': 'Empoli FC', 'Sampdoria': 'UC Sampdoria', 'Juve Stabia': 'SS Juve Stabia', 'Avellino': 'US Avellino 1912', 'Südtirol': 'FC Südtirol', 'Padova': 'Calcio Padova', 'Mantova': 'Mantova 1911', 'Carrarese': 'Carrarese Calcio 1908', 'Virtus Entella': 'Virtus Entella', 'Vicenza': 'LR Vicenza', 'Benevento': 'Benevento Calcio', 'Ascoli': 'Ascoli Calcio 1898 FC', 'Arezzo': 'SS Arezzo',
 'Hannover 96': 'Hannover 96', 'Hertha BSC': 'Hertha BSC', 'Darmstadt 98': 'SV Darmstadt 98', '1. FC Kaiserslautern': '1. FC Kaiserslautern', '1. FC Nürnberg': '1. FC Nürnberg', 'Karlsruher SC': 'Karlsruher SC', 'VfL Bochum': 'VfL Bochum', 'Holstein Kiel': 'Holstein Kiel', 'Arminia Bielefeld': 'Arminia Bielefeld', '1. FC Magdeburg': '1. FC Magdeburg', 'Dynamo Dresden': 'Dynamo Dresden', 'Greuther Fürth': 'SpVgg Greuther Fürth', 'Eintracht Braunschweig': 'Eintracht Braunschweig', 'Energie Cottbus': 'FC Energie Cottbus', 'VfL Osnabrück': 'VfL Osnabrück',
 'Saint-Étienne': 'AS Saint-Étienne', 'Reims': 'Stade de Reims', 'Montpellier': 'Montpellier HSC', 'Red Star': 'Red Star FC', 'Guingamp': 'En Avant Guingamp', 'Rodez': 'Rodez AF', 'Annecy': 'FC Annecy', 'Dunkerque': 'USL Dunkerque', 'Pau FC': 'Pau FC', 'Grenoble': 'Grenoble Foot 38', 'Clermont': 'Clermont Foot 63', 'Laval': 'Stade Lavallois', 'Nancy': 'AS Nancy Lorraine', 'Boulogne': 'US Boulogne', 'Dijon': 'Dijon FCO', 'Sochaux': 'FC Sochaux-Montbéliard'}
def api(**q):
    q.update(format='json', formatversion=2)
    for i in range(5):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(API, urllib.parse.urlencode(q).encode(), {'User-Agent': 'squad-reader/1.0 (one-off script)'}), timeout=40))
        except urllib.error.HTTPError as e:
            err = e; w = int(e.headers.get('Retry-After') or 20); print('asked to wait', w, flush=True)
            if w > 40: break
            time.sleep(w + 1)
    raise err
def batches(l, n): return [l[i:i + n] for i in range(0, len(l), n)]
pages, when = json.load(open(D + '/pages.json')) if os.path.exists(D + '/pages.json') else ({}, {})
for b in batches([t for t in T.values() if t not in pages], 20):
    q = api(action='query', prop='revisions', rvprop='content|timestamp', rvslots='main', titles='|'.join(b), redirects=1)['query']
    back = {r['to']: r['from'] for r in q.get('redirects', [])}; norm = {r['to']: r['from'] for r in q.get('normalized', [])}
    for p in q['pages']:
        t = back.get(p['title'], p['title']); t = norm.get(t, t)
        if 'revisions' in p: pages[t] = p['revisions'][0]['slots']['main']['content']; when[t] = p['revisions'][0]['timestamp'][:10]
    time.sleep(4)
json.dump([pages, when], open(D + '/pages.json', 'w'))
POS = {'GK': 'GK', 'DF': 'DF', 'MF': 'MF', 'FW': 'FW'}
def clean(s): return re.sub(r"<ref.*|<.*?>|'''?|\{\{.*?\}\}", '', s).strip()
SKIP = re.compile(r'loan|reserve|academy|youth|under|u-?\d\d|\bB\b|women|retired|former|notable|staff|other players|second team|out on|hall of|captain|legend|record', re.I)
out, links = {}, {}
for club, t in T.items():
    s = pages.get(t)
    if not s: print('NO PAGE', club); continue
    s = re.sub(r'<!--.*?-->', '', s, flags=re.S); rows, on, okh = [], False, False
    for line in re.split(r'\n|(?=\{\{\s*[Ff](?:ootball squad|s) player)', s):
        h = re.match(r'(=+)\s*(.*?)\s*\1', line)
        if h: okh = bool(re.search(r'squad|players|first[- ]team|roster', h[2], re.I)) and (not SKIP.search(h[2]) or club in ('Real Sociedad B', 'Celta Fortuna')); continue
        m = re.match(r'\{\{\s*(?:football squad|fs) player\s*\|(.*)', line, re.I)
        if not (m and okh): continue
        a = m[1]; f = {}; a2 = re.sub(r'\[\[(.*?)\]\]', lambda k: '[[' + k[1].replace('|', '\x01') + ']]', a); a2 = re.sub(r'\{\{(.*?)\}\}', lambda k: '{{' + k[1].replace('|', '\x01') + '}}', a2)
        for part in a2.split('|'):
            if '=' in part: k, v = part.split('=', 1); f[k.strip().lower()] = v.strip().replace('\x01', '|')
        n = f.get('name', ''); pos = POS.get(re.sub(r'[^A-Z]', '', clean(f.get('pos', '')).upper())[:2])
        if not n or not pos or re.search(r'\bon loan (at|to)\b', f.get('other', ''), re.I): continue
        l = re.search(r'\[\[(.*?)(?:\|(.*?))?\]\]', n) or re.search(r'\{\{\s*sortname\s*\|(.*?)\|(.*?)(?:\|.*)?\}\}', n)
        if 'sortname' in n.lower() and l: name = l[1].strip() + ' ' + l[2].split('|')[0].strip(); link = name
        elif l: link = l[1]; name = l[2] or re.sub(r'\s*\(.*', '', l[1])
        else: name = link = clean(n)
        name = clean(name).strip('}{ '); no = re.sub(r'\D', '', f.get('no', '')) or '0'
        if name and name not in [r[0] for r in rows]: rows.append([name, pos, int(no), 0, link if l else ''])
    out[club] = rows
fold = lambda n: re.sub(r'[^a-z ]', '', unicodedata.normalize('NFKD', n.replace('ø', 'o').replace('ł', 'l').replace('ı', 'i')).encode('ascii', 'ignore').decode().lower()).strip()
seen = {}
for r in csv.DictReader(open(D + '/players.csv', encoding='utf8')):
    if int(r['last_season'] or 0) >= 2023: seen[fold(r['name'])] = seen.get(fold(r['name']), 0) + 1
BF = D + '/births.json'; born = json.load(open(BF)) if os.path.exists(BF) else {}; asked = set(born.pop('_asked', []))
def done():
    for v in out.values():
        for r in v: l = r.pop(); r[3] = born.get(l.split('#')[0].strip(), 0)
    json.dump({k: v for k, v in out.items() if len(v) >= 14}, open(D + '/wiki.json', 'w'), ensure_ascii=False)
    for k, v in out.items(): print(k, len(v), 'gk', sum(r[1] == 'GK' for r in v), 'age', sum(r[3] > 0 for r in v), when.get(T[k]), end='; ')
# only the players the open data cannot place by name
allp = sorted({r[4].split('#')[0].strip() for v in out.values() for r in v if r[4] and seen.get(fold(r[0]), 0) != 1} - asked); print('to look up', len(allp), flush=True); t0 = time.time()
for b in batches(allp, 50):
    if time.time() - t0 > 75: print('more left, run again'); break
    cont = {}
    while True:
        try: r = api(action='query', prop='categories', cllimit='max', clshow='!hidden', titles='|'.join(b), redirects=1, **cont)
        except Exception as e: print('stopped:', e); done(); sys.exit()
        q = r['query']; back = {}
        for k in ('redirects', 'normalized'):
            for x in q.get(k, []): back.setdefault(x['to'], []).append(x['from'])
        for p in q['pages']:
            for c in p.get('categories', []):
                m = re.match(r'Category:(\d{4}) births', c['title'])
                if m:
                    st = [p['title']]
                    while st: x = st.pop(); born[x] = int(m[1]); st += [y for y in back.get(x, []) if y not in born]
        if 'continue' not in r: break
        cont = r['continue']; time.sleep(3)
    asked |= set(b); json.dump({**born, '_asked': sorted(asked)}, open(BF, 'w')); time.sleep(3)
done()
