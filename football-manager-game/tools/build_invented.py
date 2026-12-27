"""Make the version with invented clubs, leagues, grounds and players in ../football-manager-game-invented.

    python3 tools/build_invented.py

The game code is copied as it is. Only clubs.js, players.json and the page's own texts differ. Run it after any change to the game.
Nothing about a real club or player is copied: clubs and squads come from the word lists below and a fixed random seed, so the world
is the same every time. The build stops if any real name from this folder turns up in the result.
"""
import json
import random
import re
import shutil
from pathlib import Path

from build_sw import build

HERE = Path(__file__).resolve().parent.parent
OUT = HERE.parent / "football-manager-game-invented"
R = random.Random(2026)

# for each country: division sizes, places up and down, flag, then the level of the best, middle and last squad in each division
WORLD = {
    "eng": dict(n="England", pr=3, flag="['#ffffff', '#c8202f', '#ffffff']", size=(20, 24), level=((89, 84, 78), (80, 71, 63)), cap=(41, 27),
        clubs="""Aldermere City,Barrowick United,Calderhythe,Dunmarsh Rovers,Eastermoor City,Fenwold Town,Garrowby United,Halvershaw,Irongate Albion,Kelbridge United,Larkhythe,Marrowdale City,Netherwyke,Oakhollow Town,Pellgate Wanderers,Quarrymouth,Ravensholt United,Saltmarrow,Thornhythe Athletic,Underwold,
Veldon Town,Westerhythe,Yarrowgate United,Ashmarrow,Brackenwyke Rovers,Copperhythe,Dovermoor Athletic,Elmswold Town,Foxmarrow,Greyhithe City,Hollowmere,Kingsmarrow,Lindenwyke Albion,Millhythe,Northwold Rangers,Ottermoor,Priorswyke,Rookhythe Town,Stagmarrow,Tidewick Athletic,Umberwold,Whinmoor Vale,Wrenhythe,Zealmoor Town""",
        ground="{} Road,{} Park,{} Lane,The {} Ground,{} Meadow,{} Street", words="Foundry Harbour Tanner Orchard Quarry Mill Beacon Station Cooper Priory Weaver Chapel Saddler Lantern Kiln Ferry Abbey Market Boathouse Signal Hawthorn Larch Bramble Colliery",
        first="Jack Harry Tom Callum Ben Lewis Kyle Reece Mason Jordan Alfie Charlie Josh Tyler Declan Nathan Marcus Ollie Connor Rhys Ewan Toby Freddie Joel Aaron Dylan Ellis Kieran",
        last="Archer Barlow Dawes Ellisham Frostwick Hale Ingram Jarvis Kettley Lowther Marsham Nolan Oakes Prycewell Rowntree Tatham Vancey Wardlow Osei Mensah Afolabi Birchall Cottam Draycott Egerton Fairhurst Gorton Hebden Inskip Kershaw Lomax Mawdsley Nuttall Ogden Pemberley Quarmby Ramsden Sugden Thackray Unsworth Varley Whitlam Yardley Ashcroft"),
    "esp": dict(n="Spain", pr=3, flag="['#c60b1e', '#ffc400', '#c60b1e']", size=(20, 22), level=((88, 76, 71), (74, 67, 62)), cap=(38, 18),
        clubs="""Valdemora CF,Atlético Torrealba,Río Claro,Montesol CF,Castroluna,Puerto Alegre CD,Unión Sierraverde,Campoviejo,Real Almenara,Villarosa CD,Costablanca CF,Peñalosa,Marisma CF,Olivarejo,Fuentemar,Santa Marea CF,Cerro Alto,Deportivo Arenal,Puentenuevo,Torrequinta,
Valdeplata,Navalmar CD,Llano Verde,Monteluna,Alcazaba CF,Riosoto,Deportivo Encina,Villamolino,Sotogrande del Mar,Aldealuna,Palmeral CD,Castañar CF,Brisamar,Dehesa Alta,Fuenteblanca,Unión Olmedar,Colinas CF,Vegarrubia,Robledal CD,Campoluna,Isla Mayorga,Tierra Roja CF""",
        ground="Estadio {},Campo {},Estadio Nuevo {},Estadio Municipal {}", words="Azahar Romero Laurel Alameda Molino Faro Encinar Almendro Mirador Ribera Olivar Jazmín Lucero Naranjo Tomillo Acequia Poniente Bodega Retama Pinar Castaño",
        first="Alejandro Pablo Javier Diego Sergio Adrián Iker Hugo Álvaro Marcos Raúl Rubén Mario Jorge Unai Iván Carlos David Óscar Gonzalo Aitor Samuel Rodrigo Bruno Nicolás Darío Gael Izan",
        last="Navarrete Ortellado Reyero Vidalgo Castrillo Molinero Serranillo Camporro Vegazo Canaleja Prietas Herrerías Lozanillo Gallardón Aguirrebeña Peñarroja Santanero Rivaslópez Bravosol Solerón Ibarreta Montesinos Barrientos Carrizo Escalante Fonseca Galarza Hinojosa Jurado Lucena Manzanares Olmedilla Pacheco Quiroga Robledo Salcedo Tejada Ugarte Valcárcel Zambrano Belmontaner Cifuentes Ledesma"),
    "ita": dict(n="Italy", pr=3, flag="['#009246', '#ffffff', '#ce2b37']", v=1, size=(20, 20), level=((86, 79, 72), (72, 65, 61)), cap=(36, 17),
        clubs="""Montefiore Calcio,Portovento,Aurora Valchiara,Castelbruno,Rivalta Marina,Pietralba,Virtus Collerosso,Belmare,Fontescura,Unione Serrano,Torrechiara,Acquaviva Nord,Montegrigio,San Ferruccio,Lagoverde,Vallombra,Campodoro Calcio,Roccamora,Borgo Sereno,Pontelungo,
Valdoria,Marechiaro Calcio,Cimabella,Solevante,Terranera,Virtus Olmeto,Casalvento,Montecorvo,Fiumelatte,Nuova Selvara,Pratofermo,Altacosta,Rocca Marea,Vignalta,Isolabruna,Castelnebbia,Portogrigio,Ginestra Calcio,Collefiorito,Sassomarino""",
        ground="Stadio {},Stadio Comunale {},Campo {},Stadio dei {}", words="Cipressi Ulivi Tigli Pini Platani Aranci Castagni Lecci Ginepri Mandorli Pioppi Limoni Faggi Salici Oleandri Gelsi Allori Larici Noccioli Ciliegi",
        first="Marco Luca Matteo Andrea Lorenzo Davide Simone Alessandro Riccardo Tommaso Nicolò Filippo Gabriele Pietro Giacomo Stefano Federico Edoardo Samuele Emanuele Dario Elia Fabio Giulio Ivan Leonardo Mattia Paolo",
        last="Bianchedda Contarello Ferrigno Romanelli Grecolini Marinetti Costantini Galluzzo Rizzardi Lombardini Morettini Barberis Fontanella Santori Marianello Rinaldini Carusotto Ferrarotti Gallieri Martinazzo Leonetti Longhini Gentilini Abbiati Bellandi Cortinovis Dallara Ermini Falconieri Guidetti Iannone Landucci Manfredi Nardini Olivieri Pellizzoni Quaranta Raimondi Salvadori Tedesco Ubaldi Venturi Zanetello"),
    "ger": dict(n="Germany", pr=2, flag="['#1c1c1c', '#dd0000', '#ffce00']", size=(18, 18), level=((87, 78, 70), (74, 67, 63)), cap=(43, 29),
        clubs="""SV Falkenbrück,FC Rotwalden,Eisenfurt 04,VfB Steinhafen,TSV Lindenau am See,Grünwalder Löwen,FC Nordhaven,SV Kaltenbrunn,Borussia Altmark,Union Silbertal,VfL Bergstetten,FC Hohenwald,Westerkoog,SpVgg Rabenstein,Kupferberg 09,FC Marienfurt,TSV Dornbach,Sturmhaven,
FC Wolkenstein,SV Ahrental,VfB Tannhof,Moorstadt 07,SC Finkenau,FC Schwarzensee,TuS Birkenfurt,Union Kiesberg,SV Adlerhorst,FC Weidenbrunn,Fortuna Mühltal,VfL Osterwald,SC Hagenfels,Neuenthal 11,TSV Goldbach-Ried,FC Uferstadt,SV Drachenberg,Viktoria Heidmoor""",
        ground="{}-Stadion,{}-Arena,Stadion am {},{}-Park", words="Eichenwall Hafentor Mühlenweg Rosengarten Kastanien Schleusen Ziegelhof Turmberg Brunnen Birkenhain Wiesengrund Uhlenhorst Sonnenhang Fuchsbau Lindenhof Seeufer Kranich Hopfen Weinberg",
        first="Lukas Leon Jonas Felix Maximilian Niklas Tim Florian Jan Philipp Moritz Tobias Julian Fabian Paul Finn Nico Emre Kerem Marvin Anton Bastian Dominik Erik Henrik Jannis Linus Oskar",
        last="Beckmannshof Vogelsang Krausewald Weissinger Langhoff Winterfeld Brandtner Kellerhals Sommerfeld Rothmund Buschkamp Kuhnert Pohlmann Engelbrecht Hornung Voigtländer Sauerbrey Arnheim Seidelmann Yildirim Kayahan Demirtas Lorenzen Ahlers Bromberg Cordes Dettmer Ehlers Friedrichsen Gruber Hillebrand Isenberg Jessen Kröger Lüders Mertens Niemann Osterloh Petersen Quandt Reimerdes Struck Tiedemann Uhlig Westphal"),
    "fra": dict(n="France", pr=2, flag="['#0055a4', '#ffffff', '#ef4135']", v=1, size=(18, 18), level=((87, 78, 70), (71, 66, 61)), cap=(31, 18),
        clubs="""Olympique Valmarin,FC Rochebelle,Stade Clairvent,AS Montrivière,Port-Azur,Racing Boisfleuri,Étoile Grandval,US Beaurivage,Hautefontaine,FC Sainte-Aubière,Villeneige,AS Pierrelune,Stade Marégris,Val-Doré FC,Chantemer,Union Roquefeuil,FC Longuemare,Belleroche,
AS Brumeval,Noirmont-sur-Lac,FC Chantebise,Stade Fermanois,Montclair-les-Pins,US Verteplaine,Rivesable,FC Hautbois,AS Corbelune,Saint-Orvin,Étoile Morvalles,Grandchêne FC,Vieuxport,Racing Aiguebrune,FC Moulinclair,Belleval-Océan,US Landeverte,Rochecourbe,AS Trois-Ponts,Clairbois""",
        ground="Stade {},Stade de la {},Parc {},Stade Municipal {}", words="Colline Garenne Fontaine Roseraie Falaise Verrerie Chênaie Prairie Cascade Clairière Tuilerie Lavande Jetée Peupleraie Vigneraie Bergerie Forge Lagune",
        first="Antoine Hugo Lucas Théo Jules Enzo Mathis Nathan Maxime Adrien Bastien Romain Clément Yanis Ibrahim Moussa Rayan Axel Corentin Arthur Baptiste Damien Étienne Florent Guillaume Loïc Noah Quentin",
        last="Blanchet Duboscq Laurençon Morellon Girardeau Lefortier Merceron Renardière Fournil Garnelle Chevrolat Marchandise Diakhaté Trabelsi Konaté-Roy Sarrazin Camaret Faurissol Rousselin Perrineau Barbichon Colinet Lerouvier Aubertin Bonnefoy Charpentier Delacourt Esnault Ferrand Gauthereau Hamelin Imbert Jacquemin Lacombe Maillard Nivelle Orsini Pasquier Quénard Rambert Savary Thévenet Vasseur Yvon"),
}
COLOURS = "#c8202f #0057b8 #1c1c1c #ffffff #fdc52f #0b6b35 #6c1d45 #6cabdd #132257 #f47b20 #5b2d90 #0f8a8a #8b1e2d #d9d9d9".split()
LIGHT = {"#ffffff", "#fdc52f", "#6cabdd", "#f47b20", "#d9d9d9"}
PATTERNS = ["plain"] * 6 + ["stripes"] * 4 + ["hoops", "hoops", "halves", "sash"]
SQUAD = ["GK", "CB", "CB", "LB", "RB", "DM", "CM", "AM", "LW", "RW", "ST"] + ["CB", "LB", "CM", "CM", "ST", "LM", "GK"] + ["CB", "CB", "RB", "DM", "RM", "AM", "ST", "GK"]

