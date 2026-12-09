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
  { id: "formigal", name: "Formigal-Panticosa", country: "ES", area: "Valle de Tena, Huesca", region: "pyr-atl",
    lat: 42.7742, lon: -0.3628, base: 1500, top: 2250, km: 178, lifts: 38, lodging: 40, quality: 4,
    season: [12, 4], url: "https://www.aramon.com",
    notes: "Huge, cruisy terrain and the best value of the big resorts. Exposed to wind, so check the wind forecast. Aramón's online prices are usually well below the window price. The après in Formigal and Sallent is lively." },
  { id: "cerler", name: "Cerler", country: "ES", area: "Benasque, Huesca", region: "pyr-cen",
    lat: 42.5888, lon: 0.5372, base: 1500, top: 2630, km: 80, lifts: 19, lodging: 38, quality: 3.5,
    season: [12, 4], url: "https://www.aramon.com",
    notes: "High and quiet, with Benasque as a lovely base village. It has good snow reliability at the top, and the access road from the south is long." },
  { id: "astun-candanchu", name: "Astún-Candanchú", country: "ES", area: "Canfranc, Huesca", region: "pyr-atl",
    lat: 42.7889, lon: -0.5281, base: 1560, top: 2400, km: 101, lifts: 36, lodging: 35, quality: 4,
    season: [12, 4], url: "https://candanchu.com/es/forfait-conjunto-astun-candanchu",
    notes: "Two resorts 3 km apart with one shared pass. A shuttle bus links them in about 10 minutes, so treat them as one area. Astún has the modern lifts and a high base; Candanchú has the steeper, classic terrain. Jaca and Canfranc are good bases. Routes go to Candanchú, on the main road." },
  { id: "boi", name: "Boí Taüll", country: "ES", area: "Vall de Boí, Lleida", region: "pyr-cen",
    lat: 42.4766, lon: 0.8714, base: 2020, top: 2751, km: 45, lifts: 12, lodging: 35, quality: 3,
    season: [12, 4], url: "https://www.boitaullresort.com",
    notes: "It has the highest skiing in the Pyrenees, so snow holds late. Small, with Romanesque churches in the valley for a rest day." },
  { id: "portaine", name: "Port Ainé", country: "ES", area: "Pallars Sobirà, Lleida", region: "pyr-cen",
    lat: 42.4267, lon: 1.2003, base: 1650, top: 2440, km: 27, lifts: 7, lodging: 32, quality: 2.5,
    season: [12, 4], url: "https://www.portaine.cat",
    notes: "A good-value family resort. Combine it with Espot on the same Pallars pass." },
  { id: "espot", name: "Espot", country: "ES", area: "Pallars Sobirà, Lleida", region: "pyr-cen",
    lat: 42.5631, lon: 1.0858, base: 1500, top: 2320, km: 26, lifts: 7, lodging: 32, quality: 2.5,
    season: [12, 4], url: "https://www.espotesqui.cat",
    notes: "Small, wooded and pretty. Useful on stormy days when exposed resorts close lifts." },
  { id: "molina", name: "La Molina + Masella", country: "ES", area: "Cerdanya, Girona", region: "pyr-med",
    lat: 42.3400, lon: 1.9200, base: 1600, top: 2537, km: 141, lifts: 32, lodging: 40, quality: 3.5,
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
    lat: 42.5600, lon: 1.4900, base: 1550, top: 2560, km: 63, lifts: 30, lodging: 35, quality: 3.5,
    season: [12, 4], url: "https://www.palarinsal.com",
    notes: "Forested Pal is the place on bad-visibility days, and Arinsal has the snow park. Cheaper lodging in La Massana." },
  { id: "arcalis", name: "Ordino Arcalís", country: "AD", area: "Ordino, Andorra", region: "pyr-atl",
    lat: 42.6339, lon: 1.4846, base: 1940, top: 2625, km: 30, lifts: 13, lodging: 35, quality: 4,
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
    lat: 43.0560, lon: -0.3350, base: 1350, top: 2450, km: 42, lifts: 15, lodging: 33, quality: 3,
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
    lat: 42.2647, lon: -3.0153, base: 1530, top: 2125, km: 22, lifts: 9, lodging: 30, quality: 2,
    season: [12, 3], url: "https://www.valdezcaray.es",
    notes: "A handy day trip from Bilbao, Logroño or Burgos. Low and short-seasoned, so go after a storm." },
  { id: "altocampoo", name: "Alto Campoo", country: "ES", area: "Cantabria", region: "central-north",
    lat: 43.0372, lon: -4.3767, base: 1650, top: 2175, km: 27, lifts: 12, lodging: 30, quality: 2.5,
    season: [12, 3], url: "https://altocampoo.com",
    notes: "Cantabrian snow comes in big bursts. It has a wild setting and is good for Santander, Bilbao and Burgos." },
  { id: "sanisidro", name: "San Isidro", country: "ES", area: "León", region: "central-north",
    lat: 43.0611, lon: -5.3683, base: 1500, top: 2150, km: 33, lifts: 21, lodging: 28, quality: 2.5,
    season: [12, 3], url: "https://www.dipuleon.es",
    notes: "The biggest in the Cantabrian range and cheap. The best option from Asturias and León." },
  { id: "manzaneda", name: "Manzaneda", country: "ES", area: "Ourense", region: "central-north",
    lat: 42.2580, lon: -7.2570, base: 1500, top: 1780, km: 14, lifts: 7, lodging: 30, quality: 1.5,
    season: [1, 3], url: "https://www.manzaneda.com",
    notes: "This is Galicia's only resort. It is very low, so treat it as a fun day out rather than a trip." },
  { id: "pinilla", name: "La Pinilla", country: "ES", area: "Segovia", region: "central-north",
    lat: 41.2069, lon: -3.4692, base: 1500, top: 2273, km: 20, lifts: 13, lodging: 30, quality: 2,
    season: [12, 3], url: "https://lapinilla.es",
    notes: "Under 2h from Madrid, with a reasonable vertical. It depends on snowmaking in dry years." },
  { id: "valdesqui", name: "Valdesquí", country: "ES", area: "Madrid", region: "central-north",
    lat: 40.8000, lon: -3.9600, base: 1860, top: 2278, km: 20, lifts: 11, lodging: 0, quality: 2,
    season: [12, 3], url: "https://www.valdesqui.es",
    notes: "It is Madrid's day-trip resort, about 1h15. Weekends are saturated and parking fills early, so go midweek or arrive by 8:30. No lodging needed." },
  { id: "covatilla", name: "La Covatilla", country: "ES", area: "Béjar, Salamanca", region: "central-north",
    lat: 40.3567, lon: -5.7194, base: 1980, top: 2380, km: 20, lifts: 7, lodging: 28, quality: 2,
    season: [12, 3], url: "https://www.sierradebejar-lacovatilla.com",
    notes: "Small but high. It suits Salamanca, Extremadura and western Madrid." },
  { id: "javalambre", name: "Javalambre", country: "ES", area: "Teruel", region: "central-north",
    lat: 40.1039, lon: -1.0136, base: 1650, top: 2000, km: 12, lifts: 8, lodging: 30, quality: 2,
    season: [12, 3], url: "https://www.aramon.com",
    notes: "It is the closest snow to Valencia, about 2h. Cold and dry, so snowmaking does the work." },

  // ---------- Alps (long trip) ----------
  { id: "3vallees", name: "Les 3 Vallées (Val Thorens)", country: "FR", area: "Savoie, Alps", region: "alps",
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
];

