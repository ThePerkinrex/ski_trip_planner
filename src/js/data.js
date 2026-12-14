// Static reference data: resorts, slopes, ratings, prices, who fills each resort on holidays, and the season guide.
// Prices are approximate adult 1-day window prices (high season, 2025/26) and lodging is a rough
// per-person-per-night figure for a shared apartment. Always check the resort site before booking.
var SKI = window.SKI = window.SKI || {};

// region keys drive the month-by-month snow reliability curve below
SKI.RESORTS = [
  // ---------- Pyrenees, Spain ----------
  { id: "baqueira", name: "Baqueira Beret", country: "ES", area: "Val d'Aran, Lleida", region: "pyr-atl",
    lat: 42.6995, lon: 0.9343, base: 1500, top: 2610, km: 170, lifts: 36, lodging: 55, quality: 5,
    season: [12, 4], url: "https://www.baqueira.es",
    notes: "Spain's best all-rounder. The Aran valley catches Atlantic storms, so it often has the most snow in the Spanish Pyrenees. Beret is great for groups of mixed level; Bonaigua and Baciver have the steepest skiing. Expensive and very busy on puentes, so go midweek if you can." },
  // Formigal and Panticosa share one Aramón ticket but sit 25 minutes apart by road, so each is its own resort
  { id: "formigal", name: "Formigal", country: "ES", area: "Valle de Tena, Huesca", region: "pyr-atl",
    lat: 42.7742, lon: -0.3628, base: 1500, top: 2250, km: 143, lifts: 21, lodging: 40, quality: 4,
    season: [12, 4], url: "https://www.aramon.com",
    notes: "Huge, cruisy terrain and the best value of the big resorts. Exposed to wind, so check the wind forecast. Aramón's online prices are usually well below the window price. The après in Formigal and Sallent is lively. The ticket also covers Panticosa, 25 minutes away by car." },
  { id: "panticosa", name: "Panticosa", country: "ES", area: "Valle de Tena, Huesca", region: "pyr-atl",
    lat: 42.7237, lon: -0.2844, base: 1150, top: 2200, km: 35, lifts: 15, lodging: 40, quality: 3,
    season: [12, 4], url: "https://www.aramon.com",
    notes: "Smaller and more sheltered than Formigal, with a gondola up from the village and runs through the trees, handy on windy days. Same Aramón ticket as Formigal, 25 minutes away by car." },
  { id: "cerler", name: "Cerler", country: "ES", area: "Benasque, Huesca", region: "pyr-cen",
    lat: 42.5888, lon: 0.5372, base: 1500, top: 2630, km: 80, lifts: 19, lodging: 38, quality: 3.5,
    season: [12, 4], url: "https://www.aramon.com",
    notes: "High and quiet, with Benasque as a lovely base village. It has good snow reliability at the top, and the access road from the south is long." },
  { id: "astun-candanchu", name: "Astún-Candanchú", country: "ES", area: "Canfranc, Huesca", region: "pyr-atl",
    lat: 42.7889, lon: -0.5281, base: 1560, top: 2400, km: 101, lifts: 36, lodging: 35, quality: 4,
    season: [12, 4], url: "https://candanchu.com/es/forfait-conjunto-astun-candanchu",
    notes: "Two resorts 3 km apart with one shared pass. A shuttle bus links them in about 10 minutes, so treat them as one area. Astún has the modern lifts and a high base; Candanchú has the steeper, classic terrain. Jaca and Canfranc are good bases. Routes go to Candanchú, on the main road." },
  { id: "boi", name: "Boí Taüll", country: "ES", area: "Vall de Boí, Lleida", region: "pyr-cen",
    lat: 42.4766, lon: 0.8714, routeLat: 42.4791, routeLon: 0.8697, base: 2020, top: 2751, km: 45, lifts: 12, lodging: 35, quality: 3,
    season: [12, 4], url: "https://www.boitaullresort.com",
    notes: "It has the highest skiing in the Pyrenees, so snow holds late. Small, with Romanesque churches in the valley for a rest day." },
  { id: "portaine", name: "Port Ainé", country: "ES", area: "Pallars Sobirà, Lleida", region: "pyr-cen",
    lat: 42.4267, lon: 1.2003, routeLat: 42.4281, routeLon: 1.2082, base: 1650, top: 2440, km: 27, lifts: 7, lodging: 32, quality: 2.5,
    season: [12, 4], url: "https://www.portaine.cat",
    notes: "A good-value family resort. Combine it with Espot on the same Pallars pass." },
  { id: "espot", name: "Espot", country: "ES", area: "Pallars Sobirà, Lleida", region: "pyr-cen",
    lat: 42.5631, lon: 1.0858, routeLat: 42.5638, routeLon: 1.0925, base: 1500, top: 2320, km: 26, lifts: 7, lodging: 32, quality: 2.5,
    season: [12, 4], url: "https://www.espotesqui.cat",
    notes: "Small, wooded and pretty. Useful on stormy days when exposed resorts close lifts." },
  { id: "molina", name: "La Molina + Masella", country: "ES", area: "Cerdanya, Girona", region: "pyr-med",
    lat: 42.3400, lon: 1.9200, routeLat: 42.3351, routeLon: 1.9338, base: 1600, top: 2537, km: 141, lifts: 32, lodging: 40, quality: 3.5,
    season: [12, 4], url: "https://www.lamolina.cat",
    notes: "It is the closest big area to Barcelona, about 2h. It relies on snowmaking because Mediterranean storms are less frequent, and Masella's forested slopes keep snow well. It is packed at weekends." },
  { id: "portdelcomte", name: "Port del Comte", country: "ES", area: "Solsonès, Lleida", region: "pyr-med",
    lat: 42.1747, lon: 1.5594, base: 1700, top: 2400, km: 50, lifts: 15, lodging: 30, quality: 3,
    season: [12, 3], url: "https://www.portdelcomte.net",
    notes: "An easy day trip from Barcelona or Lleida with uncrowded midweek slopes. Snow can be thin in dry winters." },
  { id: "nuria", name: "Vall de Núria", country: "ES", area: "Ripollès, Girona", region: "pyr-med",
    lat: 42.3975, lon: 2.1525, routeLat: 42.3497, routeLon: 2.1611, base: 1964, top: 2252, km: 11, lifts: 6, lodging: 40, quality: 2,
    season: [12, 3], url: "https://www.valldenuria.cat",
    notes: "You can only reach it by rack railway from Queralbs. Drive times go to Queralbs, so add about 40 min for the train. Charming but tiny, and better for beginners or a scenic day." },
  { id: "vallter", name: "Vallter 2000", country: "ES", area: "Setcases, Girona", region: "pyr-med",
    lat: 42.4250, lon: 2.2650, base: 1950, top: 2535, km: 14, lifts: 7, lodging: 35, quality: 2,
    season: [12, 3], url: "https://www.vallter2000.com",
    notes: "High, small and windy, with Mediterranean snow that can be heavy. Ski it only after a good storm." },

  // ---------- Andorra ----------
  { id: "grandvalira", name: "Grandvalira", country: "AD", area: "Soldeu, Pas de la Casa", region: "pyr-cen",
    lat: 42.5767, lon: 1.6680, base: 1710, top: 2640, km: 210, lifts: 67, lodging: 40, quality: 5,
    season: [12, 4], url: "https://www.grandvalira.com",
    notes: "The biggest area in the Pyrenees, with excellent snowmaking and lift system. Stay in Soldeu or El Tarter for the best skiing. Pas de la Casa is the party base. Lodging and food are cheaper than Baqueira, and you can stock up on duty-free." },
  { id: "palarinsal", name: "Pal Arinsal", country: "AD", area: "La Massana, Andorra", region: "pyr-cen",
    lat: 42.5600, lon: 1.4900, routeLat: 42.5387, routeLon: 1.4924, base: 1550, top: 2560, km: 63, lifts: 30, lodging: 35, quality: 3.5,
    season: [12, 4], url: "https://www.palarinsal.com",
    notes: "Forested Pal is the place on bad-visibility days, and Arinsal has the snow park. Cheaper lodging in La Massana." },
  { id: "arcalis", name: "Ordino Arcalís", country: "AD", area: "Ordino, Andorra", region: "pyr-atl",
    lat: 42.6339, lon: 1.4846, routeLat: 42.6321, routeLon: 1.4871, base: 1940, top: 2625, km: 30, lifts: 13, lodging: 35, quality: 4,
    season: [12, 4], url: "https://www.ordinoarcalis.com",
    notes: "This is Andorra's freeride spot, and it catches more snow than the rest of the country. Few pistes but lots of terrain. It is the pick for a powder day." },

  // ---------- Pyrenees, France ----------
  { id: "grandtourmalet", name: "Grand Tourmalet", country: "FR", area: "La Mongie, Barèges", region: "pyr-atl",
    lat: 42.9097, lon: 0.1798, base: 1400, top: 2500, km: 100, lifts: 32, lodging: 38, quality: 4,
    season: [12, 4], url: "https://www.grand-tourmalet.com",
    notes: "The biggest French Pyrenean area and it gets plenty of snow. Pic du Midi offers off-piste with a guide. It is busy during French February holidays." },
  { id: "saintlary", name: "Saint-Lary", country: "FR", area: "Vallée d'Aure", region: "pyr-atl",
    lat: 42.8250, lon: 0.3300, base: 1700, top: 2515, km: 100, lifts: 30, lodging: 38, quality: 3.5,
    season: [12, 4], url: "https://www.saintlary.com",
    notes: "Varied terrain over three sectors and a nice village with thermal baths. It is about 1h through the Bielsa tunnel from Aínsa." },
  { id: "peyragudes", name: "Peyragudes", country: "FR", area: "Louron, Larboust", region: "pyr-atl",
    lat: 42.7910, lon: 0.4507, base: 1600, top: 2400, km: 60, lifts: 16, lodging: 35, quality: 3.5,
    season: [12, 4], url: "https://www.peyragudes.com",
    notes: "Views of the Spanish border peaks and well-groomed reds. The altiport featured in a Bond film." },
  { id: "cauterets", name: "Cauterets", country: "FR", area: "Hautes-Pyrénées", region: "pyr-atl",
    lat: 42.8792, lon: -0.1148, base: 1730, top: 2415, km: 36, lifts: 14, lodging: 35, quality: 3,
    season: [12, 4], url: "https://www.cauterets.com",
    notes: "It has one of the longest seasons in the Pyrenees thanks to heavy Atlantic snowfall. Reach it by gondola from the spa town." },
  { id: "gourette", name: "Gourette", country: "FR", area: "Pyrénées-Atlantiques", region: "pyr-atl",
    lat: 42.9580, lon: -0.3325, routeLat: 42.9624, routeLon: -0.3378, base: 1350, top: 2450, km: 42, lifts: 15, lodging: 33, quality: 3,
    season: [12, 4], url: "https://www.gourette.com",
    notes: "It gets the first big Atlantic dumps and has good steeps. Easy from Pamplona or Bilbao via Oloron." },
  { id: "fontromeu", name: "Font-Romeu", country: "FR", area: "Pyrénées-Orientales", region: "pyr-med",
    lat: 42.5130, lon: 2.0320, base: 1750, top: 2213, km: 43, lifts: 25, lodging: 33, quality: 3,
    season: [12, 4], url: "https://www.font-romeu.fr",
    notes: "Sunny and mellow, with huge snowmaking. Combine with Les Angles and Cambre d'Aze on a Neige Catalane pass." },
  { id: "lesangles", name: "Les Angles", country: "FR", area: "Capcir", region: "pyr-med",
    lat: 42.5700, lon: 2.0780, base: 1650, top: 2400, km: 55, lifts: 20, lodging: 33, quality: 3,
    season: [12, 4], url: "https://www.lesangles.com",
    notes: "Forest runs and a fun village. A good pick when the wind shuts Mediterranean resorts." },

  // ---------- Rest of Spain ----------
  { id: "sierranevada", name: "Sierra Nevada", country: "ES", area: "Granada", region: "sierra-nevada",
    lat: 37.0953, lon: -3.3983, base: 2100, top: 3300, km: 110, lifts: 24, lodging: 40, quality: 4,
    season: [12, 4], url: "https://sierranevada.es",
    notes: "It is the southernmost big resort in Europe and the highest in Spain, which makes it the go-to for the south and a spring classic: ski in the morning and reach the coast in the afternoon. Storms are infrequent but big, and the wind can close the top. It is very busy on Andalusian holidays." },
  { id: "valdezcaray", name: "Valdezcaray", country: "ES", area: "La Rioja", region: "central-north",
    lat: 42.2525, lon: -2.9693, base: 1530, top: 2125, km: 22, lifts: 9, lodging: 30, quality: 2,
    season: [12, 3], url: "https://www.valdezcaray.es",
    notes: "A handy day trip from Bilbao, Logroño or Burgos. Low and short-seasoned, so go after a storm." },
  { id: "altocampoo", name: "Alto Campoo", country: "ES", area: "Cantabria", region: "central-north",
    lat: 43.0372, lon: -4.3767, routeLat: 43.0373, routeLon: -4.3715, base: 1650, top: 2175, km: 27, lifts: 12, lodging: 30, quality: 2.5,
    season: [12, 3], url: "https://altocampoo.com",
    notes: "Cantabrian snow comes in big bursts. It has a wild setting and is good for Santander, Bilbao and Burgos." },
  { id: "sanisidro", name: "San Isidro", country: "ES", area: "León", region: "central-north",
    lat: 43.0611, lon: -5.3683, base: 1500, top: 2150, km: 33, lifts: 21, lodging: 28, quality: 2.5,
    season: [12, 3], url: "https://www.dipuleon.es",
    notes: "The biggest in the Cantabrian range and cheap. The best option from Asturias and León." },
  { id: "manzaneda", name: "Manzaneda", country: "ES", area: "Ourense", region: "central-north",
    lat: 42.2725, lon: -7.2881, base: 1500, top: 1780, km: 14, lifts: 7, lodging: 30, quality: 1.5,
    season: [1, 3], url: "https://www.manzaneda.com",
    notes: "This is Galicia's only resort. It is very low, so treat it as a fun day out rather than a trip." },
  { id: "pinilla", name: "La Pinilla", country: "ES", area: "Segovia", region: "central-north",
    lat: 41.2069, lon: -3.4692, base: 1500, top: 2273, km: 20, lifts: 13, lodging: 30, quality: 2,
    season: [12, 3], url: "https://lapinilla.es", closedSeasons: ["2026/27"],
    notes: "Under 2h from Madrid, with a reasonable vertical. It depends on snowmaking in dry years." },
  { id: "valdesqui", name: "Valdesquí", country: "ES", area: "Madrid", region: "central-north",
    lat: 40.8000, lon: -3.9600, routeLat: 40.8042, routeLon: -3.9704, base: 1860, top: 2278, km: 20, lifts: 11, lodging: 0, quality: 2,
    season: [12, 3], url: "https://www.valdesqui.es",
    notes: "It is Madrid's day-trip resort, about 1h15. Weekends are saturated and parking fills early, so go midweek or arrive by 8:30. No lodging needed." },
  { id: "covatilla", name: "La Covatilla", country: "ES", area: "Béjar, Salamanca", region: "central-north",
    lat: 40.3564, lon: -5.6907, base: 1980, top: 2380, km: 20, lifts: 7, lodging: 28, quality: 2,
    season: [12, 3], url: "https://www.sierradebejar-lacovatilla.com",
    notes: "Small but high. It suits Salamanca, Extremadura and western Madrid." },
  { id: "javalambre", name: "Javalambre", country: "ES", area: "Teruel", region: "central-north",
    lat: 40.1039, lon: -1.0136, base: 1650, top: 2000, km: 12, lifts: 8, lodging: 30, quality: 2,
    season: [12, 3], url: "https://www.aramon.com",
    notes: "It is the closest snow to Valencia, about 2h. Cold and dry, so snowmaking does the work." },

  // ---------- Alps (long trip) ----------
  { id: "3vallees", name: "Les 3 Vallées", country: "FR", area: "Savoie, Alps", region: "alps",
    lat: 45.2981, lon: 6.5800, base: 1300, top: 3230, km: 600, lifts: 155, lodging: 75, quality: 5,
    season: [11, 5], url: "https://www.les3vallees.com",
    notes: "This is the world's largest linked area. Worth it for a week-long trip, not a weekend. Flying to Geneva or Lyon and transferring (about 3h) often beats the 9h+ drive from Barcelona." },
  { id: "tignes", name: "Tignes–Val d'Isère", country: "FR", area: "Savoie, Alps", region: "alps",
    lat: 45.4686, lon: 6.9067, base: 1550, top: 3456, km: 300, lifts: 78, lodging: 70, quality: 5,
    season: [11, 5], url: "https://www.tignes.net",
    notes: "It has a glacier and is snow-sure all season. A strong pick for advanced skiers, but it is a week-long trip." },
  { id: "chamonix", name: "Chamonix", country: "FR", area: "Haute-Savoie, Alps", region: "alps",
    lat: 45.9237, lon: 6.8694, base: 1035, top: 3842, km: 140, lifts: 49, lodging: 65, quality: 5,
    season: [12, 5], url: "https://www.chamonix.com",
    notes: "Legendary steep and off-piste terrain such as the Vallée Blanche with a guide. The areas are scattered, so you need buses or a car. It is 1h from Geneva airport." },
  // Southern Alps: the closest big areas to Spain
  { id: "serrechevalier", name: "Serre Chevalier", country: "FR", area: "Hautes-Alpes, Alps", region: "alps",
    lat: 44.9325, lon: 6.5926, base: 1200, top: 2800, km: 250, lifts: 59, lodging: 55, quality: 4,
    season: [12, 4], url: "https://www.serre-chevalier.com",
    notes: "A long valley of linked villages above Briançon, a real town with cheaper beds. Much of it is wooded, so it stays skiable when it snows or the wind blows." },
  { id: "montgenevre", name: "Via Lattea", country: "FR", area: "Hautes-Alpes, Alps", region: "alps",
    lat: 44.9312, lon: 6.7218, base: 1538, top: 2789, km: 400, lifts: 69, lodging: 55, quality: 4,
    season: [12, 4], url: "https://montgenevre.com",
    notes: "A French village on the Italian border, linked to the Via Lattea (Sestriere, Sauze d'Oulx). Storms from Italy often snow here when the rest of the French Alps stays dry." },
  { id: "foretblanche", name: "La Forêt Blanche", country: "FR", area: "Hautes-Alpes, Alps", region: "alps",
    lat: 44.6229, lon: 6.6358, base: 1650, top: 2750, km: 185, lifts: 34, lodging: 50, quality: 3,
    season: [12, 4], url: "https://www.risoul.com",
    notes: "Two linked resorts in the sunny far south of the Alps, among the closest to Spain. Good value, mostly intermediate runs, and plenty of sun." },
  { id: "les2alpes", name: "Les 2 Alpes", country: "FR", area: "Isère, Alps", region: "alps",
    lat: 45.0100, lon: 6.1238, base: 1280, top: 3523, km: 220, lifts: 40, lodging: 60, quality: 4,
    season: [11, 5], url: "https://www.les2alpes.com",
    notes: "It has a skiable glacier, so it opens in late November and stays reliable all season. The easy runs are up high, and the way down to the village is steep." },
  { id: "alpedhuez", name: "Alpe d'Huez", country: "FR", area: "Isère, Alps", region: "alps",
    lat: 45.0924, lon: 6.0699, base: 1125, top: 3330, km: 250, lifts: 68, lodging: 65, quality: 5,
    season: [12, 4], url: "https://www.alpedhuez.com",
    notes: "Big, sunny and varied, from easy slopes by the village to the 16 km Sarenne black run from the Pic Blanc. A short drive from Grenoble." },
  { id: "valcenis", name: "Val Cenis", country: "FR", area: "Savoie, Alps", region: "alps",
    lat: 45.2989, lon: 6.9293, base: 1300, top: 2800, km: 125, lifts: 28, lodging: 50, quality: 3,
    season: [12, 4], url: "https://www.valcenis.com",
    notes: "A quiet, family resort in old Maurienne villages near Italy. Cheaper and calmer than the big Tarentaise areas, with long cruising runs." },
  { id: "paradiski", name: "Paradiski", country: "FR", area: "Savoie, Alps", region: "alps",
    lat: 45.5059, lon: 6.6744, base: 1200, top: 3226, km: 425, lifts: 126, lodging: 70, quality: 5,
    season: [12, 4], url: "https://www.paradiski.com",
    notes: "One of the largest linked areas in the world: La Plagne and Les Arcs, joined by the Vanoise Express cable car. The drive is long, so it suits a week rather than a weekend." },
  { id: "sybelles", name: "Les Sybelles", country: "FR", area: "Savoie, Alps", region: "alps",
    lat: 45.2558, lon: 6.2627, base: 1100, top: 2620, km: 275, lifts: 68, lodging: 50, quality: 4,
    season: [12, 4], url: "https://www.sybelles.ski",
    notes: "A big, affordable area in the Maurienne (Le Corbier, La Toussuire, Saint-Sorlin). Mostly red runs and wide open slopes, with less of the Tarentaise price tag." },
  { id: "avoriaz", name: "Portes du Soleil", country: "FR", area: "Haute-Savoie, Alps", region: "alps",
    lat: 46.1925, lon: 6.7703, base: 985, top: 2254, km: 580, lifts: 163, lodging: 70, quality: 5,
    season: [12, 4], url: "https://www.portesdusoleil.com",
    notes: "A car-free village at the top of the Portes du Soleil, which crosses into Switzerland. Skis to the door, famous snow parks, and the most snow-sure part of the area." },
  { id: "grandmassif", name: "Le Grand Massif", country: "FR", area: "Haute-Savoie, Alps", region: "alps",
    lat: 46.0069, lon: 6.6904, base: 697, top: 2480, km: 265, lifts: 63, lodging: 60, quality: 4,
    season: [12, 4], url: "https://www.grand-massif.com",
    notes: "Flaine's high bowl gets a lot of snow, and runs drop all the way down to Samoëns and Sixt through the woods. About an hour from Geneva." },
];

