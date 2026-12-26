/* Real leagues, 2026-27 line-ups. pr = clubs promoted and relegated (play-offs are not modelled).
   Club line: name | short | shirt | second colour | pattern | ground | approx. capacity in thousands | squad rating (our estimate) */
const LEAGUES = {
  eng: { n: 'England', d: ['Premier League', 'Championship'], pr: 3, flag: ['#ffffff', '#c8202f', '#ffffff'],
    first: 'Jack Harry Tom Callum Ben Lewis Kyle Reece Mason Jordan Alfie Charlie Josh Luke Tyler Declan Nathan Marcus Ollie Connor', last: 'Archer Barlow Cole Dawes Ellison Frost Grant Hale Ingram Jarvis Keane Lowe Marsh Nolan Oakes Pryce Rowe Shaw Tate Vance Ward Boateng Mensah Adeyemi',
    t: [`Arsenal|ARS|#db0007|#ffffff|plain|Emirates Stadium|60.7|86
Manchester City|MCI|#6cabdd|#ffffff|plain|Etihad Stadium|53|86
Liverpool|LIV|#c8102e|#f6eb61|plain|Anfield|61|84
Chelsea|CHE|#034694|#ffffff|plain|Stamford Bridge|40|82
Manchester United|MUN|#da291c|#1c1c1c|plain|Old Trafford|74|82
Aston Villa|AVL|#670e36|#95bfe5|plain|Villa Park|42.9|81
Tottenham Hotspur|TOT|#ffffff|#132257|plain|Tottenham Hotspur Stadium|62.8|80
Newcastle United|NEW|#1c1c1c|#ffffff|stripes|St James' Park|52.2|80
Brighton|BHA|#0057b8|#ffffff|stripes|American Express Stadium|31.8|79
Bournemouth|BOU|#da291c|#1c1c1c|stripes|Vitality Stadium|12.3|78
Nottingham Forest|NFO|#dd0000|#ffffff|plain|City Ground|30.4|78
Crystal Palace|CRY|#1b458f|#c4122e|stripes|Selhurst Park|25.5|78
Everton|EVE|#003399|#ffffff|plain|Hill Dickinson Stadium|52.7|78
Brentford|BRE|#e30613|#ffffff|stripes|Gtech Community Stadium|17.2|77
Fulham|FUL|#ffffff|#1c1c1c|plain|Craven Cottage|29.6|77
Sunderland|SUN|#eb172b|#ffffff|stripes|Stadium of Light|49|76
Leeds United|LEE|#ffffff|#1d428a|plain|Elland Road|37.6|76
Coventry City|COV|#59cbe8|#1c1c1c|plain|Coventry Building Society Arena|32.6|73
Ipswich Town|IPS|#3a64a3|#ffffff|plain|Portman Road|30|73
Hull City|HUL|#f5a12d|#1c1c1c|stripes|MKM Stadium|25.4|71`,
`West Ham United|WHU|#7a263a|#1bb1e7|plain|London Stadium|62.5|74
Wolverhampton Wanderers|WOL|#fdb913|#1c1c1c|plain|Molineux|32|72
Burnley|BUR|#6c1d45|#99d6ea|plain|Turf Moor|21.9|72
Southampton|SOU|#d71920|#ffffff|stripes|St Mary's Stadium|32.4|71
Middlesbrough|MID|#e11b22|#ffffff|plain|Riverside Stadium|34.7|71
Sheffield United|SHU|#ee2737|#ffffff|stripes|Bramall Lane|32|70
Birmingham City|BIR|#1a48a0|#ffffff|plain|St Andrew's|29.4|70
Norwich City|NOR|#fff200|#00a650|plain|Carrow Road|27.3|69
Wrexham|WRE|#d6172a|#ffffff|plain|Racecourse Ground|13.3|69
Millwall|MIL|#14275b|#ffffff|plain|The Den|20.1|69
West Bromwich Albion|WBA|#122f67|#ffffff|stripes|The Hawthorns|26.8|68
Derby County|DER|#ffffff|#1c1c1c|plain|Pride Park|32.9|67
Watford|WAT|#fbee23|#1c1c1c|stripes|Vicarage Road|22.2|67
Stoke City|STK|#e03a3e|#ffffff|stripes|bet365 Stadium|30|67
Bristol City|BRC|#e21c38|#ffffff|plain|Ashton Gate|27|67
Swansea City|SWA|#ffffff|#1c1c1c|plain|Swansea.com Stadium|21|67
Queens Park Rangers|QPR|#1d5ba4|#ffffff|hoops|Loftus Road|18.4|66
Preston North End|PNE|#ffffff|#1a2c5b|plain|Deepdale|23.4|66
Blackburn Rovers|BLB|#009ee0|#ffffff|halves|Ewood Park|31.4|65
Portsmouth|POR|#001489|#ffffff|plain|Fratton Park|20.9|65
Charlton Athletic|CHA|#d4021d|#ffffff|plain|The Valley|27.1|65
Cardiff City|CAR|#0070b5|#ffffff|plain|Cardiff City Stadium|33.3|65
Bolton Wanderers|BOL|#ffffff|#263c7e|plain|Toughsheet Community Stadium|28.7|64
Lincoln City|LIN|#e4002b|#ffffff|stripes|Sincil Bank|10.7|63`] },
  esp: { n: 'Spain', d: ['LaLiga', 'LaLiga 2'], pr: 3, flag: ['#c60b1e', '#ffc400', '#c60b1e'],
    first: 'Alejandro Pablo Javier Diego Sergio Adrián Iker Hugo Álvaro Marcos Raúl Rubén Mario Jorge Unai Iván Carlos David Óscar Gonzalo', last: 'Navarro Ortega Reyes Vidal Moreno Castro Molina Serrano Iglesias Campos Vega Cano Prieto Herrero Lozano Gallego Aguirre Peña Santana Rivas Bravo Soler Ibarra',
    t: [`Real Madrid|RMA|#ffffff|#febe10|plain|Santiago Bernabéu|83|88
Barcelona|FCB|#004d98|#a50044|stripes|Camp Nou|99|87
Atlético Madrid|ATM|#cb3524|#ffffff|stripes|Metropolitano|70.7|83
Villarreal|VIL|#ffe667|#005187|plain|Estadio de la Cerámica|23|80
Real Betis|BET|#0bb363|#ffffff|stripes|La Cartuja|70|80
Athletic Club|ATH|#ee2523|#ffffff|stripes|San Mamés|53.3|80
Real Sociedad|RSO|#0067b1|#ffffff|stripes|Anoeta|39.5|78
Celta Vigo|CEL|#8ac3ee|#e5254e|plain|Balaídos|24.8|77
Valencia|VAL|#ffffff|#1c1c1c|plain|Mestalla|49.4|76
Sevilla|SEV|#ffffff|#d4021d|plain|Ramón Sánchez-Pizjuán|43.9|76
Espanyol|ESP|#007fc8|#ffffff|stripes|RCDE Stadium|40|76
Rayo Vallecano|RAY|#ffffff|#e53027|sash|Vallecas|14.7|76
Osasuna|OSA|#d91a21|#0a346f|plain|El Sadar|23.6|76
Getafe|GET|#005999|#ffffff|plain|Coliseum|16.5|75
Alavés|ALA|#0761af|#ffffff|stripes|Mendizorrotza|19.8|74
Elche|ELC|#ffffff|#05642c|hoops|Martínez Valero|31.4|74
Levante|LEV|#a5002e|#004d98|stripes|Ciutat de València|26.4|73
Deportivo La Coruña|DEP|#0072ce|#ffffff|stripes|Riazor|32.5|73
Racing Santander|RAC|#ffffff|#007a33|plain|El Sardinero|22.2|73
Málaga|MLG|#4aa8dc|#ffffff|stripes|La Rosaleda|30|71`,
`Girona|GIR|#cd2534|#ffffff|stripes|Montilivi|14.6|73
Mallorca|MLL|#e20613|#1c1c1c|plain|Son Moix|23|73
Real Oviedo|OVI|#0a4da2|#ffffff|plain|Carlos Tartiere|30.5|70
Almería|ALM|#ee1119|#ffffff|stripes|Power Horse Stadium|18.3|71
Las Palmas|LPA|#ffe400|#0a5aa6|plain|Gran Canaria|32.4|70
Castellón|CAS|#1c1c1c|#ffffff|stripes|Castalia|15.5|69
Burgos|BUG|#ffffff|#1c1c1c|plain|El Plantío|12.2|68
Sporting Gijón|SPG|#e4002b|#ffffff|stripes|El Molinón|29.4|67
Eibar|EIB|#a4123f|#004d98|stripes|Ipurua|8.2|67
Valladolid|VLD|#6c2c91|#ffffff|stripes|José Zorrilla|27.6|67
Granada|GRA|#c8102e|#ffffff|hoops|Los Cármenes|19.3|66
Córdoba|COR|#0a7a3e|#ffffff|stripes|El Arcángel|21|66
Leganés|LEG|#2264b0|#ffffff|stripes|Butarque|12.5|66
Cádiz|CAD|#fdd216|#0a4da2|plain|Nuevo Mirandilla|20.7|66
Albacete|ALB|#ffffff|#a50034|plain|Carlos Belmonte|17.5|66
Andorra|AND|#0a2a6b|#d9202e|halves|Encamp|6|66
Ceuta|CEU|#ffffff|#1c1c1c|plain|Alfonso Murube|6.5|65
Real Sociedad B|RSB|#0067b1|#ffffff|stripes|Zubieta|2.5|64
Tenerife|TEN|#ffffff|#0a4da2|plain|Heliodoro Rodríguez López|22.8|66
Eldense|ELD|#1a3f8f|#b5122b|stripes|Pepico Amat|5.8|63
Celta Fortuna|CFO|#8ac3ee|#e5254e|plain|Balaídos|24.8|63
Sabadell|SAB|#5bb5e8|#ffffff|halves|Nova Creu Alta|11.9|63`] },
  ita: { n: 'Italy', d: ['Serie A', 'Serie B'], pr: 3, flag: ['#009246', '#ffffff', '#ce2b37'], v: 1,
    first: 'Marco Luca Matteo Andrea Lorenzo Davide Simone Alessandro Riccardo Tommaso Nicolò Filippo Gabriele Pietro Giacomo Stefano Federico Edoardo Samuele Emanuele', last: 'Bianchi Conti Ferri Romano Greco Marino Costa Gallo Rizzo Lombardi Moretti Barbieri Fontana Santoro Mariani Rinaldi Caruso Ferrara Galli Martini Leone Longo Gentile',
    t: [`Inter|INT|#0068a8|#1c1c1c|stripes|San Siro|75.8|85
Napoli|NAP|#12a0d7|#ffffff|plain|Diego Armando Maradona|54.7|83
Juventus|JUV|#ffffff|#1c1c1c|stripes|Allianz Stadium|41.5|82
AC Milan|ACM|#d6101f|#1c1c1c|stripes|San Siro|75.8|82
Roma|ROM|#8e1f2f|#f0bc42|plain|Stadio Olimpico|70.6|81
Como|COM|#1f4fa3|#ffffff|plain|Giuseppe Sinigaglia|12|80
Atalanta|ATA|#1e71b8|#1c1c1c|stripes|New Balance Arena|24.9|80
Bologna|BOL|#1a2f48|#a21c26|stripes|Renato Dall'Ara|36.5|79
Lazio|LAZ|#87d8f7|#ffffff|plain|Stadio Olimpico|70.6|78
Fiorentina|FIO|#50308c|#ffffff|plain|Artemio Franchi|43.1|77
Torino|TOR|#8a1e03|#ffffff|plain|Olimpico Grande Torino|28.2|75
Udinese|UDI|#ffffff|#1c1c1c|stripes|Bluenergy Stadium|25.1|75
Sassuolo|SAS|#00a752|#1c1c1c|stripes|Mapei Stadium|21.5|75
Genoa|GEN|#ad1919|#002039|halves|Luigi Ferraris|33.2|75
Parma|PAR|#ffffff|#1c1c1c|plain|Ennio Tardini|22.4|74
Cagliari|CAG|#b01028|#002350|halves|Unipol Domus|16.4|74
Lecce|LEC|#ffde00|#db2b1f|stripes|Via del Mare|30.4|72
Venezia|VEN|#1c1c1c|#ff6a13|plain|Pier Luigi Penzo|12|72
Monza|MON|#e4032e|#ffffff|plain|U-Power Stadium|17.1|72
Frosinone|FRO|#ffdd00|#0a4da2|plain|Benito Stirpe|16.2|71`,
`Hellas Verona|VER|#003972|#ffe74a|plain|Marcantonio Bentegodi|31|71
Cremonese|CRE|#e30613|#9aa0a6|stripes|Giovanni Zini|15.2|71
Pisa|PIS|#0a2a6b|#1c1c1c|stripes|Arena Garibaldi|12.5|70
Palermo|PAL|#f3a6c0|#1c1c1c|plain|Renzo Barbera|36.4|71
Catanzaro|CTZ|#d8232a|#ffd200|stripes|Nicola Ceravolo|14.7|67
Modena|MOD|#ffd500|#14317c|plain|Alberto Braglia|21.1|67
Cesena|CES|#ffffff|#1c1c1c|plain|Dino Manuzzi|20.2|66
Empoli|EMP|#00579c|#ffffff|plain|Carlo Castellani|16.3|67
Sampdoria|SAM|#1b5497|#ffffff|hoops|Luigi Ferraris|33.2|67
Juve Stabia|JST|#fcd116|#0a2a6b|stripes|Romeo Menti|7.6|65
Avellino|AVE|#1c7a3e|#ffffff|plain|Partenio-Lombardi|18.2|65
Südtirol|SUD|#ffffff|#d8232a|plain|Stadio Druso|5.5|65
Padova|PAD|#ffffff|#d8232a|plain|Euganeo|32.4|64
Mantova|MAN|#ffffff|#d8232a|sash|Danilo Martelli|14.9|64
Carrarese|CRR|#6fb7e6|#ffd200|plain|Dei Marmi|5.5|64
Virtus Entella|ENT|#7cc3ea|#ffffff|stripes|Comunale Chiavari|5.5|64
Vicenza|VIC|#d8232a|#ffffff|stripes|Romeo Menti|12|65
Benevento|BEN|#d8232a|#ffd200|stripes|Ciro Vigorito|16.9|65
Ascoli|ASC|#1c1c1c|#ffffff|stripes|Cino e Lillo Del Duca|11.3|63
Arezzo|ARE|#8a1538|#ffffff|plain|Città di Arezzo|13.1|63`] },
  ger: { n: 'Germany', d: ['Bundesliga', '2. Bundesliga'], pr: 2, flag: ['#1c1c1c', '#dd0000', '#ffce00'],
    first: 'Lukas Leon Jonas Felix Maximilian Niklas Tim Florian Jan Philipp Moritz Tobias Julian Fabian Paul Finn Nico Emre Kerem Marvin', last: 'Becker Vogel Krause Weiss Lang Winter Brandt Keller Sommer Roth Busch Kuhn Pohl Engel Horn Voigt Sauer Arnold Seidel Yilmaz Kaya Demir Lorenz',
    t: [`Bayern Munich|FCB|#dc052d|#ffffff|plain|Allianz Arena|75|88
Borussia Dortmund|BVB|#fde100|#1c1c1c|plain|Westfalenstadion|81.4|82
Bayer Leverkusen|B04|#e32221|#1c1c1c|plain|BayArena|30.2|81
RB Leipzig|RBL|#ffffff|#dd0741|plain|Red Bull Arena|47.8|81
VfB Stuttgart|VFB|#ffffff|#e32219|hoops|MHPArena|60.4|80
Eintracht Frankfurt|SGE|#1c1c1c|#e1000f|stripes|Deutsche Bank Park|59.5|79
Hoffenheim|TSG|#1961b5|#ffffff|plain|PreZero Arena|30.2|79
SC Freiburg|SCF|#d00f1f|#ffffff|plain|Europa-Park Stadion|34.7|78
Mainz 05|M05|#ed1c24|#ffffff|plain|Mewa Arena|33.3|76
Mönchengladbach|BMG|#ffffff|#1c1c1c|plain|Borussia-Park|54|76
Union Berlin|FCU|#eb1923|#ffffff|plain|Alte Försterei|22|75
Werder Bremen|SVW|#1d9053|#ffffff|plain|Weserstadion|42.1|75
FC Augsburg|FCA|#ffffff|#ba3733|plain|WWK Arena|30.7|75
1. FC Köln|KOE|#ffffff|#ed1c24|plain|RheinEnergieStadion|50|75
Hamburger SV|HSV|#ffffff|#0a3f86|plain|Volksparkstadion|57|75
Schalke 04|S04|#004d9d|#ffffff|plain|Veltins-Arena|62.3|73
SV Elversberg|ELV|#1c1c1c|#ffffff|plain|Ursapharm-Arena|10|71
SC Paderborn|SCP|#0a4da2|#1c1c1c|stripes|Home Deluxe Arena|15|71`,
`VfL Wolfsburg|WOB|#65b32e|#ffffff|plain|Volkswagen Arena|30|74
FC St. Pauli|STP|#6b4423|#ffffff|plain|Millerntor-Stadion|29.5|72
1. FC Heidenheim|FCH|#e2001a|#003b79|plain|Voith-Arena|15|71
Hannover 96|H96|#c8202f|#1c1c1c|plain|Heinz von Heiden Arena|49|70
Hertha BSC|BSC|#005ca9|#ffffff|stripes|Olympiastadion|74.5|70
Darmstadt 98|D98|#0055a4|#ffffff|plain|Merck-Stadion|17.8|69
1. FC Kaiserslautern|FCK|#d1001f|#ffffff|plain|Fritz-Walter-Stadion|49.3|68
1. FC Nürnberg|FCN|#8a0f22|#1c1c1c|plain|Max-Morlock-Stadion|50|68
Karlsruher SC|KSC|#0051a5|#ffffff|plain|BBBank Wildpark|34.3|67
VfL Bochum|BOC|#005ba1|#ffffff|plain|Vonovia Ruhrstadion|26|68
Holstein Kiel|KSV|#0060a9|#ffffff|plain|Holstein-Stadion|15|67
Arminia Bielefeld|DSC|#004e95|#ffffff|plain|SchücoArena|26.5|66
1. FC Magdeburg|FCM|#0a4da2|#ffffff|plain|Avnet Arena|30.1|66
Dynamo Dresden|SGD|#fcd116|#8a1b2e|plain|Rudolf-Harbig-Stadion|32.2|66
Greuther Fürth|SGF|#ffffff|#009a44|hoops|Sportpark Ronhof|16.6|65
Eintracht Braunschweig|EBS|#ffdc00|#1f4aa0|plain|Eintracht-Stadion|23.3|65
Energie Cottbus|FCE|#e2001a|#ffffff|plain|Stadion der Freundschaft|22.5|64
VfL Osnabrück|OSN|#5b2a86|#ffffff|plain|Bremer Brücke|16|64`] },
  fra: { n: 'France', d: ['Ligue 1', 'Ligue 2'], pr: 2, flag: ['#0055a4', '#ffffff', '#ef4135'], v: 1,
    first: 'Antoine Hugo Lucas Théo Jules Enzo Mathis Nathan Maxime Kylian Adrien Bastien Romain Clément Yanis Ibrahim Moussa Rayan Axel Corentin', last: 'Blanc Dubois Laurent Moreau Girard Lefort Mercier Renard Fournier Garnier Chevalier Marchand Diallo Traoré Koné Sarr Camara Faure Roussel Perrin Barbier Colin Leroux',
    t: [`Paris Saint-Germain|PSG|#0a2d5e|#da291c|plain|Parc des Princes|48|88
Marseille|OM|#ffffff|#2faee0|plain|Vélodrome|67.4|80
Monaco|ASM|#e51b22|#ffffff|halves|Louis II|16.4|79
Lyon|OL|#ffffff|#1b3f94|plain|Groupama Stadium|59.2|79
Lille|LIL|#e01e13|#20325f|plain|Pierre-Mauroy|50|79
Lens|RCL|#e30613|#ffd400|stripes|Bollaert-Delelis|38.2|79
Strasbourg|RCS|#009fe3|#ffffff|plain|La Meinau|32|78
Rennes|REN|#e2001a|#1c1c1c|plain|Roazhon Park|29.8|78
Toulouse|TFC|#5b2a86|#ffffff|plain|Stadium de Toulouse|33.2|75
Nice|NIC|#d8232a|#1c1c1c|stripes|Allianz Riviera|36.2|75
Paris FC|PFC|#0b1f4b|#5bb5e8|plain|Jean-Bouin|19.9|75
Brest|SB29|#e2001a|#ffffff|plain|Francis-Le Blé|15.2|74
Lorient|FCL|#f58113|#1c1c1c|plain|Moustoir|18|74
Angers|SCO|#1c1c1c|#ffffff|stripes|Raymond-Kopa|18.8|72
Auxerre|AJA|#ffffff|#0072bc|plain|Abbé-Deschamps|18.5|72
Le Havre|HAC|#7cc3ea|#14233f|halves|Stade Océane|25.2|72
Troyes|TRO|#1f5fae|#ffffff|plain|Stade de l'Aube|20.4|71
Le Mans|MUC|#d8232a|#ffd200|plain|Marie-Marvingt|25|69`,
`Nantes|NAN|#fcd405|#00843d|plain|La Beaujoire|35.3|71
Metz|MET|#6e0f12|#ffffff|plain|Saint-Symphorien|28.8|70
Saint-Étienne|STE|#009a44|#ffffff|plain|Geoffroy-Guichard|42|71
Reims|SDR|#d8232a|#ffffff|plain|Auguste-Delaune|21|69
Montpellier|MHS|#0f2d59|#f36f21|plain|La Mosson|22|68
Red Star|RED|#0a7a3e|#ffffff|plain|Stade Bauer|10|67
Guingamp|EAG|#d8232a|#1c1c1c|plain|Roudourou|19|66
Rodez|ROD|#b5122b|#ffd200|plain|Paul-Lignon|5.9|66
Annecy|ANN|#d8232a|#ffffff|plain|Parc des Sports|15.7|65
Dunkerque|USL|#0a4da2|#ffffff|plain|Marcel-Tribut|4.9|65
Pau FC|PAU|#ffd200|#0a2a6b|plain|Nouste Camp|4|65
Grenoble|GF3|#0a4da2|#ffffff|plain|Stade des Alpes|20.1|64
Clermont|CLF|#8a1538|#0a2a6b|plain|Gabriel-Montpied|11.9|64
Laval|LAV|#f58113|#1c1c1c|plain|Francis-Le Basser|11|64
Nancy|NCY|#ffffff|#d8232a|sash|Marcel-Picot|20|64
Boulogne|USB|#d8232a|#1c1c1c|stripes|Stade de la Libération|9.5|63
Dijon|DFC|#d8232a|#ffffff|plain|Gaston-Gérard|15.5|63
Sochaux|FCS|#ffd200|#0a2a6b|plain|Auguste-Bonal|20|64`] }
};
const RESERVES = ['Real Sociedad B', 'Celta Fortuna']; // reserve sides may not go up
/* everything else that names something real. tools/build_invented.py swaps this whole file for one with invented names, so keep real names out of the other files */
const WORLD = {
  save: 'touchline-save-1', code: 'TOUCHLINE1.', real: true, euro: { cl: ['Champions League', 'Champions'], el: ['Europa League', 'Europa'] },
  intro: 'Real clubs in their 2026–27 divisions. Personalities, ratings and everything that happens are fiction.', pick: 'Choose a real club to replace.', back: 'Back to real clubs',
  credit: '<p class="sm dim">Squads: <a href="https://huggingface.co/datasets/minmaxxxer/transfermarkt-player-market-values-2026-11">Transfermarkt player values, November 2026</a> by minmaxxxer, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, adapted. Second divisions: <a href="https://en.wikipedia.org/">Wikipedia</a> club pages, December 2026, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. Ratings are our estimates. Personalities, results and events are fiction. Not endorsed by any club, league or player.</p>'
};
const HOME_CUP = { eng: ['FA Cup', 'Wembley Stadium'], esp: ['Copa del Rey', 'Neutral ground'], ita: ['Coppa Italia', 'Stadio Olimpico'], ger: ['DFB-Pokal', 'Olympiastadion'], fra: ['Coupe de France', 'Stade de France'] }; // the cup of each country, and where its final is played
