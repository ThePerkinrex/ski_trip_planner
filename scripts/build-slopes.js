// Builds src/js/slopes-data.js: how much of each resort's easy terrain is green and how much is blue.
//
// Skiresort.info (our km source, SKI.FACTS in js/data.js) groups slopes into three levels, so green and
// blue are both "easy". OpenStreetMap tags each run with its colour (piste:difficulty novice = green,
// easy = blue, intermediate = red, advanced/expert = black), and OpenSkiMap.org totals those per ski area.
// We keep Skiresort.info's km and use OpenStreetMap's green/blue ratio to split its easy km.
//
// Areas are matched by their OpenStreetMap id (stable between releases), one or more per part of SKI.FACTS.
// Usage: node scripts/build-slopes.js   (downloads ~20 MB once, cached in scripts/.cache)
const fs = require("fs");
const path = require("path");

const URL = "https://tiles.openskimap.org/geojson/ski_areas.geojson";
const CACHE = path.join(__dirname, ".cache", "openskimap-ski_areas.geojson");

// resort id -> part name (as in SKI.FACTS) -> OpenStreetMap ids of the ski areas that make it up
const AREAS = {
  baqueira: { "Baqueira Beret": ["relation/2924735"] },
  formigal: { Formigal: ["relation/2946764"] },
  panticosa: { Panticosa: ["relation/3545063"] },
  cerler: { Cerler: ["relation/2927134"] },
  "astun-candanchu": { "Astún": ["relation/4631874"], "Candanchú": ["relation/4631868"] },
  boi: { "Boí Taüll": ["relation/2928027"] },
  portaine: { "Port Ainé": ["relation/4638625"] },
  espot: { Espot: ["relation/4638630"] },
  molina: { "La Molina + Masella": ["relation/19938694", "relation/19938775"] },
  portdelcomte: { "Port del Comte": ["way/738136889"] },
  nuria: { "Vall de Núria": ["relation/3949536"] },
  vallter: { "Vallter 2000": ["relation/7811657"] },
  grandvalira: { Grandvalira: ["relation/3445954", "relation/5381952"] }, // 5381952 "Canaro" is Grandvalira's Canillo side
  palarinsal: { "Pal Arinsal": ["relation/4638280"] },
  arcalis: { "Ordino Arcalís": ["relation/4638282"] },
  grandtourmalet: { "Grand Tourmalet": ["relation/2927196"] },
  saintlary: { "Saint-Lary": ["relation/2926613"] },
  peyragudes: { Peyragudes: ["relation/2881648"] },
  cauterets: { "Cauterets (Le Lys)": ["relation/2883644"] },
  gourette: { Gourette: ["relation/4631854"] },
  fontromeu: { "Font-Romeu": ["relation/2946754"] },
  lesangles: { "Les Angles": ["relation/2946722"] },
  sierranevada: { "Sierra Nevada": ["way/654498540"] },
  valdezcaray: { Valdezcaray: ["way/843625525"] },
  altocampoo: { "Alto Campoo": ["relation/2641663"] },
  sanisidro: { Cebolledo: ["way/178706604", "way/808834228"], Salencias: ["way/194973300"] },
  manzaneda: { Manzaneda: ["way/200619909"] },
  pinilla: { "La Pinilla": ["relation/3545058"] },
  valdesqui: { "Valdesquí": ["relation/6134892"] },
  covatilla: { "La Covatilla": ["relation/6416280"] },
  javalambre: { Javalambre: ["relation/8534686"] },
  "3vallees": { "Les 3 Vallées": ["relation/3545276"] },
  tignes: { "Tignes–Val d'Isère": ["way/45421423"] },
  serrechevalier: { "Serre Chevalier": ["relation/3160540"] },
  montgenevre: { "Via Lattea": ["way/45438172"] }, // only Montgenèvre's own area is mapped as French; its colours stand in for the whole
  foretblanche: { "La Forêt Blanche": ["relation/17247901"] },
  les2alpes: { "Les 2 Alpes": ["way/45146739"] },
  alpedhuez: { "Alpe d'Huez": ["way/45438982"] },
  valcenis: { "Val Cenis": ["way/332881926"] },
  paradiski: { "La Plagne": ["relation/5994157"], "Les Arcs": ["relation/5994162"] },
  sybelles: { "Les Sybelles": ["relation/6960124"] },
  avoriaz: { "Portes du Soleil": ["relation/19457834"] },
  grandmassif: { "Le Grand Massif": ["relation/5994258"] },
  chamonix: { "Brévent-Flégère": ["way/642247840"], "Grands Montets": ["way/642251577"], "Les Houches": ["relation/5993393"] },
};

(async () => {
  fs.mkdirSync(path.dirname(CACHE), { recursive: true });
  if (!fs.existsSync(CACHE)) {
    console.log(`Downloading ${URL}`);
    const res = await fetch(URL, { signal: AbortSignal.timeout(300000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    fs.writeFileSync(CACHE, Buffer.from(await res.arrayBuffer()));
  }
  const data = JSON.parse(fs.readFileSync(CACHE, "utf8"));
  const byOsm = new Map();
  for (const f of data.features) {
    for (const s of f.properties.sources || []) if (s.type === "openstreetmap") byOsm.set(s.id, f.properties);
  }
  const out = {};
  const r1 = x => Math.round(x * 10) / 10;
  for (const [resort, parts] of Object.entries(AREAS)) {
    out[resort] = {};
    for (const [part, ids] of Object.entries(parts)) {
      const t = { green: 0, blue: 0, red: 0, black: 0, osm: [] };
      for (const id of ids) {
        const p = byOsm.get(id);
        if (!p) { console.warn(`  ${resort} / ${part}: ${id} not found in OpenSkiMap`); continue; }
        const d = p.statistics?.runs?.byActivity?.downhill?.byDifficulty || {};
        const L = k => d[k]?.lengthInKm || 0;
        t.green += L("novice"); t.blue += L("easy"); t.red += L("intermediate"); t.black += L("advanced") + L("expert");
        t.osm.push(id);
      }
      for (const k of ["green", "blue", "red", "black"]) t[k] = r1(t[k]);
      out[resort][part] = t;
      console.log(`${resort.padEnd(16)} ${part.padEnd(20)} green ${t.green} blue ${t.blue} red ${t.red} black ${t.black}`);
    }
  }
  const file = path.join(__dirname, "..", "src", "js", "slopes-data.js");
  fs.writeFileSync(file, `// Generated by scripts/build-slopes.js on ${new Date().toISOString().slice(0, 10)}. Do not edit by hand.
// Run km by colour per ski area, from OpenStreetMap via OpenSkiMap.org (© OpenStreetMap contributors, ODbL).
// Used only for the green/blue ratio inside Skiresort.info's "easy" km.
var SKI = window.SKI = window.SKI || {};
SKI.OSM_SLOPES = ${JSON.stringify(out)};
`);
  console.log(`Wrote ${file}`);
})().catch(e => { console.error(e); process.exit(1); });