real_rows = json.loads((HERE / "players.json").read_text())
real_clubs = (HERE / "clubs.js").read_text()
REAL_PLAYERS = {x.split("|")[0].lower() for r in real_rows for x in r["p"].split(";")}
REAL = [m.split("|") for m in re.findall(r"^(?:.*`)?([^`|\n]+\|[^|\n]+\|#.*?)(?:`.*)?$", real_clubs, re.M)]
assert len(REAL) == 198, len(REAL)


def short(name, used):
    letters = re.sub(r"[^A-Z]", "", re.sub(r"\b(FC|CF|CD|SV|VFB|VFL|TSV|SC|AS|US|TUS|SPVGG|UNION|UNIÓN|STADE|RACING|REAL|VIRTUS|DEPORTIVO)\b", "", plain(name).upper()))
    for i in range(1, len(letters)):
        for j in range(i + 1, len(letters)):
            s = letters[0] + letters[i] + letters[j]
            if s not in used:
                used.add(s)
                return s


def plain(s):
    import unicodedata
    return "".join(c for c in unicodedata.normalize("NFD", s) if not unicodedata.combining(c))


def level(d, i, n):  # the best clubs are further apart than the rest
    top, mid, low = d
    t = i / (n - 1)
    return top + (mid - top) * t * 2 if t < .5 else mid + (low - mid) * (t - .5) * 2