// Where you can park and get on the lifts, for areas with more than one way in: [id, name, lat, lon].
// Named ski car parks from OpenStreetMap where it has them (Formigal, Baqueira), else the base village
// (Nominatim), each checked to sit on a road (OSRM). Every base reaches the whole area on skis or by lift.
// Hand-picked, so not every car park is here: the ones that change the drive are, those on another road or
// at another height (Portalet, Pas de la Casa). Two car parks a few minutes apart in one village are one base.
// A resort not listed here has one way in: routeLat/routeLon, else lat/lon.
// The drive goes to the base that's quickest for the group, unless the group picks another.
SKI.BASES = {
  baqueira: [["1500", "Baqueira 1500", 42.6997, 0.9285], ["orri", "L'Orri", 42.7064, 0.9555], ["beret", "Beret", 42.7278, 0.9631],
    ["bonaigua", "Bonaigua", 42.6635, 0.9825]],
  formigal: [["sextas", "Sextas", 42.7758, -0.3731], ["sarrios", "Sarrios", 42.7650, -0.3946], ["anayet", "Anayet", 42.7802, -0.4104],
    ["portalet", "Portalet", 42.7994, -0.4144]],
  cerler: [["cerler", "Cerler", 42.5927, 0.5384], ["ampriu", "Ampriu", 42.6244, 0.5430]],
  "astun-candanchu": [["candanchu", "Candanchú", 42.7854, -0.5267], ["astun", "Astún", 42.8099, -0.5069]],
  molina: [["molina", "La Molina", 42.3351, 1.9338], ["masella", "Masella", 42.3511, 1.9012]],
  grandvalira: [["encamp", "Encamp", 42.5360, 1.5836], ["canillo", "Canillo", 42.5668, 1.5978], ["tarter", "El Tarter", 42.5803, 1.6497],
    ["soldeu", "Soldeu", 42.5768, 1.6678], ["grauroig", "Grau Roig", 42.5369, 1.7018], ["pas", "Pas de la Casa", 42.5447, 1.7335]],
  palarinsal: [["massana", "La Massana", 42.5442, 1.5164], ["pal", "Pal", 42.5387, 1.4924], ["arinsal", "Arinsal", 42.5721, 1.4844]],
  grandtourmalet: [["mongie", "La Mongie", 42.9119, 0.1777], ["bareges", "Barèges", 42.8959, 0.0622]],
  saintlary: [["village", "Saint-Lary village", 42.8169, 0.3220], ["pladadet", "Pla d'Adet", 42.8126, 0.2947], ["espiaube", "Espiaube", 42.8256, 0.2666]],
  peyragudes: [["peyresourde", "Peyresourde", 42.7965, 0.4379], ["agudes", "Les Agudes", 42.7884, 0.4768]],
  fontromeu: [["fontromeu", "Font-Romeu", 42.5130, 2.0320], ["p2000", "Pyrénées 2000", 42.5210, 2.0597]],
  "3vallees": [["courchevel", "Courchevel", 45.4141, 6.6350], ["meribel", "Méribel", 45.3965, 6.5660], ["brides", "Brides-les-Bains", 45.4525, 6.5668],
    ["menuires", "Les Menuires", 45.3243, 6.5389], ["valthorens", "Val Thorens", 45.2979, 6.5823]],
  tignes: [["tignes", "Tignes", 45.4697, 6.9076], ["valdisere", "Val d'Isère", 45.4496, 6.9787]],
  chamonix: [["chamonix", "Chamonix (Brévent)", 45.9231, 6.8700], ["argentiere", "Argentière (Grands Montets)", 45.9838, 6.9299],
    ["letour", "Le Tour (Balme)", 46.0027, 6.9459], ["houches", "Les Houches", 45.8915, 6.7991]],
  serrechevalier: [["briancon", "Briançon", 44.8984, 6.6436], ["chantemerle", "Chantemerle", 44.9325, 6.5926],
    ["villeneuve", "Villeneuve", 44.9480, 6.5600], ["monetier", "Le Monêtier-les-Bains", 44.9761, 6.5099]],
  montgenevre: [["montgenevre", "Montgenèvre", 44.9312, 6.7218], ["claviere", "Claviere", 44.9388, 6.7503],
    ["sestriere", "Sestriere", 44.9585, 6.8787], ["sauze", "Sauze d'Oulx", 45.0270, 6.8583]],
  foretblanche: [["risoul", "Risoul", 44.6229, 6.6358], ["vars", "Vars", 44.5942, 6.6906]],
  alpedhuez: [["alpe", "Alpe d'Huez", 45.0924, 6.0699], ["oz", "Oz-en-Oisans", 45.1406, 6.0516], ["vaujany", "Vaujany", 45.1576, 6.0784], ["auris", "Auris", 45.0497, 6.0877]],
  valcenis: [["lanslevillard", "Lanslevillard", 45.2989, 6.9293], ["lanslebourg", "Lanslebourg", 45.2510, 6.9325], ["termignon", "Termignon", 45.2769, 6.8169]],
  paradiski: [["plagne", "La Plagne", 45.5059, 6.6744], ["montchavin", "Montchavin", 45.5599, 6.7366], ["vallandry", "Peisey-Vallandry", 45.5759, 6.8134],
    ["arcs", "Les Arcs 1800", 45.5734, 6.7788], ["bourg", "Bourg-Saint-Maurice", 45.6186, 6.7695]],
  sybelles: [["toussuire", "La Toussuire", 45.2558, 6.2627], ["corbier", "Le Corbier", 45.2402, 6.2682],
    ["stsorlin", "Saint-Sorlin-d'Arves", 45.2214, 6.2290], ["stjean", "Saint-Jean-d'Arves", 45.2062, 6.2731]],
  avoriaz: [["avoriaz", "Avoriaz", 46.1925, 6.7703], ["morzine", "Morzine", 46.1800, 6.7091], ["lesgets", "Les Gets", 46.1551, 6.6633], ["chatel", "Châtel", 46.2672, 6.8413]],
  grandmassif: [["flaine", "Flaine", 46.0069, 6.6904], ["carroz", "Les Carroz", 46.0255, 6.6384], ["samoens", "Samoëns", 46.0834, 6.7269], ["morillon", "Morillon", 46.0838, 6.6773]],
};
// r.bases: [{ id, key, name, lat, lon }]; key ("grandvalira/soldeu") names the base in routes and tolls.
// A resort with one way in gets one base whose key is the resort's id, so its cached routes still fit.
SKI.RESORTS.forEach(r => {
  const list = SKI.BASES[r.id];
  r.bases = list ? list.map(([id, name, lat, lon]) => ({ id, key: `${r.id}/${id}`, name, lat, lon }))
    : [{ id: "", key: r.id, name: r.name, lat: r.routeLat ?? r.lat, lon: r.routeLon ?? r.lon }];
});

