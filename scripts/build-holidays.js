// Builds src/js/holidays-data.js: the holidays that fill ski resorts, for one season (1 Nov – 31 May).
//
// - Public holidays for Spain (national and regional), Andorra and France, and school holidays for
//   France (by zone A/B/C) and Andorra: OpenHolidays API (openholidaysapi.org), official data.
// - Spain's 2027 public holidays come from the BOE when OpenHolidays doesn't have them yet.
// - Spanish school holidays: OpenHolidays doesn't cover them, so they're entered below from the
//   2026/27 regional school calendars, with the source for each. Asturias and Cantabria are missing
//   because no published dates could be found; País Vasco centres set their own dates around a
//   minimum range.
//
// Usage: node scripts/build-holidays.js [seasonStartYear]   e.g. 2026 for the 2026/27 season
const fs = require("fs");
const path = require("path");

const year = Number(process.argv[2]) || (new Date().getMonth() >= 5 ? new Date().getFullYear() : new Date().getFullYear() - 1);
const from = `${year}-11-01`, to = `${year + 1}-05-31`;

const T = "https://talent24h.okdiario.com/calendario-escolar-2026-2027-por-comunidades-con-las-fechas-de-navidad-semana-santa-y-final-de-las-clases/";
const M = "https://www.micole.net/blog/educacion/calendario-escolar-espana-2026-2027-fechas-clave/";
const H = "https://www.hola.com/al-dia/20260605905646/calendario-escolar-madrid-2026-2027-fechas-puentes-semana-blanca/";
// [region, christmas, easter, extra breaks, source, note]
const ES_SCHOOL_2026 = [
  ["AN", ["2026-12-23", "2027-01-07"], ["2027-03-22", "2027-03-28"], [], T, "Dates vary by province."],
  ["AR", ["2026-12-22", "2027-01-06"], ["2027-03-25", "2027-04-02"], [], M],
  ["IB", ["2026-12-23", "2027-01-06"], ["2027-03-25", "2027-04-04"], [], M],
  ["CN", ["2026-12-23", "2027-01-08"], ["2027-03-22", "2027-03-26"], [], M],
  ["CM", ["2026-12-23", "2027-01-08"], ["2027-03-22", "2027-03-29"], [], M, "Sources differ on the end of Christmas (8 or 10 Jan)."],
  ["CL", ["2026-12-23", "2027-01-10"], ["2027-03-20", "2027-03-30"], [], M],
  ["CT", ["2026-12-22", "2027-01-07"], ["2027-03-20", "2027-03-29"], [], M],
  ["VC", ["2026-12-22", "2027-01-06"], ["2027-03-25", "2027-04-05"], [], M],
  ["EX", ["2026-12-23", "2027-01-07"], ["2027-03-22", "2027-03-29"], [], M],
  ["GA", ["2026-12-22", "2027-01-07"], ["2027-03-22", "2027-03-29"], [], M],
  ["RI", ["2026-12-23", "2027-01-06"], ["2027-03-25", "2027-04-04"], [], T],
  ["MD", ["2026-12-23", "2027-01-10"], ["2027-03-19", "2027-03-29"], [["2027-02-12", "2027-02-15", "Semana Blanca"]], H],
  ["MC", ["2026-12-24", "2027-01-06"], ["2027-03-22", "2027-03-29"], [], M],
  ["NC", ["2026-12-23", "2027-01-10"], ["2027-03-25", "2027-04-04"], [], M],
  ["PV", ["2026-12-24", "2027-01-06"], ["2027-03-25", "2027-03-29"], [], M, "Minimum range; each school sets its own dates around it."],
];

// Spain's 2027 public holidays (Jan–Apr), from the official BOE resolution, because OpenHolidays
// hadn't published Spain's 2027 calendar yet. null regions = all of Spain.
const BOE = "https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-21254";
const ES_PUBLIC_2027 = [
  ["2027-01-01", ["New Year's Day", "Año Nuevo", "Cap d'Any"], null],
  ["2027-01-06", ["Epiphany", "Epifanía del Señor", "Reis"], null],
  ["2027-03-01", ["Andalusia Day", "Día de Andalucía", "Dia d'Andalusia"], ["AN"]],
  ["2027-03-01", ["Balearic Islands Day", "Día de les Illes Balears", "Dia de les Illes Balears"], ["IB"]],
  ["2027-03-19", ["St Joseph's Day", "San José", "Sant Josep"], ["GA", "MD", "MC", "NC", "VC"]],
  ["2027-03-25", ["Maundy Thursday", "Jueves Santo", "Dijous Sant"], ["AN", "AR", "AS", "IB", "CN", "CB", "CM", "CL", "EX", "GA", "MD", "MC", "NC", "PV", "RI", "CE", "ML"]],
  ["2027-03-26", ["Good Friday", "Viernes Santo", "Divendres Sant"], null],
  ["2027-03-29", ["Easter Monday", "Lunes de Pascua", "Dilluns de Pasqua"], ["IB", "CT", "NC", "PV", "RI", "VC"]],
  ["2027-04-23", ["Aragon Day", "San Jorge, Día de Aragón", "Sant Jordi, Dia d'Aragó"], ["AR"]],
  ["2027-04-23", ["Castile and León Day", "Fiesta de Castilla y León", "Festa de Castella i Lleó"], ["CL"]],
];