taken = set()


def person(lg, squad):  # squad: surnames this team already has
    for _ in range(9999):
        w = WORLD[lg if R.random() < .68 else R.choice(list(WORLD))]
        last = R.choice(w["last"].split())
        n = R.choice(w["first"].split()) + " " + last
        if last not in squad and n.lower() not in REAL_PLAYERS and n not in taken:
            taken.add(n)
            squad.add(last)
            return n
    raise SystemExit("not enough names")


def team(lg, lv):
    best, out = R.randrange(1, 11), []
    for i, st in enumerate(SQUAD):
        age = min(38, max(17, round(R.gauss(26.2, 4.6)))) if i < 18 else R.randint(17, 23) if R.random() < .6 else R.randint(24, 34)
        r = lv + (R.uniform(3.5, 6) if i == best else R.uniform(-1.5, 3) if i < 11 else R.uniform(-4.5, -.5) if i < 18 else R.uniform(-11, -5))
        out.append([st, age, r])
    top = sorted((p[2] for p in out), reverse=True)[:14]
    move = lv - sum(top) / 14
    nums, free = [], [n for n in range(2, 40)]
    R.shuffle(free)
    free.sort(key=lambda n: n > 23)
    rows, squad = [], set()
    for i, (st, age, r) in enumerate(out):
        r = round(min(93, r + move))
        room = max(0, R.gauss(8.5, 4)) if age < 20 else max(0, R.gauss(4.5, 3)) if age < 23 else max(0, R.gauss(1, 1.2)) if age < 27 else 0
        no = 1 if i == 0 else free.pop(0)
        rows.append(f"{person(lg, squad)}|{st}|{age}|{r}|{min(95, round(r + room))}|{no}")
    return ";".join(rows)