// Adult 1-day lift pass, researched 10 December 2026 from each resort's own tariff page where it could be
// read. Never estimated: each figure comes from the linked source, and `verified` is false when it isn't
// the resort's own 2026/27 price (older season, a guide or a reseller). eur: null means no price found.
// kind: online | window | single (same online and at the window) | dynamic (price moves with the date) |
//       high (high-season price) | train (includes the rack railway)
// Prices that change with the date (SKI.dayPrice in scoring.js):
//   low + highOn: the cheaper price, and the days that cost `eur`. highOn lists `dates` ranges, and/or
//     weekends / holidays (public holidays where the resort's visitors live), or is "busy": the resort
//     has two prices but no readable calendar, so busy days by our crowd model count as high season.
//   low + lowOn: the cheaper price applies only on these days (`dates`, saturdays).
//   low + dynamic: the price moves between low and eur. Where in that range is our estimate, from how
//     busy the day is likely to be.
// multi: published totals for consecutive days at the `eur` price; multiPct: published % off for N days.
// Either gives a multi-day discount that also applies to days at the low price.
const SR = "https://www.skiresort.com/en/ski-resort/"; // Skiresort.info pages, for prices taken from them
SKI.PRICES = {
  "astun-candanchu": { eur: 54.5, kind: "online", season: "2026/27", verified: true, src: "https://candanchu.com/es/forfaits",
    multi: { 2: 107.5, 3: 159.5, 4: 199, 5: 237 }, note: "One pass for both resorts. Same price every day. The ticket office charges more." },
  baqueira: { eur: 74, kind: "single", season: "2026/27", verified: true, src: "https://www.baqueira.es/es/tarifas",
    multi: { 2: 137.5, 3: 203.5, 4: 259.5, 5: 312.5, 6: 359, 7: 388.5 }, note: "Same price every day. Insurance is optional, 4 € a day." },
  formigal: { eur: 63, low: 53.5, dynamic: true, kind: "dynamic", season: "2026/27", verified: true, src: "https://www.aramon.com/formigal-panticosa/tarifas-formigal-panticosa.html",
    multiPct: { 5: 3, 6: 5, 7: 8 }, note: "Dynamic: online from 53,50 €, ticket office from 63 €. We put quiet days at the online price and busy days near the ticket-office price." },
  cerler: { eur: 59, low: 50.1, dynamic: true, kind: "dynamic", season: "2026/27", verified: true, src: "https://www.aramon.com/cerler/tarifas-cerler.html",
    multiPct: { 5: 3, 6: 5, 7: 8 }, note: "Dynamic: online from 50,10 €, ticket office from 59 €. We put quiet days at the online price and busy days near the ticket-office price." },
  javalambre: { eur: 42.5, low: 36.1, dynamic: true, kind: "dynamic", season: "2026/27", verified: true, src: "https://www.aramon.com/javalambre/tarifas-javalambre.html",
    multiPct: { 2: 5, 3: 10, 4: 15, 5: 20 }, note: "Dynamic: online from 36,10 €, ticket office from 42,50 €. We put quiet days at the online price and busy days near the ticket-office price." },
  molina: { eur: 57, kind: "online", season: "2026/27", verified: true, src: "https://www.masella.com/ca/paginas/preus_forfets_alp2500",
    multi: { 2: 111.5, 3: 167.5, 4: 223.5, 10: 524.5 }, note: "Alp2500 pass, La Molina and Masella. 60 € at the ticket office. La Molina only: 49 €." },
  portdelcomte: { eur: 45.5, low: 39, kind: "high", season: "2026/27", verified: true, src: "https://portdelcomte.net/tarifes-generals/",
    highOn: { weekends: true, dates: [["2026-12-07", "2026-12-08"], ["2026-12-21", "2027-02-28"], ["2027-03-22", "2027-03-29"]] },
    multi: { 2: 87 }, note: "High season 45,50 €: every weekend, 7–8 December, 21 December to 28 February and 22–29 March. Other days 39 €." },
  nuria: { eur: 41, kind: "train", season: "2026/27", verified: true, src: "https://pirineu365.cat/valldenuria/estacio/tarifes/", note: "Rack railway from Queralbs plus ski pass. Ski pass alone 23,50 €." },
  vallter: { eur: 35, kind: "online", season: "2026/27", verified: true, src: "https://pirineu365.cat/vallter/estacio/tarifes/", note: "3 € more at the ticket office. On high-season days you must buy in advance." },
  portaine: { eur: 44, kind: "online", season: "2026/27", verified: true, src: "https://pirineu365.cat/portaine/estacio/tarifes/",
    multi: { 2: 86, 3: 127.5, 4: 171 }, note: "3 € more at the ticket office. Same price every day." },
  espot: { eur: 39, kind: "online", season: "2026/27", verified: true, src: "https://pirineu365.cat/espotesqui/estacio/tarifes/",
    multi: { 2: 77, 3: 114, 4: 153 }, note: "3 € more at the ticket office. Same price every day." },
  boi: { eur: 49, kind: "online", season: "2026/27", verified: false, src: "https://pirineu365.cat/boitaull/estacio/tarifes/",
    multi: { 2: 96, 3: 142.5, 4: 195 }, note: "The resort's current page, but it doesn't name the season. 3 € more at the ticket office." },
  grandvalira: { eur: 66.5, kind: "online", season: "2026/27", verified: true, src: "https://www.grandvalira.com/en/ski-pass/day",
    note: "Dynamic: the official shop prices each date. 3 days, 15–17 January 2027 (a weekend), cost 199,50 € online (66,50 € a day) and 208,50 € at the ticket office. Infonieve lists 69 € a day. Other dates will differ." },
  palarinsal: { eur: 55, kind: "window", season: "2026/27", verified: false, src: "https://www.arinsal.co.uk/lift-pass/",
    multi: { 2: 101 }, note: "From a local guide's price table; the resort only shows prices for chosen dates. A reseller lists 53 €. Up to 15% off online in advance. 2+ days also cover Ordino Arcalís." },
  arcalis: { eur: 51, kind: "window", season: "2026/27", verified: false, src: "https://www.skicenter.es/en/experiencias/oa-forfait-1-dia", note: "Ticket-office price from a ski shop; the resort only shows prices for chosen dates. A reseller lists 49 €. 2+ days also cover Pal Arinsal." },
  grandtourmalet: { eur: 55, kind: "single", season: "2026/27", verified: true, src: "https://www.n-py.com/fr/grand-tourmalet/forfaits-ski",
    multi: { 6: 294, 7: 345 }, note: "Public price, the same every day. N'PY's online dated passes can be cheaper." },
  saintlary: { eur: 54.7, low: 41, kind: "single", season: "2026/27", verified: false, src: "https://ski-pas-cher.fr/stations/france/saint-lary-soulan/",
    lowOn: { dates: [["2027-03-13", "2027-03-29"]] }, multi: { 5: 259.5, 6: 285 },
    note: "From ski guides; Altiservice's shop shows no price without dates. 41 € from 13 March. Online early deals of 15–20%." },
  peyragudes: { eur: 51, kind: "single", season: "2026/27", verified: true, src: "https://www.n-py.com/fr/peyragudes/forfaits-ski",
    multi: { 6: 276, 7: 322 }, note: "Public price, the same every day. Online Early Ski deals up to 40% off." },
  cauterets: { eur: 46, kind: "single", season: "2026/27", verified: true, src: "https://www.cauterets.com/faire-du-ski/comment-choisir-son-forfait-hiver/",
    multi: { 6: 276 }, note: "Online promo days up to 40% off." },
  gourette: { eur: 45, kind: "single", season: "2026/27", verified: true, src: "https://www.gourette.com/la-station-en-hiver/le-ski/acheter-son-forfait-de-ski/",
    multi: { 6: 243 }, note: "Same price every day." },
  fontromeu: { eur: 49.5, kind: "single", season: "2026/27", verified: false, src: "https://www.skiinfo.fr/pyrenees/font-romeu-pyrenees-2000/forfaits-de-ski",
    multi: { 6: 256 }, note: "From ski guides; Altiservice's shop shows no price without dates. Spring days are about 42,50 €." },
  lesangles: { eur: 47, kind: "single", season: "2026/27", verified: true, src: "https://forfait-ski.lesangles.com/fr/tarifs-billetterie-hiver",
    multi: { 2: 92, 3: 138, 4: 182, 5: 225, 6: 235 }, note: "Same price every day. 15% off with the Pass Liberté card." },
  sierranevada: { eur: 69, low: 55, dynamic: true, kind: "dynamic", season: "2026/27", verified: false, src: "https://viajes.nationalgeographic.com.es/a/esquiar-sierra-nevada-2026-fecha-apertura-precios-forfait-y-todas-novedades-temporada_26362",
    note: "Dynamic: 55 to 69 € for adults, per a travel guide; the official site shows prices only for chosen dates. Where your days fall in that range is our estimate." },
  valdezcaray: { eur: 29, low: 22.5, highOn: "busy", kind: "high", season: "2026/27", verified: true, src: "https://www.valdezcaray.es/tarifas-y-calendario/",
    note: "High season 29 €, low season 22,50 €. The resort's calendar is an image, so we count weekends and holidays as high season. Wednesdays in low season 15 €." },
  altocampoo: { eur: 40, kind: "online", season: "2026/27", verified: true, src: "https://altocampoo.com/tarifas/", note: "42 € at the ticket office. Plus a 6 € card. Wednesdays 27 €." },
  sanisidro: { eur: 30, low: 22, highOn: "busy", kind: "high", season: "2026/27", verified: false, src: "https://www.nieveleonsanisidro.com/tarifas_forfaits_abonos_alquiler/forfaits/",
    note: "High season 30 €, low season 22 €, as quoted from the official page (it refused automated reading). We count weekends and holidays as high season." },
  manzaneda: { eur: 28, low: 23, kind: "high", season: "2026/27", verified: true, src: "https://www.manzaneda.com/tarifas/tarifas-invierno",
    highOn: { weekends: true, holidays: true, dates: [["2026-12-05", "2026-12-08"], ["2026-12-25", "2027-01-06"], ["2027-02-06", "2027-02-10"], ["2027-03-20", "2027-03-28"]] },
    multi: { 2: 50, 3: 72, 4: 94, 5: 115 }, note: "High season 28 €: weekends, holidays, 5–8 December, 25 December to 6 January, 6–10 February and 20–28 March. Other days 23 €; Tuesdays 16 €." },
  pinilla: { eur: 39, kind: "single", season: "2025/26", verified: false, src: "https://www.infonieve.es/estacion-esqui/la-pinilla/ficha-tecnica/", note: "Last season's price. La Pinilla isn't opening in 2026/27." },
  valdesqui: { eur: 47, kind: "window", season: "2026/27", verified: true, src: "https://valdesqui.es/forfait-de-dia/", note: "Same price in high and low season. 36 € if fewer than 11 km are open. 41 € on skier's day." },
  covatilla: { eur: 29, low: 20, highOn: "busy", kind: "high", season: "2025/26", verified: false, src: "https://www.sierradebejar-lacovatilla.com/tarifas-forfait/",
    multi: { 2: 54 }, note: "Official table, but it may still be last season's: its calendar is labelled 2025-2026. Low season 20 €. The calendar is an image, so we count weekends and holidays as high season." },
  "3vallees": { eur: 84.2, low: 67.3, kind: "single", season: "2026/27", verified: true, src: "https://www.les3vallees.com/fr/guide/tous-les-forfaits-de-ski/forfaits-journees",
    lowOn: { saturdays: true }, note: "From 19 December. Saturdays 67,30 €." },
  tignes: { eur: 78, low: 67, kind: "single", season: "2026/27", verified: true, src: "https://www.tignes.net/ski/forfaits-ski",
    lowOn: { dates: [["2026-11-28", "2026-12-11"], ["2027-04-24", "2027-05-02"]] }, note: "Tignes–Val d'Isère area. 67 € before 12 December and from 24 April. Tignes only 70 €." },
  serrechevalier: { eur: 68, low: 54.4, kind: "single", season: "2026/27", verified: true, src: "https://www.serrechevalier-pass.com/",
    lowOn: { dates: [["2026-12-05", "2026-12-18"], ["2027-03-27", "2027-04-18"]] }, multi: { 3: 192.5, 6: 345 },
    note: "68 € a day. Multi-day passes are 20% cheaper until 18 December and from 27 March; we assume the same for day passes." },
  montgenevre: { eur: 66, kind: "single", verified: false, src: SR + "via-lattea-sestriere-sauze-doulx-san-sicario-claviere-montgenevre/",
    note: "Skiresort.info's main-season adult day price for the Via Lattea: the official price list wasn't readable." },
  foretblanche: { eur: 58, kind: "single", verified: false, src: SR + "vars-risoul-la-foret-blanche/",
    note: "Skiresort.info's main-season adult day price: the official price list wasn't readable." },
  les2alpes: { eur: 68, kind: "single", season: "2026/27", verified: false, src: "https://www.skipass-2alpes.com/fr/forfaits?filter=winter",
    note: "The official shop's public price \"from 68 €\" a day; it doesn't say for which age." },
  alpedhuez: { eur: 66, kind: "single", verified: false, src: SR + "alpe-dhuez/",
    note: "Skiresort.info's main-season adult day price. The official shop only says \"from 58 €\", falling with the number of days, and 35,50 € on Saturdays online." },
  valcenis: { eur: 50, kind: "single", season: "2026/27", verified: true, src: "https://www.valcenis.com/ski-et-glisse/les-forfaits-de-ski/",
    multi: { 2: 100, 3: 150, 4: 200, 5: 235.5, 6: 284 },
    note: "Adult 12–64. Half price from 13 to 18 December, 30% off from 10 April. Up to 53% off online when booked early." },
  paradiski: { eur: 78, kind: "single", season: "2026/27", verified: true,
    src: "https://assets.ctfassets.net/4a1jxa5u6hbl/58GkCfVNpD6RzsV9D7SNdG/050e0c6cd1824e25cc41a0347cec19f0/Tarifs_domaine_La_Plagne_Hiver_2026-2027.pdf",
    multi: { 2: 154, 3: 229, 4: 298, 5: 367, 6: 412, 7: 477 },
    note: "Paradiski pass, adult 13–64. La Plagne alone 72 €. Up to 15% off online on some dates." },
  sybelles: { eur: 60.5, low: 30, kind: "single", verified: false, src: SR + "les-sybelles-le-corbier-la-toussuire-les-bottieres-st-sorlin-st-jean-darves/",
    lowOn: { saturdays: true },
    note: "Skiresort.info's main-season adult day price. The official offer of 30 € on Saturdays (online) is counted." },
  avoriaz: { eur: 69, low: 59, kind: "online", season: "2026/27", verified: true,
    src: "https://www.portesdusoleil.com/le-forfait-portes-du-soleil/reserver-mon-forfaithiver/",
    lowOn: { dates: [["2027-03-20", "2027-04-18"]] }, multi: { 2: 131, 3: 197, 4: 246, 5: 307, 6: 352, 7: 411 },
    note: "Whole Portes du Soleil pass, online. 73 € at the ticket office. 59 € from 20 March." },
  grandmassif: { eur: 61, kind: "single", verified: false, src: SR + "le-grand-massif-flaine-les-carroz-morillon-samoens-sixt/",
    note: "Skiresort.info's main-season adult day price: the official price list wasn't readable." },
  chamonix: { eur: 61.2, low: 49, dynamic: true, kind: "dynamic", season: "2026/27", verified: true, src: "https://domaineschamonix.montblancnaturalresort.com/fr/billetterie/chamonix-lepass",
    note: "Le Pass, dynamic: 49 to 61,20 € for adults. Mont-Blanc Unlimited, with Courmayeur and more, is 75 to 104 €." },
};
// one Aramón ticket for Formigal and Panticosa: the very same price, calendar and note
SKI.PRICES.panticosa = SKI.PRICES.formigal;
SKI.RESORTS.forEach(r => { r.price = SKI.PRICES[r.id] || { eur: null, verified: false, note: "No price found." }; r.pass = r.price.eur; });