// Adult 1-day lift pass, researched December 2026. Never estimated: each figure comes from the
// linked source, and `verified` is false when it isn't the resort's own 2026/27 price
// (older season, a guide or a reseller). eur: null means no price could be found.
// kind: online | window | single (same online and at the window) | from (dynamic "from" price) |
//       high (high-season price) | train (includes the rack railway)
SKI.PRICES = {
  "astun-candanchu": { eur: 54.5, kind: "online", season: "2026/27", verified: true, src: "https://candanchu.com/es/forfaits", note: "One pass for both resorts. 59,50 € at the ticket office." },
  baqueira: { eur: 74, kind: "high", season: "2026/27", verified: false, src: "https://www.vivla.com/es/blog/guia-baqueira", note: "Baqueira hadn't published its 2026/27 day price where we could read it. Guides quote 70–74 € depending on the card." },
  formigal: { eur: 53.5, kind: "from", season: "2026/27", verified: true, src: "https://www.aramon.com/formigal-panticosa/tarifas-formigal-panticosa.html", note: "Online price varies by date. From 63 € at the ticket office." },
  cerler: { eur: 50.1, kind: "from", season: "2026/27", verified: true, src: "https://www.aramon.com/cerler/tarifas-cerler.html", note: "Online price varies by date. From 59 € at the ticket office." },
  javalambre: { eur: 36.1, kind: "from", season: "2026/27", verified: true, src: "https://www.aramon.com/javalambre/tarifas-javalambre.html", note: "Online price varies by date. From 42,50 € at the ticket office." },
  molina: { eur: 57, kind: "online", season: "2026/27", verified: true, src: "https://www.masella.com/ca/paginas/preus_forfets_alp2500", note: "Alp2500 pass, La Molina and Masella. 60 € at the ticket office. La Molina only: 49 €." },
  portdelcomte: { eur: 45.5, kind: "high", season: "2026/27", verified: true, src: "https://portdelcomte.net/tarifes-generals/", note: "Low season 39 €." },
  nuria: { eur: 41, kind: "train", season: "2026/27", verified: true, src: "https://pirineu365.cat/valldenuria/estacio/tarifes/", note: "Rack railway from Queralbs plus ski pass. Ski pass alone 23,50 €." },
  vallter: { eur: 35, kind: "online", season: "2026/27", verified: true, src: "https://pirineu365.cat/vallter/estacio/tarifes/", note: "About 3 € more at the ticket office." },
  portaine: { eur: 44, kind: "online", season: "2026/27", verified: true, src: "https://pirineu365.cat/portaine/estacio/tarifes/", note: "About 3 € more at the ticket office." },
  espot: { eur: 39, kind: "online", season: "2026/27", verified: true, src: "https://pirineu365.cat/espotesqui/estacio/tarifes/", note: "About 3 € more at the ticket office." },
  boi: { eur: 44, kind: "single", season: "2024/25", verified: false, src: "https://pirineu365.cat/en/boitaull/resort/rates/", note: "No 2026/27 price found. This is the last published adult day price, from November 2024." },
  grandvalira: { eur: 69, kind: "from", season: "2026/27", verified: false, src: "https://www.caranvasports.com/blogs/esqui/forfait-andorra-2026-27-grandvalira-pal-arinsal-ordino-arcalis", note: "Grandvalira only shows prices for chosen dates (dynamic). 69 € is a reseller's 2026/27 adult price. It's up to 15% cheaper online in advance." },
  palarinsal: { eur: null, kind: "from", season: "2026/27", verified: false, src: "https://www.palarinsal.com/en/ski-pass/day-pass", note: "Dynamic prices, only shown for chosen dates. Up to 15% off online in advance." },
  arcalis: { eur: null, kind: "from", season: "2026/27", verified: false, src: "https://www.ordinoarcalis.com/en/ski-pass/day", note: "Dynamic prices, only shown for chosen dates. Buying 2+ days also covers Pal Arinsal." },
  grandtourmalet: { eur: 52, kind: "single", season: "2025/26", verified: false, src: "https://www.skiinfo.fr/pyrenees/la-mongie-bareges/forfaits-de-ski.html", note: "No 2026/27 price found. Last listed adult day price (May 2025)." },
  saintlary: { eur: 54.5, kind: "single", season: "2025/26", verified: false, src: "https://www.altiservice.com/sites/default/files/2025-09/2025_Saint-Lary_Hiver_Fiche-Tarifs_paysage_v5.pdf", note: "No 2026/27 price found. Official 2025/26 price before online discounts of 15–20%." },
  peyragudes: { eur: 51, kind: "single", season: "2026/27", verified: false, src: "https://www.alti-mag.com/tarifs-forfaits-de-ski/forfaits-de-ski-pyrenees", note: "From a ski-price guide; the resort publishes its grid as an image. Online Early Ski deals up to 40% off." },
  cauterets: { eur: 46, kind: "single", season: "2026/27", verified: true, src: "https://www.cauterets.com/faire-du-ski/comment-choisir-son-forfait-hiver/", note: "Online promo days up to 40% off." },
  gourette: { eur: 45, kind: "single", season: "2026/27", verified: true, src: "https://www.gourette.com/la-station-en-hiver/le-ski/acheter-son-forfait-de-ski/", note: "" },
  fontromeu: { eur: 49.5, kind: "from", season: "2026/27", verified: false, src: "https://guide-ski.fr/?p=10382", note: "From a ski guide; the resort's own prices are in the Altiservice shop." },
  lesangles: { eur: 47, kind: "single", season: "2026/27", verified: false, src: "https://www.skiinfo.fr/pyrenees/les-angles/forfaits-de-ski-saison.html", note: "Listed by Skiinfo (updated August 2026), not the resort." },
  sierranevada: { eur: 66, kind: "high", season: "2026/27", verified: false, src: "https://www.granadadirect.com/sierra-nevada/forfait/", note: "Sierra Nevada prices change with its calendar and the official page shows no figure. Guides quote 52–69 € for adults; 66 € is the high-season figure." },
  valdezcaray: { eur: 29, kind: "high", season: "2026/27", verified: true, src: "https://www.valdezcaray.es/tarifas-y-calendario/", note: "Low season 22,50 €." },
  altocampoo: { eur: 40, kind: "online", season: "2026/27", verified: true, src: "https://altocampoo.com/tarifas/", note: "42 € at the ticket office." },
  sanisidro: { eur: null, kind: "single", season: "2026/27", verified: false, src: "https://www.dipuleon.es", note: "No 2026/27 price found." },
  manzaneda: { eur: 28, kind: "high", season: "2026/27", verified: true, src: "https://www.manzaneda.com/tarifas/tarifas-invierno", note: "Low season 23 €." },
  pinilla: { eur: null, kind: "single", season: "2026/27", verified: false, src: "https://lapinilla.es", note: "No 2026/27 price found. The season is planned from 26 Dec 2026 to 28 Mar 2027." },
  valdesqui: { eur: 47, kind: "window", season: "2026/27", verified: true, src: "https://valdesqui.es/forfait-de-dia/", note: "36 € if fewer than 11 km are open. 41 € on skier's day." },
  covatilla: { eur: 29, kind: "high", season: "2025/26", verified: false, src: "https://www.sierradebejar-lacovatilla.com/tarifas-forfait/", note: "Official table, but it may still be last season's: its calendar is labelled 2025-2026. Low season 20 €." },
  "3vallees": { eur: 84.2, kind: "from", season: "2026/27", verified: true, src: "https://www.les3vallees.com/fr/guide/tous-les-forfaits-de-ski/forfaits-journees", note: "From 19 December. Saturdays about 67 €." },
  tignes: { eur: 78, kind: "single", season: "2026/27", verified: true, src: "https://www.tignes.net/ski/forfaits-ski", note: "Tignes–Val d'Isère area. Tignes only 70 €." },
  chamonix: { eur: 77, kind: "high", season: "2026/27", verified: false, src: "https://www.freeride.com/ski-resorts/chamonix/lift-tickets/", note: "Le Pass, dynamic pricing. From 49 € booked early online (official)." },
};
SKI.RESORTS.forEach(r => { r.price = SKI.PRICES[r.id] || { eur: null, verified: false, note: "No price found." }; r.pass = r.price.eur; });