leagues, players = [], []
for lg, w in WORLD.items():
    names = [x.strip() for x in w["clubs"].replace("\n", "").split(",") if x.strip()][:sum(w["size"])]
    assert len(names) == sum(w["size"]) == len(set(names)), (lg, len(names))
    R.shuffle(names)
    used, grounds, divs = set(), set(), []
    for d, n in enumerate(w["size"]):
        lines = []
        for i in range(n):
            name, lv = names[len(divs) and w["size"][0] + i or i], level(w["level"][d], i, n) + R.uniform(-.8, .8)
            c1, c2 = R.sample(COLOURS, 2)
            while (c1 in LIGHT) == (c2 in LIGHT):
                c1, c2 = R.sample(COLOURS, 2)
            g = None
            while not g or g in grounds:
                g = R.choice(w["ground"].split(",")).format(R.choice(w["words"].split()))
            grounds.add(g)
            cap = max(4, w["cap"][d] * (1.75 - 1.45 * i / (n - 1)) * R.uniform(.8, 1.2))
            lines.append(f"{name}|{short(name, used)}|{c1}|{c2}|{R.choice(PATTERNS)}|{g}|{cap:.1f}|{round(lv) - 3}")
            players.append({"l": lg, "c": name, "p": team(lg, lv)})
        divs.append("\n".join(lines))
    leagues.append(f"  {lg}: {{ n: '{w['n']}', d: ['First Division', 'Second Division'], pr: {w['pr']}, flag: {w['flag']},{' v: 1,' if w.get('v') else ''}\n    first: '{w['first']}', last: '{w['last']}',\n    t: [`" + "`,\n`".join(divs) + "`] }")