// Skiresort.info scores (December 2026): one worldwide 5-star scale, the same 18 criteria for every
// resort. "test" = full on-site test; "evaluation" = computed from facts (size, slopes, lifts) only.
SKI.RATINGS = {
  "baqueira": { stars: 4.2, kind: "test", url: "https://www.skiresort.com/en/ski-resort/baqueira-beret/test-report/" },
  "formigal": { stars: 4.0, kind: "test", url: "https://www.skiresort.com/en/ski-resort/formigal/" },
  "panticosa": { stars: 3.1, kind: "evaluation", url: "https://www.skiresort.com/en/ski-resort/panticosa/" },
  "cerler": { stars: 4.0, kind: "test", url: "https://www.skiresort.com/en/ski-resort/cerler/test-report/" },
  "astun-candanchu": { parts: [
    { name: "Astún", stars: 3.2, kind: "evaluation", km: 50, url: "https://www.skiresort.com/en/ski-resort/astun/" },
    { name: "Candanchú", stars: 3.1, kind: "evaluation", km: 51, url: "https://www.skiresort.com/en/ski-resort/candanchu/" },
  ] },
  "boi": { stars: 3.2, kind: "evaluation", url: "https://www.skiresort.com/en/ski-resort/boi-tauell/test-report/" },
  "portaine": { stars: 3.0, kind: "evaluation", url: "https://www.skiresort.com/en/ski-resort/port-aine/test-report/" },
  "espot": { stars: 3.1, kind: "evaluation", url: "https://www.skiresort.com/en/ski-resort/espot-esqui/test-report/" },
  "molina": { stars: 4.3, kind: "test", url: "https://www.skiresort.com/en/ski-resort/la-molina-masella-alp2500/test-report/" },
  "portdelcomte": { stars: 3.1, kind: "evaluation", url: "https://www.skiresort.com/en/ski-resort/port-del-comte/test-report/" },
  "nuria": { stars: 2.5, kind: "evaluation", url: "https://www.skiresort.com/en/ski-resort/vall-de-nuria/test-report/" },
  "vallter": { stars: 2.8, kind: "evaluation", url: "https://www.skiresort.com/en/ski-resort/vallter-2000/test-report/" },
  "grandvalira": { stars: 4.4, kind: "test", url: "https://www.skiresort.com/en/ski-resort/grandvalira-pas-de-la-casa-grau-roig-soldeu-el-tarter-canillo-encamp/test-report/" },
  "palarinsal": { stars: 3.7, kind: "test", url: "https://www.skiresort.com/en/ski-resort/pal-arinsal-la-massana/test-report/" },
  "arcalis": { stars: 3.5, kind: "test", url: "https://www.skiresort.com/en/ski-resort/ordino-arcalis/test-report/" },
  "grandtourmalet": { stars: 3.7, kind: "test", url: "https://www.skiresort.com/en/ski-resort/grand-tourmalet-pic-du-midi-la-mongie-bareges/test-report/" },
  "saintlary": { stars: 4.2, kind: "test", url: "https://www.skiresort.com/en/ski-resort/saint-lary-soulan/test-report/" },
  "peyragudes": { stars: 4.0, kind: "test", url: "https://www.skiresort.com/en/ski-resort/peyragudes/test-report/" },
  "cauterets": { stars: 3.2, kind: "evaluation", url: "https://www.skiresort.com/en/ski-resort/le-lys-cauterets/test-report/", note: "Le Lys, the main ski area." },
  "gourette": { stars: 3.1, kind: "evaluation", url: "https://www.skiresort.com/en/ski-resort/gourette-eaux-bonnes/test-report/" },
  "fontromeu": { stars: 3.3, kind: "evaluation", url: "https://www.skiresort.com/en/ski-resort/font-romeu-bolquere-pyrenees-2000/test-report/" },
  "lesangles": { stars: 4.0, kind: "test", url: "https://www.skiresort.com/en/ski-resort/les-angles/test-report/" },
  "sierranevada": { stars: 4.1, kind: "test", url: "https://www.skiresort.com/en/ski-resort/sierra-nevada-pradollano/test-report/" },
  "valdezcaray": { stars: 3.1, kind: "evaluation", url: "https://www.skiresort.com/en/ski-resort/valdezcaray/test-report/" },
  "altocampoo": { stars: 2.9, kind: "evaluation", url: "https://www.skiresort.com/en/ski-resort/alto-campoo/test-report/" },
  "sanisidro": { parts: [
    { name: "Cebolledo", stars: 2.9, kind: "evaluation", km: 20.8, url: "https://www.skiresort.com/en/ski-resort/san-isidro-zona-cebolledo/" },
    { name: "Salencias", stars: 2.4, kind: "evaluation", km: 6.5, url: "https://www.skiresort.com/en/ski-resort/san-isidro-zona-salencias/" },
  ] },
  "manzaneda": { stars: 2.8, kind: "evaluation", url: "https://www.skiresort.com/en/ski-resort/manzaneda/test-report/" },
  "pinilla": { stars: 3.0, kind: "evaluation", url: "https://www.skiresort.com/en/ski-resort/la-pinilla/test-report/" },
  "valdesqui": { stars: 2.8, kind: "evaluation", url: "https://www.skiresort.com/en/ski-resort/valdesqui/test-report/" },
  "covatilla": { stars: 2.7, kind: "evaluation", url: "https://www.skiresort.com/en/ski-resort/la-covatilla-sierra-de-bejar/test-report/" },
  "javalambre": { stars: 2.8, kind: "evaluation", url: "https://www.skiresort.com/en/ski-resort/javalambre/test-report/" },
  "3vallees": { stars: 4.7, kind: "test", url: "https://www.skiresort.com/en/ski-resort/les-3-vallees-val-thorens-les-menuires-meribel-courchevel/test-report/" },
  "tignes": { stars: 4.7, kind: "test", url: "https://www.skiresort.com/en/ski-resort/tignes-val-disere/test-report/" },
  "serrechevalier": { stars: 4.4, kind: "test", url: "https://www.skiresort.com/en/ski-resort/serre-chevalier-briancon-chantemerle-villeneuve-la-salle-le-monetier-les-bains/test-report/" },
  "montgenevre": { stars: 4.2, kind: "test", url: "https://www.skiresort.com/en/ski-resort/via-lattea-sestriere-sauze-doulx-san-sicario-claviere-montgenevre/test-report/", note: "The whole Via Lattea." },
  "foretblanche": { stars: 3.9, kind: "evaluation", url: "https://www.skiresort.com/en/ski-resort/vars-risoul-la-foret-blanche/test-report/" },
  "les2alpes": { stars: 4.3, kind: "test", url: "https://www.skiresort.com/en/ski-resort/les-2-alpes/test-report/" },
  "alpedhuez": { stars: 4.2, kind: "test", url: "https://www.skiresort.com/en/ski-resort/alpe-dhuez/test-report/" },
  "valcenis": { stars: 3.9, kind: "evaluation", url: "https://www.skiresort.com/en/ski-resort/val-cenis-lanslevillard-lanslebourg-termignon/test-report/" },
  "paradiski": { parts: [
    { name: "La Plagne", stars: 4.4, kind: "test", km: 225, url: "https://www.skiresort.com/en/ski-resort/la-plagne-paradiski/test-report/" },
    { name: "Les Arcs", stars: 4.1, kind: "test", km: 200, url: "https://www.skiresort.com/en/ski-resort/les-arcs-peisey-vallandry-paradiski/test-report/" },
  ] },
  "sybelles": { stars: 4.0, kind: "test", url: "https://www.skiresort.com/en/ski-resort/les-sybelles-le-corbier-la-toussuire-les-bottieres-st-sorlin-st-jean-darves/test-report/" },
  "avoriaz": { stars: 4.3, kind: "test", url: "https://www.skiresort.com/en/ski-resort/les-portes-du-soleil-morzine-avoriaz-les-gets-chatel-morgins-champery/test-report/", note: "The whole Portes du Soleil." },
  "grandmassif": { stars: 4.1, kind: "test", url: "https://www.skiresort.com/en/ski-resort/le-grand-massif-flaine-les-carroz-morillon-samoens-sixt/test-report/" },
  "chamonix": { parts: [
    { name: "Brévent-Flégère", stars: 3.7, kind: "test", km: 56, url: "https://www.skiresort.com/en/ski-resort/brevent-flegere-chamonix/" },
    { name: "Grands Montets", stars: 3.5, kind: "test", km: 29, url: "https://www.skiresort.com/en/ski-resort/grands-montets-argentiere-chamonix/" },
    { name: "Les Houches", stars: 3.7, kind: "test", km: 55, url: "https://www.skiresort.com/en/ski-resort/les-houches-saint-gervais-prarion-bellevue-chamonix/" },
  ] },
};
// Areas Skiresort.info rates separately are combined, weighted by each area's km of pistes; so is
// how much we trust the result (on-site tests count for more than fact-only evaluations).
// Then blend with our own rating.
SKI.RATING_WEIGHT = { test: 0.8, evaluation: 0.6 };
SKI.RESORTS.forEach(r => {
  const ext = SKI.RATINGS[r.id];
  if (!ext) { r.external = null; r.rating = r.quality; return; }
  const parts = ext.parts || [{ ...ext, km: 1 }];
  const km = parts.reduce((s, p) => s + p.km, 0);
  const stars = parts.reduce((s, p) => s + p.stars * p.km, 0) / km;
  const w = parts.reduce((s, p) => s + SKI.RATING_WEIGHT[p.kind] * p.km, 0) / km;
  const kinds = new Set(parts.map(p => p.kind));
  r.external = { ...ext, stars, weight: w, kind: kinds.size > 1 ? "mixed" : parts[0].kind, url: ext.url || parts[0].url, parts: ext.parts || null };
  r.rating = w * stars + (1 - w) * r.quality;
});

