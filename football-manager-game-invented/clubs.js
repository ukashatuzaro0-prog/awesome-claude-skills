/* Made by tools/build_invented.py. Do not edit. Every club, ground and person here is invented.
   Club line: name | short | shirt | second colour | pattern | ground | capacity in thousands | squad rating */
const LEAGUES = {
  eng: { n: 'England', d: ['First Division', 'Second Division'], pr: 3, flag: ['#ffffff', '#c8202f', '#ffffff'],
    first: 'Jack Harry Tom Callum Ben Lewis Kyle Reece Mason Jordan Alfie Charlie Josh Tyler Declan Nathan Marcus Ollie Connor Rhys Ewan Toby Freddie Joel Aaron Dylan Ellis Kieran', last: 'Archer Barlow Dawes Ellisham Frostwick Hale Ingram Jarvis Kettley Lowther Marsham Nolan Oakes Prycewell Rowntree Tatham Vancey Wardlow Osei Mensah Afolabi Birchall Cottam Draycott Egerton Fairhurst Gorton Hebden Inskip Kershaw Lomax Mawdsley Nuttall Ogden Pemberley Quarmby Ramsden Sugden Thackray Unsworth Varley Whitlam Yardley Ashcroft',
    t: [`Copperhythe|COP|#0f8a8a|#d9d9d9|hoops|Priory Meadow|58.1|87
Ashmarrow|ASH|#f47b20|#8b1e2d|hoops|Beacon Meadow|57.9|86
Zealmoor Town|ZEA|#6cabdd|#0057b8|stripes|Tanner Street|62.4|86
Brackenwyke Rovers|BRA|#1c1c1c|#6cabdd|halves|Mill Park|67.2|85
Greyhithe City|GRE|#f47b20|#132257|stripes|Ferry Park|66.8|83
Oakhollow Town|OAK|#0057b8|#6cabdd|plain|The Harbour Ground|55.0|84
Eastermoor City|EAS|#ffffff|#c8202f|stripes|Weaver Street|44.4|82
Elmswold Town|ELM|#f47b20|#0f8a8a|sash|Mill Meadow|43.9|82
Fenwold Town|FEN|#fdc52f|#0f8a8a|plain|Chapel Road|43.1|82
Barrowick United|BAR|#f47b20|#8b1e2d|stripes|Lantern Lane|35.4|81
Wrenhythe|WRE|#fdc52f|#5b2d90|hoops|Larch Street|43.7|81
Saltmarrow|SAL|#fdc52f|#132257|plain|Cooper Park|34.1|81
Yarrowgate United|YAR|#f47b20|#132257|plain|Cooper Street|41.0|80
Hollowmere|HOL|#fdc52f|#6c1d45|plain|Kiln Lane|30.0|79
Thornhythe Athletic|THO|#ffffff|#6c1d45|halves|Saddler Road|32.0|78
Ravensholt United|RAV|#6cabdd|#8b1e2d|hoops|Beacon Road|23.4|78
Marrowdale City|MAR|#f47b20|#0f8a8a|stripes|Foundry Lane|21.7|77
Irongate Albion|IRO|#c8202f|#d9d9d9|plain|The Quarry Ground|21.1|76
Netherwyke|NET|#d9d9d9|#6c1d45|stripes|Foundry Park|17.1|75
Tidewick Athletic|TID|#6cabdd|#1c1c1c|stripes|Signal Street|12.7|75`,
`Larkhythe|LAR|#6cabdd|#1c1c1c|stripes|Quarry Meadow|38.6|77
Umberwold|UMB|#d9d9d9|#0b6b35|plain|Hawthorn Park|44.7|77
Westerhythe|WES|#f47b20|#0057b8|stripes|Station Street|49.2|76
Northwold Rangers|NOR|#c8202f|#6cabdd|plain|Chapel Park|47.9|75
Stagmarrow|STA|#fdc52f|#1c1c1c|plain|The Boathouse Ground|46.1|73
Millhythe|MIL|#f47b20|#0f8a8a|plain|Weaver Lane|34.8|74
Priorswyke|PRI|#0b6b35|#d9d9d9|plain|Market Street|43.1|72
Kelbridge United|KEL|#1c1c1c|#6cabdd|plain|Larch Lane|37.2|72
Dunmarsh Rovers|DUN|#8b1e2d|#fdc52f|plain|Ferry Lane|39.8|71
Calderhythe|CAL|#f47b20|#6c1d45|stripes|Colliery Meadow|37.4|69
Underwold|UND|#f47b20|#0b6b35|hoops|Kiln Meadow|25.4|69
Aldermere City|ALD|#fdc52f|#0b6b35|plain|Harbour Meadow|28.1|68
Quarrymouth|QUA|#0057b8|#ffffff|stripes|The Foundry Ground|30.6|68
Foxmarrow|FOX|#5b2d90|#ffffff|stripes|Colliery Road|20.7|67
Kingsmarrow|KIN|#6c1d45|#d9d9d9|plain|Market Lane|21.2|66
Rookhythe Town|ROO|#ffffff|#0057b8|plain|Abbey Street|20.4|65
Dovermoor Athletic|DOV|#0b6b35|#ffffff|stripes|Harbour Road|21.5|64
Ottermoor|OTT|#f47b20|#6c1d45|hoops|The Tanner Ground|15.3|64
Pellgate Wanderers|PEL|#0b6b35|#f47b20|stripes|Colliery Street|14.3|64
Garrowby United|GAR|#0b6b35|#fdc52f|stripes|Saddler Park|12.1|62
Whinmoor Vale|WHI|#8b1e2d|#fdc52f|plain|Harbour Park|11.4|63
Lindenwyke Albion|LIN|#6cabdd|#0b6b35|hoops|The Beacon Ground|10.2|62
Veldon Town|VEL|#0057b8|#f47b20|plain|The Mill Ground|11.1|60
Halvershaw|HAL|#6c1d45|#ffffff|sash|The Larch Ground|8.4|60`] },
  esp: { n: 'Spain', d: ['First Division', 'Second Division'], pr: 3, flag: ['#c60b1e', '#ffc400', '#c60b1e'],
    first: 'Alejandro Pablo Javier Diego Sergio Adrián Iker Hugo Álvaro Marcos Raúl Rubén Mario Jorge Unai Iván Carlos David Óscar Gonzalo Aitor Samuel Rodrigo Bruno Nicolás Darío Gael Izan', last: 'Navarrete Ortellado Reyero Vidalgo Castrillo Molinero Serranillo Camporro Vegazo Canaleja Prietas Herrerías Lozanillo Gallardón Aguirrebeña Peñarroja Santanero Rivaslópez Bravosol Solerón Ibarreta Montesinos Barrientos Carrizo Escalante Fonseca Galarza Hinojosa Jurado Lucena Manzanares Olmedilla Pacheco Quiroga Robledo Salcedo Tejada Ugarte Valcárcel Zambrano Belmontaner Cifuentes Ledesma',
    t: [`Castañar CF|CAS|#ffffff|#0f8a8a|plain|Estadio Nuevo Acequia|74.7|84
Isla Mayorga|ISL|#0b6b35|#ffffff|plain|Estadio Alameda|75.3|84
Fuenteblanca|FUE|#5b2d90|#6cabdd|stripes|Estadio Municipal Naranjo|69.1|82
Real Almenara|ALM|#d9d9d9|#0f8a8a|hoops|Estadio Nuevo Pinar|50.3|81
Sotogrande del Mar|SOT|#1c1c1c|#fdc52f|plain|Campo Alameda|50.4|80
Fuentemar|FUN|#ffffff|#6c1d45|stripes|Campo Olivar|51.0|78
Marisma CF|MAR|#132257|#d9d9d9|plain|Estadio Bodega|56.7|78
Villamolino|VIL|#c8202f|#ffffff|stripes|Estadio Romero|42.0|76
Santa Marea CF|SAN|#ffffff|#0b6b35|stripes|Campo Azahar|37.9|74
Castroluna|CAT|#fdc52f|#c8202f|stripes|Estadio Encinar|42.9|74
Olivarejo|OLI|#fdc52f|#6c1d45|sash|Estadio Azahar|40.7|73
Colinas CF|COL|#6cabdd|#0f8a8a|halves|Campo Encinar|31.5|72
Monteluna|MON|#fdc52f|#0b6b35|stripes|Campo Castaño|33.0|72
Llano Verde|LLA|#ffffff|#0057b8|plain|Estadio Municipal Olivar|26.2|71
Campoviejo|CAM|#d9d9d9|#5b2d90|sash|Estadio Nuevo Molino|29.7|71
Alcazaba CF|ALC|#ffffff|#0b6b35|plain|Estadio Naranjo|19.9|71
Torrequinta|TOR|#fdc52f|#6c1d45|plain|Estadio Nuevo Laurel|16.2|69
Cerro Alto|CER|#f47b20|#c8202f|plain|Campo Bodega|18.6|70
Valdeplata|VAL|#ffffff|#1c1c1c|plain|Campo Naranjo|15.4|68
Villarosa CD|VIA|#ffffff|#0f8a8a|stripes|Estadio Jazmín|11.7|67`,
`Aldealuna|ALD|#c8202f|#d9d9d9|hoops|Estadio Pinar|35.0|71
Unión Sierraverde|SIE|#0f8a8a|#6cabdd|stripes|Campo Faro|34.2|70
Campoluna|CAP|#5b2d90|#f47b20|stripes|Estadio Poniente|34.6|70
Dehesa Alta|DEH|#ffffff|#c8202f|plain|Estadio Nuevo Almendro|27.8|69
Valdemora CF|VAD|#ffffff|#132257|stripes|Estadio Nuevo Mirador|27.8|69
Montesol CF|MOT|#1c1c1c|#fdc52f|stripes|Campo Molino|25.4|67
Palmeral CD|PAL|#f47b20|#0057b8|hoops|Campo Tomillo|20.5|67
Deportivo Encina|ENC|#fdc52f|#1c1c1c|plain|Estadio Municipal Jazmín|25.8|67
Peñalosa|PEN|#132257|#fdc52f|plain|Estadio Municipal Bodega|24.8|65
Navalmar CD|NAV|#5b2d90|#f47b20|plain|Estadio Tomillo|20.3|64
Costablanca CF|COS|#f47b20|#1c1c1c|plain|Estadio Nuevo Encinar|16.9|65
Puentenuevo|PUE|#fdc52f|#0057b8|plain|Estadio Municipal Almendro|15.7|63
Deportivo Arenal|ARE|#d9d9d9|#8b1e2d|sash|Estadio Olivar|17.1|63
Brisamar|BRI|#fdc52f|#0b6b35|plain|Estadio Municipal Tomillo|18.3|62
Tierra Roja CF|TIE|#ffffff|#6c1d45|stripes|Estadio Nuevo Bodega|11.5|63
Unión Olmedar|OLM|#ffffff|#5b2d90|plain|Estadio Nuevo Lucero|12.7|62
Riosoto|RIO|#132257|#6cabdd|stripes|Estadio Mirador|11.8|61
Puerto Alegre CD|PUR|#132257|#fdc52f|plain|Estadio Nuevo Tomillo|10.8|62
Vegarrubia|VEG|#5b2d90|#fdc52f|stripes|Estadio Municipal Pinar|9.4|60
Atlético Torrealba|ATL|#fdc52f|#6c1d45|stripes|Campo Jazmín|6.4|60
Río Claro|RIC|#132257|#ffffff|sash|Estadio Nuevo Retama|6.6|60
Robledal CD|ROB|#6cabdd|#c8202f|plain|Estadio Ribera|4.9|58`] },
  ita: { n: 'Italy', d: ['First Division', 'Second Division'], pr: 3, flag: ['#009246', '#ffffff', '#ce2b37'], v: 1,
    first: 'Marco Luca Matteo Andrea Lorenzo Davide Simone Alessandro Riccardo Tommaso Nicolò Filippo Gabriele Pietro Giacomo Stefano Federico Edoardo Samuele Emanuele Dario Elia Fabio Giulio Ivan Leonardo Mattia Paolo', last: 'Bianchedda Contarello Ferrigno Romanelli Grecolini Marinetti Costantini Galluzzo Rizzardi Lombardini Morettini Barberis Fontanella Santori Marianello Rinaldini Carusotto Ferrarotti Gallieri Martinazzo Leonetti Longhini Gentilini Abbiati Bellandi Cortinovis Dallara Ermini Falconieri Guidetti Iannone Landucci Manfredi Nardini Olivieri Pellizzoni Quaranta Raimondi Salvadori Tedesco Ubaldi Venturi Zanetello',
    t: [`Montegrigio|MON|#ffffff|#132257|plain|Campo Platani|63.9|82
Borgo Sereno|BOR|#f47b20|#5b2d90|plain|Stadio dei Pioppi|71.4|82
Altacosta|ALT|#c8202f|#6cabdd|stripes|Stadio dei Ginepri|68.4|81
Acquaviva Nord|ACQ|#5b2d90|#6cabdd|plain|Campo Ginepri|44.0|81
Pratofermo|PRA|#d9d9d9|#5b2d90|plain|Stadio dei Allori|55.7|80
Campodoro Calcio|CAM|#1c1c1c|#f47b20|plain|Stadio Comunale Pioppi|41.3|80
Montecorvo|MOT|#0b6b35|#ffffff|stripes|Stadio dei Noccioli|53.7|78
Virtus Olmeto|OLM|#132257|#f47b20|plain|Stadio dei Pini|42.3|78
Casalvento|CAS|#6cabdd|#1c1c1c|stripes|Stadio Comunale Cipressi|38.4|77
Portovento|POR|#c8202f|#fdc52f|hoops|Stadio Comunale Larici|36.0|76
Pontelungo|PON|#0057b8|#6cabdd|stripes|Stadio Oleandri|31.1|75
Terranera|TER|#d9d9d9|#c8202f|halves|Stadio Gelsi|31.6|75
Roccamora|ROC|#f47b20|#8b1e2d|plain|Campo Faggi|34.0|74
Virtus Collerosso|COL|#132257|#6cabdd|stripes|Stadio Comunale Tigli|31.2|73
Aurora Valchiara|AUR|#1c1c1c|#f47b20|plain|Stadio Lecci|21.7|73
Rivalta Marina|RIV|#f47b20|#5b2d90|plain|Stadio Comunale Platani|24.1|72
Torrechiara|TOR|#fdc52f|#0057b8|hoops|Stadio dei Limoni|15.5|72
Ginestra Calcio|GIN|#6cabdd|#0f8a8a|stripes|Stadio Comunale Aranci|16.4|71
Portogrigio|POT|#6c1d45|#fdc52f|halves|Stadio dei Castagni|11.1|70
Lagoverde|LAG|#1c1c1c|#6cabdd|stripes|Campo Ulivi|9.2|69`,
`Vallombra|VAL|#8b1e2d|#fdc52f|halves|Stadio Comunale Limoni|35.6|70
Solevante|SOL|#1c1c1c|#fdc52f|plain|Stadio dei Mandorli|23.0|68
Isolabruna|ISO|#0f8a8a|#fdc52f|plain|Stadio dei Tigli|30.4|67
Unione Serrano|UNI|#d9d9d9|#c8202f|stripes|Campo Castagni|23.3|67
San Ferruccio|SAN|#6cabdd|#8b1e2d|plain|Campo Limoni|28.1|66
Nuova Selvara|NUO|#5b2d90|#f47b20|plain|Campo Tigli|25.3|66
Cimabella|CIM|#132257|#f47b20|plain|Stadio Pini|21.1|65
Collefiorito|COE|#0b6b35|#ffffff|halves|Stadio Comunale Lecci|22.6|64
Rocca Marea|ROA|#132257|#6cabdd|plain|Stadio dei Larici|16.9|63
Belmare|BEL|#d9d9d9|#132257|stripes|Stadio Mandorli|19.1|62
Valdoria|VAD|#6cabdd|#0f8a8a|stripes|Stadio Ginepri|16.9|62
Castelnebbia|CAT|#0057b8|#fdc52f|plain|Campo Salici|15.8|61
Vignalta|VIG|#fdc52f|#c8202f|plain|Stadio Faggi|11.5|62
Pietralba|PIE|#0b6b35|#d9d9d9|sash|Stadio Comunale Gelsi|14.1|60
Fiumelatte|FIU|#132257|#ffffff|plain|Stadio Comunale Ulivi|9.7|60
Fontescura|FON|#f47b20|#132257|plain|Campo Ciliegi|11.2|60
Marechiaro Calcio|MAR|#d9d9d9|#6c1d45|stripes|Stadio Tigli|8.7|59
Castelbruno|CAE|#d9d9d9|#0b6b35|plain|Stadio dei Platani|8.9|59
Sassomarino|SAS|#0057b8|#fdc52f|plain|Stadio Comunale Ciliegi|6.0|58
Montefiore Calcio|MOE|#8b1e2d|#d9d9d9|plain|Stadio Salici|5.0|59`] },
  ger: { n: 'Germany', d: ['First Division', 'Second Division'], pr: 2, flag: ['#1c1c1c', '#dd0000', '#ffce00'],
    first: 'Lukas Leon Jonas Felix Maximilian Niklas Tim Florian Jan Philipp Moritz Tobias Julian Fabian Paul Finn Nico Emre Kerem Marvin Anton Bastian Dominik Erik Henrik Jannis Linus Oskar', last: 'Beckmannshof Vogelsang Krausewald Weissinger Langhoff Winterfeld Brandtner Kellerhals Sommerfeld Rothmund Buschkamp Kuhnert Pohlmann Engelbrecht Hornung Voigtländer Sauerbrey Arnheim Seidelmann Yildirim Kayahan Demirtas Lorenzen Ahlers Bromberg Cordes Dettmer Ehlers Friedrichsen Gruber Hillebrand Isenberg Jessen Kröger Lüders Mertens Niemann Osterloh Petersen Quandt Reimerdes Struck Tiedemann Uhlig Westphal',
    t: [`Borussia Altmark|BOR|#f47b20|#6c1d45|stripes|Birkenhain-Stadion|64.8|83
Westerkoog|WES|#ffffff|#1c1c1c|stripes|Stadion am Hafentor|74.4|82
SV Kaltenbrunn|KAL|#f47b20|#0f8a8a|halves|Turmberg-Stadion|64.9|81
SV Falkenbrück|FAL|#ffffff|#c8202f|plain|Seeufer-Park|59.7|81
TuS Birkenfurt|BIR|#132257|#f47b20|plain|Mühlenweg-Stadion|62.6|80
FC Marienfurt|MAR|#8b1e2d|#fdc52f|stripes|Stadion am Wiesengrund|55.1|78
SV Ahrental|AHR|#d9d9d9|#6c1d45|stripes|Birkenhain-Park|53.8|77
FC Hohenwald|HOH|#ffffff|#6c1d45|plain|Kranich-Stadion|44.3|77
Moorstadt 07|MOO|#d9d9d9|#132257|plain|Sonnenhang-Park|47.4|75
TSV Goldbach-Ried|GOL|#ffffff|#5b2d90|plain|Weinberg-Arena|50.3|75
Neuenthal 11|NEU|#0057b8|#6cabdd|sash|Stadion am Lindenhof|45.0|74
VfL Bergstetten|BER|#d9d9d9|#0057b8|hoops|Stadion am Ziegelhof|32.7|73
FC Weidenbrunn|WEI|#0057b8|#fdc52f|sash|Sonnenhang-Arena|25.5|72
Viktoria Heidmoor|VIK|#fdc52f|#5b2d90|stripes|Ziegelhof-Stadion|33.0|70
FC Wolkenstein|WOL|#f47b20|#0b6b35|sash|Rosengarten-Arena|24.4|70
Grünwalder Löwen|GRU|#ffffff|#0b6b35|hoops|Hopfen-Stadion|22.7|69
Fortuna Mühltal|FOR|#6cabdd|#c8202f|stripes|Kastanien-Stadion|16.5|68
Union Kiesberg|KIE|#c8202f|#f47b20|plain|Fuchsbau-Park|10.7|67`,
`VfB Tannhof|TAN|#fdc52f|#c8202f|plain|Stadion am Brunnen|41.4|71
SC Hagenfels|HAG|#c8202f|#6cabdd|sash|Brunnen-Park|46.9|70
SV Adlerhorst|ADL|#5b2d90|#fdc52f|sash|Uhlenhorst-Park|47.5|69
VfB Steinhafen|STE|#d9d9d9|#132257|hoops|Stadion am Sonnenhang|45.8|68
VfL Osterwald|OST|#6cabdd|#1c1c1c|stripes|Ziegelhof-Arena|35.0|67
TSV Lindenau am See|LIN|#0f8a8a|#6cabdd|plain|Sonnenhang-Stadion|34.1|66
FC Nordhaven|NOR|#ffffff|#0057b8|hoops|Weinberg-Stadion|42.9|66
Sturmhaven|STU|#132257|#fdc52f|hoops|Lindenhof-Park|29.8|65
SpVgg Rabenstein|RAB|#ffffff|#8b1e2d|plain|Fuchsbau-Arena|35.8|64
Eisenfurt 04|EIS|#132257|#d9d9d9|hoops|Stadion am Birkenhain|31.3|63
FC Schwarzensee|SCH|#6c1d45|#ffffff|sash|Eichenwall-Arena|25.0|62
Union Silbertal|SIL|#ffffff|#0057b8|stripes|Uhlenhorst-Arena|20.9|64
Kupferberg 09|KUP|#132257|#ffffff|plain|Schleusen-Stadion|24.0|63
FC Rotwalden|ROT|#c8202f|#d9d9d9|stripes|Mühlenweg-Arena|21.6|62
SC Finkenau|FIN|#d9d9d9|#c8202f|halves|Fuchsbau-Stadion|15.2|62
FC Uferstadt|UFE|#c8202f|#6cabdd|stripes|Hopfen-Park|13.9|60
TSV Dornbach|DOR|#ffffff|#1c1c1c|plain|Eichenwall-Park|12.1|60
SV Drachenberg|DRA|#6cabdd|#0f8a8a|plain|Schleusen-Park|7.2|60`] },
  fra: { n: 'France', d: ['First Division', 'Second Division'], pr: 2, flag: ['#0055a4', '#ffffff', '#ef4135'], v: 1,
    first: 'Antoine Hugo Lucas Théo Jules Enzo Mathis Nathan Maxime Adrien Bastien Romain Clément Yanis Ibrahim Moussa Rayan Axel Corentin Arthur Baptiste Damien Étienne Florent Guillaume Loïc Noah Quentin', last: 'Blanchet Duboscq Laurençon Morellon Girardeau Lefortier Merceron Renardière Fournil Garnelle Chevrolat Marchandise Diakhaté Trabelsi Konaté-Roy Sarrazin Camaret Faurissol Rousselin Perrineau Barbichon Colinet Lerouvier Aubertin Bonnefoy Charpentier Delacourt Esnault Ferrand Gauthereau Hamelin Imbert Jacquemin Lacombe Maillard Nivelle Orsini Pasquier Quénard Rambert Savary Thévenet Vasseur Yvon',
    t: [`US Landeverte|LAN|#0057b8|#d9d9d9|stripes|Stade Municipal Chênaie|63.9|83
Montclair-les-Pins|MON|#0f8a8a|#fdc52f|stripes|Parc Lavande|61.6|82
Chantemer|CHA|#0b6b35|#6cabdd|plain|Stade Municipal Verrerie|51.8|81
AS Montrivière|MOT|#6cabdd|#6c1d45|plain|Stade de la Tuilerie|52.4|81
AS Pierrelune|PIE|#6cabdd|#8b1e2d|hoops|Stade Municipal Lavande|41.1|80
Belleroche|BEL|#c8202f|#d9d9d9|halves|Parc Fontaine|33.9|78
FC Rochebelle|ROC|#6cabdd|#0f8a8a|plain|Stade Municipal Prairie|45.7|78
FC Hautbois|HAU|#d9d9d9|#5b2d90|plain|Stade Municipal Lagune|38.5|77
Val-Doré FC|VAL|#fdc52f|#0b6b35|hoops|Stade Municipal Falaise|31.4|75
Grandchêne FC|GRA|#0f8a8a|#d9d9d9|stripes|Stade Municipal Jetée|30.6|74
Stade Fermanois|FER|#fdc52f|#1c1c1c|hoops|Parc Colline|29.9|74
Union Roquefeuil|ROQ|#f47b20|#0f8a8a|plain|Stade Municipal Peupleraie|25.2|72
Stade Clairvent|CLA|#8b1e2d|#f47b20|halves|Stade Municipal Colline|23.7|72
Vieuxport|VIE|#fdc52f|#132257|plain|Stade Fontaine|21.1|71
Villeneige|VIL|#8b1e2d|#fdc52f|hoops|Stade Chênaie|18.1|69
Port-Azur|POR|#d9d9d9|#8b1e2d|stripes|Stade Municipal Garenne|15.6|68
FC Chantebise|CHN|#d9d9d9|#1c1c1c|plain|Stade Roseraie|11.0|68
Étoile Morvalles|ETO|#d9d9d9|#1c1c1c|stripes|Stade Municipal Cascade|11.0|67`,
`AS Corbelune|COR|#5b2d90|#f47b20|halves|Stade Falaise|28.8|67
Racing Aiguebrune|AIG|#c8202f|#6cabdd|stripes|Stade Forge|34.4|67
FC Longuemare|LON|#fdc52f|#0057b8|plain|Parc Garenne|25.6|68
Belleval-Océan|BEE|#f47b20|#8b1e2d|plain|Parc Jetée|31.3|66
FC Sainte-Aubière|SAI|#8b1e2d|#6cabdd|stripes|Stade Municipal Vigneraie|26.2|66
Stade Marégris|MAR|#f47b20|#132257|hoops|Parc Roseraie|23.7|66
Saint-Orvin|SAN|#132257|#6cabdd|stripes|Stade de la Vigneraie|18.0|64
Rochecourbe|ROH|#6cabdd|#1c1c1c|stripes|Stade de la Garenne|18.3|63
US Beaurivage|BEA|#0f8a8a|#f47b20|plain|Stade de la Lagune|17.3|63
AS Brumeval|BRU|#c8202f|#f47b20|stripes|Parc Clairière|20.7|63
Rivesable|RIV|#d9d9d9|#0f8a8a|hoops|Parc Forge|16.5|63
Olympique Valmarin|OLY|#ffffff|#0057b8|plain|Stade Tuilerie|12.8|61
Étoile Grandval|ETI|#f47b20|#c8202f|stripes|Stade de la Lavande|12.6|60
Noirmont-sur-Lac|NOI|#5b2d90|#d9d9d9|stripes|Parc Tuilerie|13.4|60
FC Moulinclair|MOU|#8b1e2d|#d9d9d9|hoops|Stade de la Prairie|11.8|60
Hautefontaine|HAT|#ffffff|#132257|plain|Parc Chênaie|7.2|60
Racing Boisfleuri|BOI|#fdc52f|#132257|stripes|Stade Lavande|7.8|59
US Verteplaine|VER|#f47b20|#5b2d90|stripes|Stade de la Roseraie|5.9|59`] }
};
const RESERVES = []; // reserve sides may not go up
const WORLD = {
  save: 'tl-invented-save-1', code: 'TOUCHLINEX1.', real: false, euro: { cl: ['Continental Cup', 'Continental'], el: ['Continental Shield', 'Shield'] },
  intro: 'Every club, league and player here is invented.', pick: 'Choose a club to replace.', back: 'Back to the clubs',
  credit: '<p class="sm dim">Every club, league, ground and player in this game is invented. Any likeness to a real one is chance.</p>'
};
const HOME_CUP = { eng: ['National Cup', 'National Stadium'], esp: ['National Cup', 'National Stadium'], ita: ['National Cup', 'National Stadium'], ger: ['National Cup', 'National Stadium'], fra: ['National Cup', 'National Stadium'] }; // the cup of each country, and where its final is played
