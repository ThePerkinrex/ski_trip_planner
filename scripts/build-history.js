// Builds src/js/history-data.js: for every resort and each of the last 10 winters (1 Nov – 30 Apr),
// estimated daily snowfall and natural snow depth at mid-mountain, from the Open-Meteo historical
// archive (ERA5 reanalysis).
//
// Past winters don't change, so this runs once per season instead of in every browser.
// Open-Meteo's free tier counts every 2 weeks of data per location as one call (600/minute,
// 5,000/hour), so the script fetches one winter at a time, pauses between requests, and waits out
// rate limits. Raw downloads are kept in scripts/.cache so the model can be re-tuned offline.
//
// Method
// - Snowfall: reanalysis grid cells sit far below the slopes, so instead of the cell's own snowfall
//   we take its precipitation and split rain from snow with the daily mean temperature downscaled to
//   the resort's mid-mountain altitude.
// - Snow depth: a degree-day snowpack model. Snow water piles up on cold days and melts at
//   a seasonal degree-day rate for each °C of daily mean temperature above 0. Depth = water ÷ density.
//   This is what makes warm spells and rain count against a winter, which plain snowfall totals miss.
//   It knows nothing about snowmaking or wind, so it describes natural snow only.
//
// Usage: node scripts/build-history.js [lastWinterStartYear]   e.g. 2025 for the 2025/26 winter
const fs = require("fs");
const path = require("path");

global.window = global;
require(path.join(__dirname, "..", "src", "js", "data.js"));

const WINTER_DAYS = 181; // 1 Nov + 180 days
// Degree-day melt factor, mm of water per °C per day. Melt depends heavily on sunshine, so it is
// low in midwinter (low sun, short days) and rises towards spring, as in published snow models.
const MELT_WINTER = 1.5; // November to end of December
const MELT_SPRING = 4.5; // reached by the end of April
const meltFactor = dayOfWinter => MELT_WINTER + (MELT_SPRING - MELT_WINTER) * Math.min(1, Math.max(0, (dayOfWinter - 60) / 120));
const SNOW_DENSITY = 0.3; // settled snowpack: 1 mm of water ≈ 0.33 cm of snow
const PAUSE_MS = 65000;
const RATE_LIMIT_WAIT_MS = 5 * 60000;

const now = new Date();
const lastStart = Number(process.argv[2]) || (now.getMonth() >= 5 ? now.getFullYear() - 1 : now.getFullYear() - 2);
const winters = Array.from({ length: 10 }, (_, i) => lastStart - 9 + i);
const cacheDir = path.join(__dirname, ".cache");
const sleep = ms => new Promise(r => setTimeout(r, ms));
const iso = d => d.toISOString().slice(0, 10);

async function fetchWinter(w) {
  const file = path.join(cacheDir, `winter-${w}-${SKI.RESORTS.length}.json`);
  if (fs.existsSync(file)) return { locs: JSON.parse(fs.readFileSync(file, "utf8")), cached: true };
  const start = new Date(Date.UTC(w, 10, 1));
  const end = new Date(start); end.setUTCDate(end.getUTCDate() + WINTER_DAYS - 1);
  const q = new URLSearchParams({
    latitude: SKI.RESORTS.map(r => r.lat).join(","),
    longitude: SKI.RESORTS.map(r => r.lon).join(","),
    elevation: SKI.RESORTS.map(r => Math.round((r.base + r.top) / 2)).join(","),
    start_date: iso(start), end_date: iso(end),
    daily: "precipitation_sum,temperature_2m_mean", timezone: "Europe/Madrid",
  });
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch("https://archive-api.open-meteo.com/v1/archive?" + q, { signal: AbortSignal.timeout(90000) });
      if (res.status === 429) throw Object.assign(new Error("rate limited (429)"), { rateLimited: true });
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${await res.text()}`);
      let data = await res.json();
      data = Array.isArray(data) ? data : [data];
      const locs = data.map(l => ({ p: l.daily.precipitation_sum, t: l.daily.temperature_2m_mean }));
      fs.mkdirSync(cacheDir, { recursive: true });
      fs.writeFileSync(file, JSON.stringify(locs));
      return { locs, cached: false };
    } catch (e) {
      if (attempt >= 30) throw e;
      const wait = e.rateLimited ? RATE_LIMIT_WAIT_MS : PAUSE_MS;
      console.log(`  winter ${w}/${w + 1}: ${e.cause?.code || e.message}, retrying in ${wait / 1000}s`);
      await sleep(wait);
    }
  }
}

/** Daily snowfall (cm) and end-of-day natural depth (cm) from precipitation and temperature. */
function snowpack(p, t) {
  let water = 0;
  const snow = [], depth = [];
  for (let k = 0; k < p.length; k++) {
    const temp = t[k] ?? 9, mm = p[k] ?? 0;
    const share = temp <= 0.5 ? 1 : temp >= 2.5 ? 0 : (2.5 - temp) / 2; // mixed rain/snow band
    const snowWater = mm * share;
    water = Math.max(0, water + snowWater - meltFactor(k) * Math.max(0, temp));
    snow.push(Math.round(snowWater)); // ~1 cm of fresh snow per mm of water
    depth.push(Math.round((water / 10 / SNOW_DENSITY)));
  }
  return { snow, depth };
}

(async () => {
  const byResort = Object.fromEntries(SKI.RESORTS.map(r => [r.id, { snow: [], depth: [] }]));
  let fetched = false;
  for (const w of winters) {
    if (fetched) await sleep(PAUSE_MS);
    console.log(`Winter ${w}/${w + 1} for ${SKI.RESORTS.length} resorts…`);
    const { locs, cached } = await fetchWinter(w);
    fetched = !cached;
    locs.forEach((loc, j) => {
      const { snow, depth } = snowpack(loc.p, loc.t);
      byResort[SKI.RESORTS[j].id].snow.push(snow);
      byResort[SKI.RESORTS[j].id].depth.push(depth);
    });
  }
  const out = path.join(__dirname, "..", "src", "js", "history-data.js");
  const body = `// Generated by scripts/build-history.js on ${iso(now)}. Do not edit by hand.
// For each resort and each of the last 10 winters (1 Nov – 30 Apr): estimated daily snowfall (cm)
// and natural snow depth (cm) at mid-mountain. Source: Open-Meteo historical weather archive
// (ERA5 reanalysis) with a degree-day snowpack model; see the script for the method.
var SKI = window.SKI = window.SKI || {};
SKI.HISTORY = ${JSON.stringify({ built: iso(now), winters, startMonthDay: "11-01", days: WINTER_DAYS, byResort })};
`;
  fs.writeFileSync(out, body);
  console.log(`Wrote ${out} (${Math.round(body.length / 1024)} KB)`);
})().catch(e => { console.error(e); process.exit(1); });