// Slopes, lifts and altitude from Skiresort.info (December 2026). Skiresort.info sorts slopes into
// three levels (easy / intermediate / difficult) so resorts compare worldwide; combined areas list
// each part. These replace the hand-entered km and lift counts above.
SKI.FACTS = {
  "baqueira": [
    { name: "Baqueira Beret", km: 166, easy: 77, intermediate: 68, difficult: 21, lifts: 36, elevation: [1500, 2610], url: "https://www.skiresort.com/en/ski-resort/baqueira-beret/", routes: 5 },
  ],
  "formigal": [
    { name: "Formigal", km: 143, easy: 48, intermediate: 75, difficult: 20, lifts: 21, elevation: [1501, 2265], url: "https://www.skiresort.com/en/ski-resort/formigal/" },
  ],
  "panticosa": [
    { name: "Panticosa", km: 35, easy: 11, intermediate: 21, difficult: 3, lifts: 15, elevation: [1146, 2204], url: "https://www.skiresort.com/en/ski-resort/panticosa/" },
  ],
  "cerler": [
    { name: "Cerler", km: 80, easy: 36, intermediate: 29, difficult: 15, lifts: 21, elevation: [1500, 2630], url: "https://www.skiresort.com/en/ski-resort/cerler/" },
  ],
  "astun-candanchu": [
    { name: "Astún", km: 50, easy: 16.5, intermediate: 22, difficult: 11.5, lifts: 16, elevation: [1655, 2272], url: "https://www.skiresort.com/en/ski-resort/astun/" },
    { name: "Candanchú", km: 51, easy: 20, intermediate: 22, difficult: 9, lifts: 23, elevation: [1514, 2236], url: "https://www.skiresort.com/en/ski-resort/candanchu/" },
  ],
  "boi": [
    { name: "Boí Taüll", km: 45, easy: 9.5, intermediate: 21.7, difficult: 13.8, lifts: 11, elevation: [2035, 2751], url: "https://www.skiresort.com/en/ski-resort/boi-tauell/" },
  ],
  "portaine": [
    { name: "Port Ainé", km: 26.7, easy: 10.7, intermediate: 11.7, difficult: 4.3, lifts: 6, elevation: [1678, 2421], url: "https://www.skiresort.com/en/ski-resort/port-aine/" },
  ],
  "espot": [
    { name: "Espot", km: 25, easy: 13, intermediate: 8, difficult: 4, lifts: 5, elevation: [1510, 2291], url: "https://www.skiresort.com/en/ski-resort/espot-esqui/" },
  ],
  "molina": [
    { name: "La Molina + Masella", km: 145, easy: 80, intermediate: 47, difficult: 18, lifts: 33, elevation: [1616, 2537], url: "https://www.skiresort.com/en/ski-resort/la-molina-masella-alp2500/" },
  ],
  "portdelcomte": [
    { name: "Port del Comte", km: 40, easy: 20, intermediate: 15, difficult: 5, lifts: 17, elevation: [1745, 2310], url: "https://www.skiresort.com/en/ski-resort/port-del-comte/" },
  ],
  "nuria": [
    { name: "Vall de Núria", km: 7.6, easy: 4.1, intermediate: 2.5, difficult: 1, lifts: 5, elevation: [1964, 2260], url: "https://www.skiresort.com/en/ski-resort/vall-de-nuria/" },
  ],
  "vallter": [
    { name: "Vallter 2000", km: 16.4, easy: 11.1, intermediate: 2.6, difficult: 2.7, lifts: 8, elevation: [1959, 2535], url: "https://www.skiresort.com/en/ski-resort/vallter-2000/", routes: 5.8 },
  ],
  "grandvalira": [
    { name: "Grandvalira", km: 215, easy: 100, intermediate: 82, difficult: 33, lifts: 75, elevation: [1710, 2640], url: "https://www.skiresort.com/en/ski-resort/grandvalira-pas-de-la-casa-grau-roig-soldeu-el-tarter-canillo-encamp/" },
  ],
  "palarinsal": [
    { name: "Pal Arinsal", km: 63, easy: 31, intermediate: 24, difficult: 8, lifts: 31, elevation: [1550, 2537], url: "https://www.skiresort.com/en/ski-resort/pal-arinsal-la-massana/" },
  ],
  "arcalis": [
    { name: "Ordino Arcalís", km: 30, easy: 13, intermediate: 14, difficult: 3, lifts: 15, elevation: [1940, 2625], url: "https://www.skiresort.com/en/ski-resort/ordino-arcalis/" },
  ],
  "grandtourmalet": [
    { name: "Grand Tourmalet", km: 100, easy: 58, intermediate: 35, difficult: 7, lifts: 30, elevation: [1250, 2500], url: "https://www.skiresort.com/en/ski-resort/grand-tourmalet-pic-du-midi-la-mongie-bareges/" },
  ],
  "saintlary": [
    { name: "Saint-Lary", km: 105, easy: 60, intermediate: 35, difficult: 10, lifts: 24, elevation: [1597, 2515], url: "https://www.skiresort.com/en/ski-resort/saint-lary-soulan/" },
  ],
  "peyragudes": [
    { name: "Peyragudes", km: 42, easy: 21, intermediate: 18, difficult: 3, lifts: 19, elevation: [1600, 2400], url: "https://www.skiresort.com/en/ski-resort/peyragudes/" },
  ],
  "cauterets": [
    { name: "Cauterets (Le Lys)", km: 36, easy: 21, intermediate: 12, difficult: 3, lifts: 11, elevation: [1730, 2415], url: "https://www.skiresort.com/en/ski-resort/le-lys-cauterets/" },
  ],
  "gourette": [
    { name: "Gourette", km: 28, easy: 15, intermediate: 10, difficult: 3, lifts: 11, elevation: [1350, 2450], url: "https://www.skiresort.com/en/ski-resort/gourette-eaux-bonnes/" },
  ],
  "fontromeu": [
    { name: "Font-Romeu", km: 58, easy: 30, intermediate: 19, difficult: 9, lifts: 24, elevation: [1717, 2213], url: "https://www.skiresort.com/en/ski-resort/font-romeu-bolquere-pyrenees-2000/" },
  ],
  "lesangles": [
    { name: "Les Angles", km: 50, easy: 22, intermediate: 23, difficult: 5, lifts: 23, elevation: [1600, 2376], url: "https://www.skiresort.com/en/ski-resort/les-angles/" },
  ],
  "sierranevada": [
    { name: "Sierra Nevada", km: 112.5, easy: 51.5, intermediate: 53, difficult: 8, lifts: 23, elevation: [2100, 3300], url: "https://www.skiresort.com/en/ski-resort/sierra-nevada-pradollano/" },
  ],
  "valdezcaray": [
    { name: "Valdezcaray", km: 22, easy: 10, intermediate: 10, difficult: 2, lifts: 10, elevation: [1548, 2135], url: "https://www.skiresort.com/en/ski-resort/valdezcaray/", routes: 2 },
  ],
  "altocampoo": [
    { name: "Alto Campoo", km: 27.7, easy: 13.6, intermediate: 10.9, difficult: 3.2, lifts: 11, elevation: [1650, 2125], url: "https://www.skiresort.com/en/ski-resort/alto-campoo/" },
  ],
  "sanisidro": [
    { name: "Cebolledo", km: 20.8, easy: 6.8, intermediate: 9.5, difficult: 4.5, lifts: 7, elevation: [1640, 2030], url: "https://www.skiresort.com/en/ski-resort/san-isidro-zona-cebolledo/", routes: 3.5 },
    { name: "Salencias", km: 6.5, easy: 2.9, intermediate: 3.6, difficult: 0, lifts: 4, elevation: [1502, 1670], url: "https://www.skiresort.com/en/ski-resort/san-isidro-zona-salencias/" },
  ],
  "manzaneda": [
    { name: "Manzaneda", km: 10, easy: 8, intermediate: 2, difficult: 0, lifts: 6, elevation: [1505, 1760], url: "https://www.skiresort.com/en/ski-resort/manzaneda/" },
  ],
  "pinilla": [
    { name: "La Pinilla", km: 21, easy: 14, intermediate: 6, difficult: 1, lifts: 11, elevation: [1484, 2036], url: "https://www.skiresort.com/en/ski-resort/la-pinilla/" },
  ],
  "valdesqui": [
    { name: "Valdesquí", km: 22.3, easy: 18.8, intermediate: 3.5, difficult: 0, lifts: 13, elevation: [1860, 2278], url: "https://www.skiresort.com/en/ski-resort/valdesqui/" },
  ],
  "covatilla": [
    { name: "La Covatilla", km: 17.7, easy: 8, intermediate: 9.7, difficult: 0, lifts: 4, elevation: [1977, 2368], url: "https://www.skiresort.com/en/ski-resort/la-covatilla-sierra-de-bejar/" },
  ],
  "javalambre": [
    { name: "Javalambre", km: 15, easy: 14, intermediate: 1, difficult: 0, lifts: 9, elevation: [1650, 2000], url: "https://www.skiresort.com/en/ski-resort/javalambre/" },
  ],
  "3vallees": [
    { name: "Les 3 Vallées", km: 600, easy: 336, intermediate: 204, difficult: 60, lifts: 159, elevation: [1100, 3230], url: "https://www.skiresort.com/en/ski-resort/les-3-vallees-val-thorens-les-menuires-meribel-courchevel/", routes: 50 },
  ],
  "tignes": [
    { name: "Tignes–Val d'Isère", km: 300, easy: 30, intermediate: 190, difficult: 80, lifts: 80, elevation: [1550, 3456], url: "https://www.skiresort.com/en/ski-resort/tignes-val-disere/" },
  ],
  "serrechevalier": [
    { name: "Serre Chevalier", km: 250, easy: 138, intermediate: 80, difficult: 32.5, lifts: 59, elevation: [1200, 2800], url: "https://www.skiresort.com/en/ski-resort/serre-chevalier-briancon-chantemerle-villeneuve-la-salle-le-monetier-les-bains/" },
  ],
  "montgenevre": [
    { name: "Via Lattea", km: 400, easy: 96, intermediate: 220, difficult: 84, lifts: 69, elevation: [1538, 2789], url: "https://www.skiresort.com/en/ski-resort/via-lattea-sestriere-sauze-doulx-san-sicario-claviere-montgenevre/" },
  ],
  "foretblanche": [
    { name: "La Forêt Blanche", km: 185, easy: 75, intermediate: 90, difficult: 20, lifts: 34, elevation: [1650, 2750], url: "https://www.skiresort.com/en/ski-resort/vars-risoul-la-foret-blanche/" },
  ],
  "les2alpes": [
    { name: "Les 2 Alpes", km: 220, easy: 143, intermediate: 39, difficult: 38, lifts: 40, elevation: [1280, 3523], url: "https://www.skiresort.com/en/ski-resort/les-2-alpes/" },
  ],
  "alpedhuez": [
    { name: "Alpe d'Huez", km: 250, easy: 70, intermediate: 130, difficult: 50, lifts: 68, elevation: [1125, 3330], url: "https://www.skiresort.com/en/ski-resort/alpe-dhuez/" },
  ],
  "valcenis": [
    { name: "Val Cenis", km: 125, easy: 73, intermediate: 42, difficult: 10, lifts: 28, elevation: [1300, 2800], url: "https://www.skiresort.com/en/ski-resort/val-cenis-lanslevillard-lanslebourg-termignon/" },
  ],
  "paradiski": [
    { name: "La Plagne", km: 225, easy: 139, intermediate: 59, difficult: 27, lifts: 74, elevation: [1207, 3167], url: "https://www.skiresort.com/en/ski-resort/la-plagne-paradiski/" },
    { name: "Les Arcs", km: 200, easy: 104, intermediate: 70, difficult: 26, lifts: 52, elevation: [1200, 3226], url: "https://www.skiresort.com/en/ski-resort/les-arcs-peisey-vallandry-paradiski/" },
  ],
  "sybelles": [
    { name: "Les Sybelles", km: 275, easy: 59, intermediate: 194, difficult: 22, lifts: 68, elevation: [1100, 2620], url: "https://www.skiresort.com/en/ski-resort/les-sybelles-le-corbier-la-toussuire-les-bottieres-st-sorlin-st-jean-darves/" },
  ],
  "avoriaz": [
    { name: "Portes du Soleil", km: 580, easy: 310, intermediate: 210, difficult: 60, lifts: 163, elevation: [985, 2254], url: "https://www.skiresort.com/en/ski-resort/les-portes-du-soleil-morzine-avoriaz-les-gets-chatel-morgins-champery/" },
  ],
  "grandmassif": [
    { name: "Le Grand Massif", km: 265, easy: 135, intermediate: 95, difficult: 35, lifts: 63, elevation: [697, 2480], url: "https://www.skiresort.com/en/ski-resort/le-grand-massif-flaine-les-carroz-morillon-samoens-sixt/" },
  ],
  "chamonix": [
    { name: "Brévent-Flégère", km: 56, easy: 11, intermediate: 25, difficult: 20, lifts: 17, elevation: [1030, 2525], url: "https://www.skiresort.com/en/ski-resort/brevent-flegere-chamonix/" },
    { name: "Grands Montets", km: 29, easy: 6, intermediate: 9, difficult: 14, lifts: 8, elevation: [1252, 2765], url: "https://www.skiresort.com/en/ski-resort/grands-montets-argentiere-chamonix/" },
    { name: "Les Houches", km: 55, easy: 25, intermediate: 25, difficult: 5, lifts: 15, elevation: [1000, 1900], url: "https://www.skiresort.com/en/ski-resort/les-houches-saint-gervais-prarion-bellevue-chamonix/" },
  ],
};
SKI.RESORTS.forEach(r => {
  const parts = SKI.FACTS[r.id];
  if (!parts) return;
  // split each part's easy km into green and blue using OpenStreetMap's ratio (js/slopes-data.js)
  parts.forEach(p => {
    const osm = SKI.OSM_SLOPES?.[r.id]?.[p.name];
    if (osm && osm.green + osm.blue > 0) {
      p.green = Math.round((p.easy * osm.green) / (osm.green + osm.blue) * 10) / 10;
      p.blue = Math.round((p.easy - p.green) * 10) / 10;
      p.osm = osm;
    }
  });
  const sum = k => Math.round(parts.reduce((s, p) => s + (p[k] || 0), 0) * 10) / 10;
  r.km = sum("km"); r.lifts = sum("lifts");
  r.slopes = { easy: sum("easy"), intermediate: sum("intermediate"), difficult: sum("difficult"), routes: sum("routes") };
  if (parts.every(p => p.green != null)) { r.slopes.green = sum("green"); r.slopes.blue = sum("blue"); }
  r.elevation = [Math.min(...parts.map(p => p.elevation[0])), Math.max(...parts.map(p => p.elevation[1]))];
  r.factParts = parts;
});