// Skiresort.info scores (December 2026): one worldwide 5-star scale, the same 18 criteria for every
// resort. "test" = full on-site test; "evaluation" = computed from facts (size, slopes, lifts) only.
SKI.RATINGS = {
  "baqueira": { stars: 4.2, kind: "test", url: "https://www.skiresort.com/en/ski-resort/baqueira-beret/test-report/" },
  "formigal": { parts: [
    { name: "Formigal", stars: 4.0, kind: "test", km: 143, url: "https://www.skiresort.com/en/ski-resort/formigal/" },
    { name: "Panticosa", stars: 3.1, kind: "evaluation", km: 35, url: "https://www.skiresort.com/en/ski-resort/panticosa/" },
  ] },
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
  baqueira: CAT.aran, formigal: CAT.aragon, cerler: [...CAT.aragon.filter(([r]) => r !== "ES-CT"), ["ES-CT", 0.5]], "astun-candanchu": CAT.aragon,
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
};

// Snowmaking coverage, as a rough level (share of the pistes the resort can cover with snow cannons).
// high: most of the main runs can be made from scratch in a dry winter; medium: key runs and links;
// low: little, so the resort depends on natural snow. Our judgement, not official figures.
SKI.SNOWMAKING = {
  baqueira: "medium", formigal: "medium", cerler: "medium", "astun-candanchu": "medium",
  boi: "medium", portaine: "medium", espot: "medium", molina: "high", portdelcomte: "medium",
  nuria: "medium", vallter: "medium", grandvalira: "high", palarinsal: "high", arcalis: "low",
  grandtourmalet: "medium", saintlary: "medium", peyragudes: "medium", cauterets: "low", gourette: "medium",
  fontromeu: "high", lesangles: "high", sierranevada: "medium", valdezcaray: "medium", altocampoo: "low",
  sanisidro: "low", manzaneda: "medium", pinilla: "medium", valdesqui: "medium", covatilla: "medium",
  javalambre: "high", "3vallees": "high", tignes: "high", chamonix: "medium",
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