clubs = """/* Made by tools/build_invented.py. Do not edit. Every club, ground and person here is invented.
   Club line: name | short | shirt | second colour | pattern | ground | capacity in thousands | squad rating */
const LEAGUES = {
""" + ",\n".join(leagues) + """
};
const RESERVES = []; // reserve sides may not go up
const WORLD = {
  save: 'tl-invented-save-1', code: 'TOUCHLINEX1.', real: false, euro: { cl: ['Continental Cup', 'Continental'], el: ['Continental Shield', 'Shield'] },
  intro: 'Every club, league and player here is invented.', pick: 'Choose a club to replace.', back: 'Back to the clubs',
  credit: '<p class="sm dim">Every club, league, ground and player in this game is invented. Any likeness to a real one is chance.</p>'
};
const HOME_CUP = { eng: ['National Cup', 'National Stadium'], esp: ['National Cup', 'National Stadium'], ita: ['National Cup', 'National Stadium'], ger: ['National Cup', 'National Stadium'], fra: ['National Cup', 'National Stadium'] }; // the cup of each country, and where its final is played
"""

OUT.mkdir(exist_ok=True)
for f in ("engine.js", "game.js", "people.js", "ui.js", "style.css"):
    shutil.copy(HERE / f, OUT / f)
for d in ("fonts", "icons"):
    shutil.copytree(HERE / d, OUT / d, dirs_exist_ok=True)
(OUT / "clubs.js").write_text(clubs)
(OUT / "players.json").write_text(json.dumps(players, ensure_ascii=False, separators=(",", ":")))
page = (HERE / "index.html").read_text()
page, n = re.subn(r'(<meta name="claude:search" content=")[^"]*', r"\1Touchline is a 2D football (soccer) management game made for phones, with invented clubs and players in England, Spain, Italy, Germany and France. Set a formation and tactics, buy and sell players with their own personalities, answer to a chairman, and watch each match live on a top-down 2D pitch.", page)
page, m = re.subn(r"<title>[^<]*", "<title>Touchline: invented clubs", page)
assert n == m == 1
(OUT / "index.html").write_text(page)
man = json.loads((HERE / "manifest.webmanifest").read_text())
man.update(name="Touchline: invented clubs", description="A 2D football manager game with invented clubs and players. It also plays offline.")
(OUT / "manifest.webmanifest").write_text(json.dumps(man, indent=2, ensure_ascii=False) + "\n")

# nothing real may be left, and the names the game makes up later must not match a real player either
text = "\n".join((OUT / f).read_text() for f in ("index.html", "manifest.webmanifest", "clubs.js", "game.js", "people.js", "ui.js", "engine.js", "players.json"))
found = [x for r in REAL for x in (r[0], r[5]) if len(x) > 3 and re.search(rf"(?<!\w){re.escape(x)}(?!\w)", text)]
found += re.findall(r"Champions League|Europa League|Premier League|LaLiga|Serie [AB]\b|Bundesliga|Ligue \d|FA Cup|Copa del Rey|Coppa Italia|DFB|Coupe de France|Wembley|Transfermarkt|UEFA|FIFA", text)
low = text.lower()
found += [n for n in REAL_PLAYERS if " " in n and re.search(rf"(?<!\w){re.escape(n)}(?!\w)", low)]
game = (OUT / "game.js").read_text()
lists = [(w["first"], w["last"]) for w in WORLD.values()] + [tuple(re.search(rf"const {k} = '([^']*)'", game).group(1) for k in ("FIRST", "LAST"))]
found += [f"{a} {b}" for f, l in lists for a in f.split() for b in l.split() if f"{a} {b}".lower() in REAL_PLAYERS]
if found:
    raise SystemExit(f"real names found: {found}")
print(len(players), "clubs,", len(taken), "players, no real names found")
build(OUT, "tl-invented")