SKI.REGION_NAMES = {
  ES: "Spain", AD: "Andorra", FR: "France",
  "ES-AN": "Andalucía", "ES-AR": "Aragón", "ES-AS": "Asturias", "ES-IB": "Baleares", "ES-CN": "Canarias", "ES-CB": "Cantabria",
  "ES-CM": "Castilla-La Mancha", "ES-CL": "Castilla y León", "ES-CT": "Catalonia", "ES-EX": "Extremadura", "ES-GA": "Galicia",
  "ES-MD": "Madrid", "ES-MC": "Murcia", "ES-NC": "Navarra", "ES-PV": "Basque Country", "ES-RI": "La Rioja", "ES-VC": "Valencia",
  "ES-CE": "Ceuta", "ES-ML": "Melilla", "FR-ZA": "France zone A", "FR-ZB": "France zone B", "FR-ZC": "France zone C",
};

// Who fills each resort on holidays: the regions whose public and school holidays count, with how
// strongly (1 = main market). Region codes: ES-xx Spanish communities, FR-Zx French school zones
// (Toulouse and Montpellier are zone C, Bordeaux zone A), AD Andorra. This is our judgement.
const CAT = {
  catalan: [["ES-CT", 1]],
  aran: [["ES-CT", 1], ["ES-MD", 0.6], ["ES-AR", 0.4]],
  aragon: [["ES-AR", 1], ["ES-MD", 0.6], ["ES-VC", 0.6], ["ES-PV", 0.5], ["ES-NC", 0.5], ["ES-CT", 0.3]],
  andorra: [["AD", 1], ["ES-CT", 1], ["FR-ZC", 0.6], ["ES-VC", 0.4], ["ES-MD", 0.4]],
  frWest: [["FR-ZC", 1], ["FR-ZA", 0.8], ["ES-PV", 0.4], ["ES-NC", 0.4], ["ES-AR", 0.3]],
  frEast: [["FR-ZC", 1], ["ES-CT", 0.7], ["FR-ZA", 0.4]],
  nevada: [["ES-AN", 1], ["ES-MD", 0.6], ["ES-MC", 0.5]],
  madrid: [["ES-MD", 1], ["ES-CL", 0.5]],
  alps: [["FR-ZA", 1], ["FR-ZB", 1], ["FR-ZC", 1]],
};
SKI.CATCHMENT = {
  baqueira: CAT.aran, formigal: CAT.aragon, panticosa: CAT.aragon, cerler: [...CAT.aragon.filter(([r]) => r !== "ES-CT"), ["ES-CT", 0.5]], "astun-candanchu": CAT.aragon,
  boi: CAT.catalan, portaine: CAT.catalan, espot: CAT.catalan, molina: CAT.catalan, portdelcomte: CAT.catalan, nuria: CAT.catalan, vallter: CAT.catalan,
  grandvalira: CAT.andorra, palarinsal: CAT.andorra, arcalis: CAT.andorra,
  grandtourmalet: CAT.frWest, saintlary: CAT.frWest, peyragudes: CAT.frWest, cauterets: CAT.frWest, gourette: CAT.frWest,
  fontromeu: CAT.frEast, lesangles: CAT.frEast,
  sierranevada: CAT.nevada, valdesqui: CAT.madrid, pinilla: CAT.madrid,
  covatilla: [["ES-CL", 1], ["ES-MD", 0.6], ["ES-EX", 0.6]],
  valdezcaray: [["ES-RI", 1], ["ES-PV", 0.8], ["ES-CL", 0.5], ["ES-NC", 0.4]],
  altocampoo: [["ES-CB", 1], ["ES-PV", 0.6], ["ES-CL", 0.6]],
  sanisidro: [["ES-AS", 1], ["ES-CL", 0.8]],
  manzaneda: [["ES-GA", 1]],
  javalambre: [["ES-VC", 1], ["ES-AR", 0.8]],
  "3vallees": CAT.alps, tignes: CAT.alps, chamonix: CAT.alps,
  serrechevalier: CAT.alps, montgenevre: CAT.alps, foretblanche: CAT.alps, les2alpes: CAT.alps, alpedhuez: CAT.alps,
  valcenis: CAT.alps, paradiski: CAT.alps, sybelles: CAT.alps, avoriaz: CAT.alps, grandmassif: CAT.alps,
};

// Snowmaking coverage, as a rough level (share of the pistes the resort can cover with snow cannons).
// high: most of the main runs can be made from scratch in a dry winter; medium: key runs and links;
// low: little, so the resort depends on natural snow. Our judgement, not official figures.
SKI.SNOWMAKING = {
  baqueira: "medium", formigal: "medium", panticosa: "medium", cerler: "medium", "astun-candanchu": "medium",
  boi: "medium", portaine: "medium", espot: "medium", molina: "high", portdelcomte: "medium",
  nuria: "medium", vallter: "medium", grandvalira: "high", palarinsal: "high", arcalis: "low",
  grandtourmalet: "medium", saintlary: "medium", peyragudes: "medium", cauterets: "low", gourette: "medium",
  fontromeu: "high", lesangles: "high", sierranevada: "medium", valdezcaray: "medium", altocampoo: "low",
  sanisidro: "low", manzaneda: "medium", pinilla: "medium", valdesqui: "medium", covatilla: "medium",
  javalambre: "high", "3vallees": "high", tignes: "high", chamonix: "medium",
  serrechevalier: "medium", montgenevre: "medium", foretblanche: "medium", les2alpes: "high", alpedhuez: "high",
  valcenis: "medium", paradiski: "high", sybelles: "medium", avoriaz: "high", grandmassif: "medium",
};
SKI.RESORTS.forEach(r => { r.snowmaking = SKI.SNOWMAKING[r.id] || "low"; });

// Relative snow reliability by month (Nov..May) for each climate region. 1 = best of season.
SKI.MONTH_CURVE = {
  "pyr-atl":       { 11: 0.35, 12: 0.75, 1: 0.95, 2: 1.0, 3: 0.95, 4: 0.6, 5: 0.15 },
  "pyr-cen":       { 11: 0.3,  12: 0.7,  1: 0.9,  2: 1.0, 3: 0.95, 4: 0.6, 5: 0.1 },
  "pyr-med":       { 11: 0.2,  12: 0.6,  1: 0.85, 2: 1.0, 3: 0.85, 4: 0.4, 5: 0.05 },
  "sierra-nevada": { 11: 0.2,  12: 0.55, 1: 0.8,  2: 1.0, 3: 1.0,  4: 0.75, 5: 0.15 },
  "central-north": { 11: 0.1,  12: 0.45, 1: 0.8,  2: 0.9, 3: 0.6,  4: 0.15, 5: 0 },
  "alps":          { 11: 0.5,  12: 0.85, 1: 1.0,  2: 1.0, 3: 0.95, 4: 0.75, 5: 0.35 },
};


// Quick-pick home cities. Any town can be searched; these just save typing.
SKI.QUICK_CITIES = [
  ["Madrid", 40.4168, -3.7038], ["Barcelona", 41.3851, 2.1734], ["Valencia", 39.4699, -0.3763],
  ["Sevilla", 37.3891, -5.9845], ["Zaragoza", 41.6488, -0.8891], ["Málaga", 36.7213, -4.4214],
  ["Bilbao", 43.2630, -2.9350], ["Granada", 37.1773, -3.5986], ["Pamplona", 42.8125, -1.6458],
  ["San Sebastián", 43.3183, -1.9812], ["Valladolid", 41.6523, -4.7245], ["Alicante", 38.3452, -0.4810],
  ["Murcia", 37.9922, -1.1307], ["Oviedo", 43.3614, -5.8494], ["Santander", 43.4623, -3.8099],
  ["Lleida", 41.6176, 0.6200], ["Girona", 41.9794, 2.8214], ["Salamanca", 40.9701, -5.6635],
];

// Month-specific advice shown by the advisor (keyed by month of trip start).
SKI.MONTH_TIPS = {
  11: "November is a gamble: only snowmaking runs are open in most Spanish resorts. Look at the Alps' glaciers or wait.",
  12: "Early December usually means partial openings. High resorts (Boí Taüll, Arcalís, Grandvalira, Baqueira) and those with big snowmaking fleets are the safe bets. Avoid the puente and Christmas weeks if you hate queues.",
  1: "January after Reyes is the sweet spot: cold, good snow quality and the cheapest weeks of the season. Midweek in mid-January is the quietest it gets.",
  2: "February has the deepest base of the season. Watch out for Carnaval and French holidays filling Andorra and the French side; Spanish Aragonese resorts stay calmer.",
  3: "March brings longer days and spring snow, so ski north faces in the afternoon. Sierra Nevada and high Pyrenees shine, while low resorts start to fade. Avoid Semana Santa.",
  4: "April is spring skiing only: go high (Sierra Nevada, Boí Taüll, Baqueira, Grandvalira, Alps). Start early because the snow turns to slush after 13:00.",
  5: "In May only the Alps' high resorts and maybe Sierra Nevada's top lifts remain.",
};