// Spanish and Catalan names for holidays OpenHolidays only names in English (Andorra lacks Spanish, France both)
const NAMES = {
  "All Saints Holidays": ["Vacaciones de Todos los Santos", "Vacances de Tots Sants"],
  "All Saints' Day": ["Todos los Santos", "Tots Sants"], "All Saints Day": ["Todos los Santos", "Tots Sants"],
  "Armistice Day": ["Día del Armisticio", "Dia de l'Armistici"],
  "Immaculate Conception": ["Inmaculada Concepción", "Immaculada Concepció"],
  "Christmas Holidays": ["Vacaciones de Navidad", "Vacances de Nadal"], "Christmas holidays": ["Vacaciones de Navidad", "Vacances de Nadal"],
  "Christmas Day": ["Navidad", "Nadal"], "St. Stephen's Day": ["San Esteban", "Sant Esteve"],
  "New Year's Day": ["Año Nuevo", "Cap d'Any"], "Epiphany": ["Reyes", "Reis"],
  "Winter Holidays": ["Vacaciones de invierno", "Vacances d'hivern"],
  "Carnival": ["Carnaval", "Carnaval"], "Carnival holidays": ["Vacaciones de Carnaval", "Vacances de Carnaval"],
  "Constitution Day": ["Día de la Constitución", "Dia de la Constitució"],
  "Easter holidays": ["Vacaciones de Semana Santa", "Vacances de Setmana Santa"],
  "Good Friday": ["Viernes Santo", "Divendres Sant"], "Easter Monday": ["Lunes de Pascua", "Dilluns de Pasqua"],
  "Spring Holidays": ["Vacaciones de primavera", "Vacances de primavera"],
};
const named = (en, es, ca) => ({ en, es: es || NAMES[en]?.[0] || en, ca: ca || NAMES[en]?.[1] || en });

async function get(kind, country) {
  const url = `https://openholidaysapi.org/${kind}?countryIsoCode=${country}&validFrom=${from}&validTo=${to}`;
  const res = await fetch(url, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return (await res.json()).map(h => ({
    from: h.startDate, to: h.endDate,
    name: (() => { const n = l => h.name?.find(x => x.language === l)?.text; return named(n("EN") || h.name?.[0]?.text || "Holiday", n("ES"), n("CA")); })(),
    type: kind === "PublicHolidays" ? "public" : "school",
    country,
    regions: h.nationwide ? null : (h.subdivisions || []).map(s => `${country}-${s.shortName}`),
    source: "https://www.openholidaysapi.org",
  }));
}

(async () => {
  if (year !== 2026) console.warn(`Spanish school dates below are for 2026/27; update ES_SCHOOL for ${year}/${year + 1}.`);
  const list = [];
  for (const c of ["ES", "AD", "FR"]) list.push(...await get("PublicHolidays", c));
  for (const c of ["AD", "FR"]) list.push(...await get("SchoolHolidays", c));
  // keep metropolitan France only (zones A, B, C); overseas territories don't ski in the Pyrenees
  const kept = list.filter(h => h.country !== "FR" || !h.regions || h.regions.some(r => /^FR-Z[ABC]$/.test(r)));
  if (!kept.some(h => h.country === "ES" && h.type === "public" && h.from >= `${year + 1}-01-01`)) {
    for (const [d, name, regions] of ES_PUBLIC_2027) {
      kept.push({ from: d, to: d, name: named(...name), type: "public", country: "ES", regions: regions && regions.map(r => `ES-${r}`), source: BOE });
    }
  }
  for (const [region, xmas, easter, extra, source, note] of ES_SCHOOL_2026) {
    const add = (f, t, name) => kept.push({ from: f, to: t, name, type: "school", country: "ES", regions: [`ES-${region}`], source, note: note || "" });
    add(...xmas, named("Christmas school holidays", "Vacaciones escolares de Navidad", "Vacances escolars de Nadal"));
    add(...easter, named("Easter school holidays", "Vacaciones escolares de Semana Santa", "Vacances escolars de Setmana Santa"));
    extra.forEach(([f, t, name]) => add(f, t, named(name, name, name === "Semana Blanca" ? "Setmana Blanca" : name)));
  }
  kept.sort((a, b) => a.from.localeCompare(b.from));
  const out = path.join(__dirname, "..", "src", "js", "holidays-data.js");
  fs.writeFileSync(out, `// Generated by scripts/build-holidays.js on ${new Date().toISOString().slice(0, 10)}. Do not edit by hand.
// Public and school holidays for the ${year}/${String(year + 1).slice(2)} season. Sources: OpenHolidays API for public holidays
// (Spain, Andorra, France) and French/Andorran school holidays; regional school calendars for Spain.
var SKI = window.SKI = window.SKI || {};
SKI.HOLIDAYS = ${JSON.stringify({ season: `${year}/${String(year + 1).slice(2)}`, missingSchoolCalendars: ["ES-AS", "ES-CB"], list: kept }, null, 0)};
`);
  console.log(`Wrote ${out}: ${kept.length} holidays`);
  const regions = new Set(kept.flatMap(h => h.regions || [h.country]));
  console.log("regions:", [...regions].sort().join(" "));
})().catch(e => { console.error(e); process.exit(1); });