SKI.GUIDE = [
  { title: "Where the snow actually falls",
    body: "Storms from the northwest (Atlantic) load the western and central Pyrenees: Aran (Baqueira), Tena (Formigal), Canfranc (Astún, Candanchú), Arcalís and the French Atlantic side. Storms from the east and south (retorno) favour the Cerdanya, Andorra's east and Sierra Nevada. Check where the next storm comes from before picking a valley." },
  { title: "Buy lift passes online",
    body: "Almost every resort sells cheaper online passes, typically 10–25% below the window price, with the biggest savings bought a week or more ahead. Aramón (Formigal, Cerler, Javalambre) and Grandvalira run dynamic pricing, so midweek and early booking are much cheaper. Each resort card says which price is used (online, ticket office, high season or a dynamic \"from\" price), which season it is for, and links to where it came from. Prices the resort hasn't confirmed for 2026/27 are flagged." },
  { title: "Driving to the mountains",
    body: "Drive times come from a live OpenStreetMap routing service and assume clear roads. Snow on mountain passes (Bonaigua, Envalira, Portalet, Somport) can add hours or close them. Carry chains or snow socks (legally required in some conditions) and check DGT or Bison Futé before leaving. Leave early on Fridays to avoid the queue at the Andorran border and on Valle de Tena roads." },
  { title: "Is the snow going to be there?",
    body: "Spanish snow is unreliable: the same week can be excellent one winter and bare the next. Snow certainty counts how many of the last 10 winters had good natural snow on your exact dates, then adds credit for snowmaking. When it's low, pick a resort with strong snowmaking or high slopes, and book refundable lodging." },
  { title: "Avoiding the crowds",
    body: "Resorts fill up when the regions that drive to them are on holiday. The holiday dates are official: Spanish public holidays (BOE), French school zones, Andorra, and each Spanish region's school calendar. Which regions fill which resort, and how much, is our estimate: Catalan resorts follow Catalonia, Andorra adds French zone C, and Aragón gets Madrid, Valencia and the Basque Country. Puentes (a Monday or Friday next to a holiday) are often the worst days of the season. French February holidays fill Andorra and the French Pyrenees, while Spanish resorts stay fairly calm, except Madrid's Semana Blanca." },
  { title: "Places and packs you find",
    body: "Open a resort's card and add an apartment or a lodging + lift pass pack under 'Where to stay', priced per person or for the whole place. Costs and the ranking then use the cheapest one, or the one you pick. A pack that covers fewer days than your trip gets extra lift days at the normal price added. Extra nights are added at our estimate." },
  { title: "Splitting costs fairly",
    body: "Each car's fuel cost (there and back, pickups included) is split evenly between the people in it, so different cars can cost different amounts per person. Many groups pool fuel and tolls so everyone pays the same. Lodging assumes a shared apartment; hotels in Baqueira or Val Thorens can easily double it." },
  { title: "Weekend versus a full trip",
    body: "For 2 days, stay within about 4h of everyone: the Pyrenees from Madrid, Barcelona, Bilbao or Zaragoza, or Sierra Nevada from the south. For 5+ days a big area (Grandvalira, Baqueira, Formigal or the Alps) is worth the drive, because you won't run out of terrain." },
];

// Tolls for a car, researched 10 December 2026. Which roads a route uses, and which of them are tolled, comes
// from OpenStreetMap via Valhalla (js/services.js). Prices are here, in three layers:
//   operator: the company that sets and collects the toll, to look its prices up (left out where unconfirmed).
//   barriers: a fixed price each time a tolled stretch passes within r km of the point. road, kind
//     (tunnel | barrier) and motorway are for display: a Catalan C- road's sign is blue on its motorway
//     stretches and red elsewhere (the C-16 is motorway Barcelona–Berga, ordinary road from Berga to the Cadí). Catalonia's
//     Generalitat roads and the tunnels charge like this, not per km.
//   roads: € per km on a road, by road number. zones split a road by latitude (first match wins). A
//     European number (E 15) only matches a stretch with no national number, in the given country.
//   average: € per km for any other tolled road, by country, when we have no figure for it.
// Each one-way trip pays each barrier once; there and back pays twice.
SKI.TOLLS = {
  barriers: [
    { id: "vallvidrera", name: "Túnels de Vallvidrera", road: "C-16", operator: "Túnels de Barcelona i Cadí", kind: "tunnel", motorway: true, lat: 41.43, lon: 2.095, r: 2.5, eur: 4.70,
      note: "5,28 € on weekday rush hours.", src: "https://territori.gencat.cat/ca/03_infraestructures_i_mobilitat/carreteres/peatges-tarifes-descomptes/tarifes-peatges/" },
    { id: "lesfonts", name: "Peatge de Les Fonts", road: "C-16", operator: "Autema", kind: "barrier", motorway: true, lat: 41.525, lon: 2.03, r: 1.5, eur: 3.19,
      note: "1,43 € on weekdays with a Via-T tag.", src: "https://www.autema.com/es/tarifas-y-descuentos/tarifas/" },
    { id: "autema", name: "Autema, Terrassa–Manresa", road: "C-16", operator: "Autema", kind: "barrier", motorway: true, lat: 41.665, lon: 1.865, r: 3, eur: 9.76,
      note: "5,81 € on weekdays with a Via-T tag.", src: "https://www.autema.com/es/tarifas-y-descuentos/tarifas/" },
    { id: "cadi", name: "Túnel del Cadí", road: "C-16", operator: "Túnels de Barcelona i Cadí", kind: "tunnel", motorway: false, lat: 42.3, lon: 1.835, r: 3, eur: 14.56,
      note: "Free for some residents of the Cerdanya, Berguedà and Alt Urgell.", src: "https://territori.gencat.cat/ca/03_infraestructures_i_mobilitat/carreteres/peatges-tarifes-descomptes/tarifes-peatges/" },
    { id: "vallcarca", name: "Peatge de Vallcarca (Garraf)", road: "C-32", operator: "Aucat", kind: "barrier", motorway: true, lat: 41.245, lon: 1.86, r: 2.5, eur: 8.42, src: "https://territori.gencat.cat/ca/03_infraestructures_i_mobilitat/carreteres/peatges-tarifes-descomptes/tarifes-peatges/" },
    { id: "cubelles", name: "Peatge de Cubelles", road: "C-32", operator: "Aucat", kind: "barrier", motorway: true, lat: 41.21, lon: 1.68, r: 2, eur: 5.03, src: "https://territori.gencat.cat/ca/03_infraestructures_i_mobilitat/carreteres/peatges-tarifes-descomptes/tarifes-peatges/" },
    { id: "calafell", name: "Peatge de Calafell", road: "C-32", operator: "Aucat", kind: "barrier", motorway: true, lat: 41.2, lon: 1.58, r: 2, eur: 0.79, src: "https://territori.gencat.cat/ca/03_infraestructures_i_mobilitat/carreteres/peatges-tarifes-descomptes/tarifes-peatges/" },
    { id: "envalira", name: "Túnel d'Envalira", road: "CG-2", kind: "tunnel", motorway: false, lat: 42.549, lon: 1.715, r: 2, eur: 8.10,
      note: "8,40 € from 1 January 2027. Free when the pass road is closed.", src: "https://www.altaveu.com/actualitat/infraestructures/peatge-tunel-envalira-encareix-prop-25-2026_72010_102.html" },
    { id: "puymorens", name: "Tunnel du Puymorens", road: "N 20", operator: "ASF", kind: "tunnel", motorway: false, lat: 42.565, lon: 1.81, r: 3, eur: 7.80, src: "https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000053417660" },
  ],
  roads: [
    // State section free since 11 Nov 2026; Álava 6 cents a km; Bizkaia 20% below the 2026 table (Bilbao–Altube 6,85 €, about 37 km)
    { ref: "AP-68", zones: [{ minLat: 43.0, perKm: 0.148, operator: "Interbiak" }, { minLat: 42.75, perKm: 0.06 }, { perKm: 0 }],
      src: "https://www.transportes.gob.es/ministerio/comunicacion/sala-prensa/mar-10112026-1347" },
    { ref: "AP-15", operator: "Audenasa", perKm: 0.11, src: "https://zona-autopistas.com/autopistas-espanolas/autopista-ap-15/" },
    { ref: "A 64", operator: "ASF", perKm: 0.079, src: "https://public-content.vinci-autoroutes.com/PDF/Tarifs-peage-asf/ASF-Guide-tarifaire-2026-maj062026.pdf" },
    { ref: "A 61", operator: "ASF", perKm: 0.079, src: "https://mesinfos.fr/occitanie/prix-des-peages-quelles-hausses-sur-les-autoroutes-d-occitanie-en-2026-239213.html" },
    // Lyon–Le Perthus on A7 + A9 is 55,50 € for about 470 km (ASF class 1 grid, June 2026)
    { ref: "A 9", operator: "ASF", perKm: 0.115, src: "https://public-content.vinci-autoroutes.com/PDF/Tarifs-peage-asf/C1-TARIFS-WEB-2026-maille_maj062026.pdf" },
    { ref: "A 7", operator: "ASF", perKm: 0.115, src: "https://public-content.vinci-autoroutes.com/PDF/Tarifs-peage-asf/C1-TARIFS-WEB-2026-maille_maj062026.pdf" },
    // OpenStreetMap sometimes names the A9/A7 only by its European number; in Spain the E 15 (AP-7) is free
    { ref: "E 15", operator: "ASF", country: "FR", shields: ["A 9", "A 7"], perKm: 0.115, src: "https://public-content.vinci-autoroutes.com/PDF/Tarifs-peage-asf/C1-TARIFS-WEB-2026-maille_maj062026.pdf" },
    // AREA class 1 grid, 1 Feb 2026: St-Quentin-Fallavier–Chambéry 13,40 € / 88 km; Aiton–Ste-Hélène 2,00 € / 17 km;
    // Crolles–Chignin 6,70 € / 51 km; Voreppe–St-Quentin-Fallavier 13,70 € / 100 km; Chatuzange–Voreppe 11,30 € / 79 km
    { ref: "A 43", operator: "AREA", perKm: 0.152, src: "https://voyage.aprr.fr/sites/default/files/2026-01/TARIFS_INTERNES_AREA.pdf" },
    { ref: "A 430", operator: "AREA", perKm: 0.118, src: "https://voyage.aprr.fr/sites/default/files/2026-01/TARIFS_INTERNES_AREA.pdf" },
    { ref: "A 41", operator: "AREA", perKm: 0.131, src: "https://voyage.aprr.fr/sites/default/files/2026-01/TARIFS_INTERNES_AREA.pdf" },
    { ref: "A 48", operator: "AREA", perKm: 0.137, src: "https://voyage.aprr.fr/sites/default/files/2026-01/TARIFS_INTERNES_AREA.pdf" },
    { ref: "A 49", operator: "AREA", perKm: 0.143, src: "https://voyage.aprr.fr/sites/default/files/2026-01/TARIFS_INTERNES_AREA.pdf" },
    // Valence–Grenoble often comes back with only its European number
    { ref: "E 713", operator: "AREA", country: "FR", shields: ["A 49"], perKm: 0.143, src: "https://voyage.aprr.fr/sites/default/files/2026-01/TARIFS_INTERNES_AREA.pdf" },
    // A410 (AREA): 3,20 € for its 25 km, paid at the Saint-Martin-Bellevue barrier
    { ref: "A 410", operator: "AREA", perKm: 0.128, src: "https://voyage.aprr.fr/sites/default/files/2026-02/TARIFS_AREA.pdf" },
    // A40 Autoroute Blanche (ATMB): Scientrier–Cluses 2,30 €, Cluses–Le Fayet 2,50 €, about 40 km
    { ref: "A 40", operator: "ATMB", perKm: 0.12, src: "https://www.atmb.com/telepeage-tarifs/tarifs-peage-autoroute-blanche-a40-vehicules-legers/" },
    // A51 (Escota): Aix–Gap (La Saulce) 14,90 € for about 130 tolled km
    { ref: "A 51", operator: "Escota", perKm: 0.115, src: "https://www.vinci-autoroutes.com/static/b9b8279934080436ee3bba255c7835e2/vinci_autoroutes-tarifs-principales-liaisons-2026.pdf" },
    // Arles–Aix on the A54, A7 and A8 (ASF) costs 5,20 € for about 80 km; no stretch is priced alone, so the
    // A54 (often only E 80, "La Camarguaise") and the A8 from Coudoux to Aix take that average
    { ref: "A 8", operator: "ASF", perKm: 0.065, estimate: true, src: "https://www.vinci-autoroutes.com/static/b9b8279934080436ee3bba255c7835e2/vinci_autoroutes-tarifs-principales-liaisons-2026.pdf" },
    { ref: "A 54", operator: "ASF", perKm: 0.065, estimate: true, src: "https://www.vinci-autoroutes.com/static/b9b8279934080436ee3bba255c7835e2/vinci_autoroutes-tarifs-principales-liaisons-2026.pdf" },
    { ref: "E 80", operator: "ASF", country: "FR", shields: ["A 54"], perKm: 0.065, estimate: true, src: "https://www.vinci-autoroutes.com/static/b9b8279934080436ee3bba255c7835e2/vinci_autoroutes-tarifs-principales-liaisons-2026.pdf" },
    // Grenoble–Chambéry, the A41 south (AREA), often comes back with only E 712
    { ref: "E 712", operator: "AREA", country: "FR", shields: ["A 41"], perKm: 0.131, src: "https://voyage.aprr.fr/sites/default/files/2026-01/TARIFS_INTERNES_AREA.pdf" },
  ],
  // ASF trips in 2026 come to 0.08–0.12 €/km and AREA's to about 0.13; Spanish state toll roads 0.08–0.14 €/km
  average: { ES: 0.10, FR: 0.11, AD: 0, PT: 0.08 },
};

// Official piste maps, as each resort (or its tourist office) publishes them, checked in December 2026.
// Only static maps, each checked by eye to show the whole area it is listed for: where a resort has an interactive
// map too, its static file is used instead. kind: "image" opens in the app's zoomable viewer; "pdf" in an iframe
// (embed: false when the server forbids framing, so it opens in a new tab), at page when the map isn't on page 1.
// Resorts not listed publish no file we can show: their card links Skiresort.info's page of the map instead.
// Several images are large (Sierra Nevada 24 MB, Cerler and Javalambre 14 MB): mb is shown while they load.
SKI.PISTE_MAPS = {
  baqueira: [{ kind: "image", mb: 10, url: "https://baqueira-static.s3.eu-south-2.amazonaws.com/pro/Mapa%20Baqueira%20Beret%2026_27_page-0001.jpg", season: "2026/27" }],
  formigal: [{ kind: "image", mb: 10, url: "https://aramon.com/estaticos/userfiles/image/formigal-panticosa-mapa-pistas-big.jpg" }],
  panticosa: [{ kind: "image", mb: 10, url: "https://aramon.com/estaticos/userfiles/image/formigal-panticosa-mapa-pistas-big.jpg" }],
  cerler: [{ kind: "image", mb: 14, url: "https://aramon.com/estaticos/userfiles/image/cerler-mapa-pistas-big.jpg" }],
  javalambre: [{ kind: "image", mb: 14, url: "https://aramon.com/estaticos/userfiles/image/javalambre-mapa-pistas-big.jpg" }],
  "astun-candanchu": [
    { name: "Astún", kind: "image", url: "https://astun.com/wp-content/uploads/2026/11/plano-pistas-astun.jpg", season: "2026/27" },
    { name: "Candanchú", kind: "image", url: "https://candanchu.com/assets/img/plano-oficial-2600.jpg", season: "2026/27" },
  ],
  portaine: [{ kind: "pdf", mb: 15, url: "https://pirineu365.cat/wp-content/uploads/2026/12/planol_hivern_port-aine2027_AAFF.pdf", season: "2026/27" }],
  espot: [{ kind: "pdf", mb: 12, url: "https://pirineu365.cat/wp-content/uploads/2026/12/planol_hivern_Espot_2027_AAFF.pdf", season: "2026/27" }],
  // La Molina's 2026/27 map leaves Masella out, and Masella has published none: last season's joint map shows both
  molina: [
    { name: "La Molina + Masella", kind: "pdf", mb: 12, url: "https://pirineu365.cat/wp-content/uploads/2025/09/plano_desplegable_molinamasella.pdf", season: "2025/26" },
    { name: "La Molina", kind: "pdf", mb: 14, url: "https://pirineu365.cat/wp-content/uploads/2026/12/planol_hivern_molina_digital_2027.pdf", season: "2026/27" },
  ],
  boi: [{ kind: "image", url: "https://pirineu365.cat/wp-content/uploads/2026/10/planol-hivern-boi-taull-2025_print_AAFF.jpg" }],
  portdelcomte: [{ kind: "image", mb: 5, url: "https://portdelcomte.net/wp-content/uploads/2026/11/Planol-pistes-2026-2048x1445.png", season: "2026/27" }],
  nuria: [{ kind: "pdf", mb: 1, url: "https://pirineu365.cat/wp-content/uploads/2026/12/planol_hivern_nuria_2025_digital1-1.pdf" }],
  vallter: [{ kind: "pdf", mb: 3, url: "https://pirineu365.cat/wp-content/uploads/2026/11/Mapa-Vallter-2026-27-1.pdf", season: "2026/27" }],
  grandvalira: [{ kind: "pdf", mb: 3, url: "https://www.grandvalira.com/sites/default/files/document/2026-02/MAPA_GV26_CAS_0.pdf" }],
  palarinsal: [{ kind: "image", url: "https://www.palarinsal.com/sites/default/files/2026-11/PA_Planigrafia_CAT_CAST_2.jpg", season: "2026/27" }],
  arcalis: [{ kind: "pdf", mb: 2, url: "https://www.ordinoarcalis.com/sites/default/files/document/2025-10/OA_HI-25-26_PLANIGRAFIA_CAT-CAST_PDF_AMB%20LLEGENDA_compressed.pdf", season: "2026/27" }],
  // The resort's own 2025/26 image is only 1700 px wide; the tourist board's 2024/25 PDF of the same map is sharp at any zoom
  grandtourmalet: [{ kind: "pdf", mb: 2, url: "https://cdt65.media.tourinsoft.com/upload/plan-pistes-grand-tourmalet.pdf", season: "2024/25" }],
  saintlary: [{ kind: "image", url: "https://www.saintlary.com/app/uploads/saintlary-tourisme/2026/01/thumbs/59082/plan-des-pistes-2025-de-saint-lary-1920x1357.webp", season: "2025/26" }],
  peyragudes: [{ kind: "image", url: "https://storage.googleapis.com/npy-website-media-prod/peyragudes_plan_pistes_2025_2026.webp", season: "2025/26" }],
  cauterets: [{ kind: "pdf", embed: false, page: 2, mb: 4, url: "https://www.cauterets.com/app/uploads/2025/10/plan-des-pistes-2027-vdef-bd.pdf", season: "2026/27" }],
  gourette: [{ kind: "image", url: "https://www.gourette.com/wp-content/uploads/2026/11/Plan-Pistes-GRT-2026-27.jpg", season: "2026/27" }],
  fontromeu: [{ kind: "pdf", mb: 7, url: "https://pyrenees.media.tourinsoft.eu/upload/Font-Romeu-Pyrenees-2000-plan-pistes.pdf" }],
  sierranevada: [{ kind: "image", mb: 24, url: "https://umb.sierranevada.es/media/kfuh5isp/plano-de-pistas-25112026.jpg", season: "2026/27" }],
  valdezcaray: [{ kind: "image", url: "https://www.valdezcaray.es/wp-content/uploads/2026/11/plano-pistas_2026-27-04.jpg", season: "2026/27" }],
  altocampoo: [{ kind: "image", url: "https://altocampoo.com/wp-content/uploads/2026/12/Plano-de-pistas-AC-2026-27-Imagen.jpg", season: "2026/27" }],
  manzaneda: [{ kind: "image", mb: 4, url: "https://cdn.prod.website-files.com/602ce8707b281f4c8e120a58/6abbc670ba2eadc78ba02450_ad80806492e4a2f2bede1567febe5e0d_Plano_de_Pistas_2027.jpg", season: "2026/27" }],
  valdesqui: [{ kind: "pdf", mb: 3, url: "https://media.valdesqui.es/plano-valdesqui-2020-21.pdf", season: "2020/21" }],
  covatilla: [{ kind: "image", url: "https://www.sierradebejar-lacovatilla.com/wp-content/uploads/2023/03/PLANO-PISTAS-LA-COVATILLA-2022_web.jpg", season: "2022/23" }],
  "3vallees": [{ kind: "image", url: "https://www.les3vallees.com/media/download/plan-3-vallees-2027.jpg", season: "2026/27" }],
  tignes: [{ kind: "pdf", mb: 19, url: "https://public.tignes.net/TIGNES.NET/BROCHURES/PLAN_DES_PISTES.pdf" }],
  chamonix: [
    { name: "Brévent-Flégère", kind: "pdf", embed: false, mb: 2, url: "https://static.apidae-tourisme.com/filestore/objets-touristiques/documents/53/43/43395893/Plan_Hiver_BVT-FLG-27.pdf", season: "2026/27" },
    { name: "Grands Montets", kind: "pdf", embed: false, mb: 3, url: "https://static.apidae-tourisme.com/filestore/objets-touristiques/documents/30/62/43400734/Plan_Hiver_AGM-2027.pdf", season: "2026/27" },
    { name: "Balme (Le Tour)", kind: "pdf", embed: false, mb: 1, url: "https://static.apidae-tourisme.com/filestore/objets-touristiques/documents/47/43/43395887/Plan_Hiver_BLM_27.pdf", season: "2026/27" },
    { name: "Les Houches", kind: "pdf", embed: false, mb: 2, url: "https://static.apidae-tourisme.com/filestore/objets-touristiques/documents/207/159/43687887/Plan_Hiver_HCH-2027.pdf", season: "2026/27" },
  ],
  serrechevalier: [{ kind: "image", url: "https://www.serre-chevalier.com/sites/default/files/styles/1440_auto/public/2026-11/planpistesserre-chevalier2026-2027.jpg?itok=FYt8ErV-", season: "2026/27" }],
  montgenevre: [{ kind: "pdf", page: 2, mb: 1, url: "https://montgenevre.com/wp-content/uploads/2025/12/Skimap-2025-2026-DEF_compressed.pdf", season: "2025/26" }],
  les2alpes: [{ kind: "image", url: "https://woody.cloudly.space/app/uploads/les-deux-alpes/2026/11/2027-Plan_Hiver_Vo_MD.jpg", season: "2026/27" }],
  alpedhuez: [{ kind: "pdf", mb: 1, url: "https://www.alpedhuez.com/wp-content/uploads/2026/11/alpedhuez-plan-des-pistes-2026-27.pdf", season: "2026/27" }],
  paradiski: [
    { name: "Paradiski", kind: "pdf", mb: 6, url: "https://en.la-plagne.com/sites/default/files/brochures/pdf/PlanPistesParadiski2026_0.pdf" },
    { name: "La Plagne", kind: "pdf", mb: 6, url: "https://en.la-plagne.com/sites/default/files/brochures/pdf/PlanPistesLaPlagne2026.pdf" },
    { name: "Les Arcs", kind: "pdf", mb: 53, url: "https://downloads.ctfassets.net/4a1jxa5u6hbl/2nNfSpPQn4frYV2WfZtBFX/42d51de4a941266997b5655553555597/PlanPistesLesArcs2027_avec_Legende-HD.pdf", season: "2026/27" },
  ],
  foretblanche: [
    { name: "La Forêt Blanche", kind: "pdf", mb: 1, url: "https://www.vars.com/app/uploads/vars/2026/10/Vars-Risoul-Fond2027BD.pdf", season: "2026/27" },
    { name: "Risoul", kind: "pdf", mb: 5, url: "https://files.ublo.app/production/LBM%20RISOUL/Plans/26-27/RIS_plan-des-pistes_H2026-27.pdf", season: "2026/27" },
  ],
  sybelles: [{ kind: "pdf", mb: 1, url: "https://www.le-corbier.com/wp-content/uploads/2026/12/Vdef-bis_PDP-26-27.pdf.pdf", season: "2026/27" }],
  // The Portes du Soleil publishes one map per sector: the whole-area file (48 MB) shows only Morzine–Les Gets on page 1
  avoriaz: [
    { name: "Avoriaz", kind: "pdf", mb: 8, url: "https://www.portesdusoleil.com/app/uploads/lesportesdusoleil/2026/11/PDS_PLAN-HIVER-2026-27_AVORIAZ.pdf", season: "2026/27" },
    { name: "Morzine–Les Gets", kind: "pdf", mb: 9, url: "https://www.portesdusoleil.com/app/uploads/lesportesdusoleil/2026/11/PDS_PLAN-HIVER-2026-27_MORZINE.pdf", season: "2026/27" },
    { name: "Châtel", kind: "pdf", mb: 8, url: "https://www.portesdusoleil.com/app/uploads/lesportesdusoleil/2026/11/PDS_PLAN-HIVER-2026-27_CHATEL.pdf", season: "2026/27" },
  ],
  grandmassif: [{ kind: "pdf", embed: false, mb: 2, url: "https://www.grand-massif.com/content/uploads/2026/11/Grand_Massif_Plan_Pistes.pdf", season: "2026/27" }],
};
