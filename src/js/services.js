// Network services: real driving times (OSRM), tolled roads (Valhalla), town search (Nominatim), snow forecast and
// past winters (Open-Meteo). Everything is cached in localStorage so the free public services
// are hit as little as possible.
var SKI = window.SKI = window.SKI || {};

SKI.cache = {
  get(key, maxAgeMs) {
    try {
      const raw = localStorage.getItem("ski:" + key);
      if (!raw) return null;
      const { t, v } = JSON.parse(raw);
      return Date.now() - t < maxAgeMs ? v : null;
    } catch { return null; }
  },
  set(key, v) {
    try { localStorage.setItem("ski:" + key, JSON.stringify({ t: Date.now(), v })); } catch { /* storage full: skip */ }
  },
};

const DAY = 86400000;
const round4 = n => Math.round(n * 1e4) / 1e4;
const coord = p => `${round4(p.lon)},${round4(p.lat)}`;

async function fetchJson(url, tries = 2, timeoutMs = 15000) {
  let lastErr;
  for (let i = 0; i < tries; i++) {
    try {
      // Public APIs occasionally stall; abort and retry rather than hang the UI.
      const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (e) {
      lastErr = e;
      await new Promise(r => setTimeout(r, 800 * (i + 1)));
    }
  }
  throw lastErr;
}

async function osrmTable(sources, destinations) {
  const coords = [...sources, ...destinations].map(coord).join(";");
  const src = sources.map((_, j) => j).join(";");
  const dst = destinations.map((_, j) => j + sources.length).join(";");
  const url = `https://router.project-osrm.org/table/v1/driving/${coords}?sources=${src}&destinations=${dst}&annotations=duration,distance`;
  const data = await fetchJson(url, 3);
  if (data.code !== "Ok") throw new Error(data.message || data.code);
  return (si, di) => {
    const sec = data.durations[si][di];
    return sec == null ? null : { hours: sec / 3600, km: data.distances[si][di] / 1000 };
  };
}

// v3: every way into each resort, and stays (v2: one car park per resort)
const routeKey = key => "route3:" + key;
/**
 * Where a located stay is, as a destination: { key, lat, lon }, or null until it's been found on the map.
 * The key carries the position, so a stay that moves to another town is routed again.
 */
SKI.stayDest = o => o.where ? { key: `stay@${round4(o.where.lat)},${round4(o.where.lon)}`, lat: o.where.lat, lon: o.where.lon } : null;
/**
 * Real road durations/distances from each origin to every destination ({ key, lat, lon }: a resort's
 * bases, the group's stays), via the OSRM table service.
 * Returns { [originKey]: { [destKey]: { hours, km } | null } }. A null cell means no route was found.
 * Cached for 30 days per origin (roads don't change often); only pairs not cached yet are asked for.
 */
SKI.getDriveMatrix = async function (origins, dests) {
  const out = {};
  const needO = [], needD = new Map();
  for (const o of origins) {
    const row = SKI.cache.get(routeKey(o.key), 30 * DAY) || {};
    out[o.key] = row;
    const missing = dests.filter(d => !(d.key in row));
    if (missing.length) { needO.push(o); missing.forEach(d => needD.set(d.key, d)); }
  }
  // the public server takes at most 100 coordinates a request: split both sides
  const D = [...needD.values()], OB = 30, DB = 60;
  for (let i = 0; i < needO.length; i += OB) {
    const batch = needO.slice(i, i + OB);
    for (let j = 0; j < D.length; j += DB) {
      const dests = D.slice(j, j + DB);
      const cell = await osrmTable(batch, dests);
      batch.forEach((o, si) => dests.forEach((d, di) => { out[o.key][d.key] = cell(si, di); }));
    }
    batch.forEach(o => SKI.cache.set(routeKey(o.key), out[o.key]));
  }
  return out;
};

/**
 * Real road legs between friends' home towns, for car pickups.
 * Returns { [fromKey]: { [toKey]: { hours, km } | null } }.
 */
SKI.getLegMatrix = async function (origins) {
  const out = {};
  const need = origins.length > 1 && origins.some(a => origins.some(b => a.key !== b.key && !SKI.cache.get(`leg:${a.key}>${b.key}`, 30 * DAY)));
  if (need) {
    const cell = await osrmTable(origins, origins);
    origins.forEach((a, i) => origins.forEach((b, j) => { if (i !== j) SKI.cache.set(`leg:${a.key}>${b.key}`, cell(i, j)); }));
  }
  origins.forEach(a => {
    out[a.key] = {};
    origins.forEach(b => { out[a.key][b.key] = a.key === b.key ? { hours: 0, km: 0 } : SKI.cache.get(`leg:${a.key}>${b.key}`, 30 * DAY); });
  });
  return out;
};

// ---- tolls ----
// OSRM's public server doesn't report which roads are tolled, so tolls come from FOSSGIS's public Valhalla
// server (OpenStreetMap data, no key). Its manoeuvres carry a toll flag, the road numbers and the length.
// We keep only the tolled stretches: { ref, names, km, pts: [[lat, lon], ...] }. SKI.tollCost
// (scoring.js) puts prices on them. Prices are ours, from the operators' tables (js/data.js).
const round3 = n => Math.round(n * 1000) / 1000;
function decodePolyline6(str) {
  const pts = [];
  let i = 0, lat = 0, lon = 0;
  while (i < str.length) {
    for (const which of [0, 1]) {
      let shift = 0, result = 0, byte;
      do { byte = str.charCodeAt(i++) - 63; result |= (byte & 0x1f) << shift; shift += 5; } while (byte >= 0x20);
      const d = result & 1 ? ~(result >> 1) : result >> 1;
      if (which === 0) lat += d; else lon += d;
    }
    pts.push([lat / 1e6, lon / 1e6]);
  }
  return pts;
}
// National road numbers, not European ones: "AP-68", "C-16", "A 64", "CG-2", "N 20"
const NATIONAL_REF = /^(AP|AG|AC|C|CG|A|N|R|M)[- ]?\d/;
// compass bearing from p to q, both [lon, lat]
function bearing([lo1, la1], [lo2, la2]) {
  const r = Math.PI / 180, y = Math.sin((lo2 - lo1) * r) * Math.cos(la2 * r);
  const x = Math.cos(la1 * r) * Math.sin(la2 * r) - Math.sin(la1 * r) * Math.cos(la2 * r) * Math.cos((lo2 - lo1) * r);
  return Math.round((Math.atan2(y, x) / r + 360) % 360);
}
/**
 * Points along OSRM's route from a to b, so Valhalla prices the same roads the drive time is for. Left to
 * itself Valhalla often picks another road: Madrid to Soldeu it goes by the Cadí tunnel, France and the
 * Envalira tunnel, where OSRM (and everyone) goes by Lleida and La Seu, with no tolls at all.
 * Each point carries the direction of travel, so on a dual carriageway it lands on the right side.
 */
async function osrmThrough(a, b) {
  const route = await fetchJson(`https://router.project-osrm.org/route/v1/driving/${coord(a)};${coord(b)}?overview=full&geometries=geojson`, 2);
  if (route.code !== "Ok" || !route.routes?.length) return { km: null, through: [] };
  const line = route.routes[0].geometry.coordinates, km = route.routes[0].distance / 1000;
  // one point every 40 km or so, at most 8 (FOSSGIS's server takes 10 locations), none in the first or last 5%
  const n = Math.min(8, Math.floor(km / 40));
  const dist = [0];
  for (let i = 1; i < line.length; i++) {
    const [lo1, la1] = line[i - 1], [lo2, la2] = line[i];
    dist.push(dist[i - 1] + Math.hypot((lo2 - lo1) * Math.cos(la1 * Math.PI / 180) * 111.32, (la2 - la1) * 110.57));
  }
  const total = dist[dist.length - 1], through = [];
  for (let k = 1; k <= n; k++) {
    const want = total * (0.05 + 0.9 * k / (n + 1));
    const i = Math.max(1, dist.findIndex(d => d >= want));
    const j = Math.min(line.length - 1, i + 1);
    through.push({ lat: line[i][1], lon: line[i][0], type: "through", heading: bearing(line[i - 1], line[j]), heading_tolerance: 45 });
  }
  return { km, through };
}
async function tollRuns(a, b) {
  const { km: osrmKm, through } = await osrmThrough(a, b);
  const valhalla = async via => {
    const body = { locations: [{ lat: a.lat, lon: a.lon }, ...via, { lat: b.lat, lon: b.lon }], costing: "auto", directions_options: { units: "kilometers" } };
    return (await fetchJson("https://valhalla1.openstreetmap.de/route?json=" + encodeURIComponent(JSON.stringify(body)), 2, 20000)).trip;
  };
  let trip = await valhalla(through);
  // a point that landed on the wrong road shows as a detour: fall back to Valhalla's own route rather than price it
  if (trip && osrmKm && trip.summary.length > osrmKm * 1.08) {
    console.warn("tolls: route along OSRM's drifted", Math.round(trip.summary.length), "vs", Math.round(osrmKm), "km");
    trip = await valhalla([]);
  }
  if (!trip) throw new Error("no route");
  const runs = [];
  for (const leg of trip.legs) {
    let shape = null, cur = null;
    for (const m of leg.maneuvers) {
      if (!m.toll) { cur = null; continue; }
      shape ??= decodePolyline6(leg.shape);
      const names = m.street_names || [];
      const ref = names.find(n => NATIONAL_REF.test(n)) || "";
      // which road this is: its national number, or failing that its European one (E 15 is the A9 and A7,
      // E 713 the A49). A new road starts a new stretch, so each is priced at its own rate.
      const road = ref || names.find(n => /^E ?\d/.test(n)) || "";
      if (!cur || (road && cur.road && road !== cur.road && !(ref && !cur.ref && cur.names.includes(ref)))) {
        cur = { ref, road, names: [], km: 0, pts: [] }; runs.push(cur);
      }
      cur.ref ||= ref; cur.road ||= road;
      names.forEach(n => { if (!cur.names.includes(n)) cur.names.push(n); });
      cur.km += m.length;
      for (let k = m.begin_shape_index; k <= m.end_shape_index; k++) cur.pts.push(shape[k]);
    }
  }
  // keep the cache small: at most 60 points per stretch, evenly spread, ends kept
  return runs.map(r => {
    const step = Math.ceil(r.pts.length / 60);
    const pts = r.pts.filter((_, i) => i % step === 0 || i === r.pts.length - 1).map(([la, lo]) => [round3(la), round3(lo)]);
    return { ref: r.ref, names: r.names.slice(0, 4), km: Math.round(r.km * 10) / 10, pts };
  });
}
// v3: along OSRM's route (v2 took Valhalla's own route, often another road; v1 merged consecutive toll roads)
const tollKey = (fromKey, toKey) => `toll3:${fromKey}>${toKey}`;
// read on every redraw, so keep parsed answers in memory too
const tollMemo = new Map();
SKI.cachedTolls = (fromKey, toKey) => {
  const k = tollKey(fromKey, toKey);
  if (!tollMemo.has(k)) { const v = SKI.cache.get(k, 30 * DAY); if (!v) return null; tollMemo.set(k, v); }
  return tollMemo.get(k);
};
/**
 * Fetch tolled stretches for each { fromKey, toKey, a, b } not yet cached, one request at a time, at most one a
 * second, to respect the public server. onEach runs after each one, to redraw.
 */
SKI.fetchTolls = async function (pairs, onEach, isCancelled = () => false) {
  for (const p of pairs) {
    if (isCancelled()) return;
    if (SKI.cachedTolls(p.fromKey, p.toKey)) continue;
    const started = Date.now();
    try { SKI.cache.set(tollKey(p.fromKey, p.toKey), await tollRuns(p.a, p.b)); onEach?.(); }
    catch (e) { console.warn("tolls", p.toKey, e); }
    await new Promise(r => setTimeout(r, Math.max(0, 1100 - (Date.now() - started))));
  }
};

/** Search any town (Spain, Andorra, France, Portugal). */
SKI.searchPlace = async function (q) {
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=5&countrycodes=es,ad,fr,pt&q=${encodeURIComponent(q)}`;
  const data = await fetchJson(url, 1);
  return data.map(d => ({
    name: d.display_name.split(",").slice(0, 2).join(",").trim(),
    lat: Number(d.lat), lon: Number(d.lon),
  }));
};

/**
 * Where a stay the group found is, and the drive from it to the nearest way into the resort (its base).
 * The town is searched near the resort first (it's usually in the valley below), then anywhere; only towns
 * and villages count, so "Jaca" can't match a stream called "Rec de la Gran Jaça".
 * Returns { name, lat, lon, km, hours, base (the nearest base's id), bases: { [baseId]: { km, hours } } (the drive
 * to every way in, for a stay the group says is for another one) }, or null when the town can't be found or routed.
 */
SKI.locateStay = async function (town, r) {
  const n = r.bases.length, lat = r.bases.reduce((s, b) => s + b.lat, 0) / n, lon = r.bases.reduce((s, b) => s + b.lon, 0) / n;
  const near = `&viewbox=${lon - 0.6},${lat + 0.45},${lon + 0.6},${lat - 0.45}&bounded=1`;
  const search = async extra => fetchJson(`https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=es,ad,fr,it&featureType=settlement${extra}&q=${encodeURIComponent(town)}`, 1);
  let hit = (await search(near))[0];
  if (!hit) { await new Promise(res => setTimeout(res, 1100)); hit = (await search(""))[0]; }
  if (!hit) return null;
  const from = { lat: Number(hit.lat), lon: Number(hit.lon) };
  const cell = await osrmTable([from], r.bases);
  const legs = r.bases.map((b, i) => ({ b, leg: cell(0, i) })).filter(x => x.leg);
  if (!legs.length) return null;
  const best = legs.reduce((a, x) => (x.leg.hours < a.leg.hours ? x : a));
  const bases = Object.fromEntries(legs.map(x => [x.b.id, { km: Math.round(x.leg.km * 10) / 10, hours: x.leg.hours }]));
  return {
    name: hit.display_name.split(",")[0].trim(), ...from,
    km: bases[best.b.id].km, hours: best.leg.hours, base: best.b.id, bases,
  };
};

const midElevation = r => Math.round((r.base + r.top) / 2);

/**
 * Snow and weather for every resort: 60 past days + 16 forecast days, sampled at mid-mountain
 * altitude so temperatures and the snow/rain split reflect the slopes, not the valley.
 * Returns { [resortId]: { days: [{date, snow, rain, tmax, tmin, wind, code}], depthCm } }.
 */
SKI.getForecasts = async function (resorts) {
  const cached = SKI.cache.get("forecast2", 3 * 3600 * 1000);
  if (cached && resorts.every(r => r.id in cached)) return cached;

  const daily = "snowfall_sum,rain_sum,temperature_2m_max,temperature_2m_min,weather_code,wind_speed_10m_max";
  const out = {};
  const BATCH = 17;
  for (let i = 0; i < resorts.length; i += BATCH) {
    const batch = resorts.slice(i, i + BATCH);
    const q = new URLSearchParams({
      latitude: batch.map(r => r.lat).join(","),
      longitude: batch.map(r => r.lon).join(","),
      elevation: batch.map(midElevation).join(","),
      daily, current: "snow_depth",
      past_days: 60, forecast_days: 16, timezone: "Europe/Madrid",
    });
    let data = await fetchJson("https://api.open-meteo.com/v1/forecast?" + q, 3);
    if (!Array.isArray(data)) data = [data];
    data.forEach((loc, j) => {
      const d = loc.daily;
      out[batch[j].id] = {
        depthCm: loc.current?.snow_depth != null ? Math.round(loc.current.snow_depth * 100) : null,
        days: d.time.map((date, k) => ({
          date,
          snow: d.snowfall_sum[k] ?? 0,
          rain: d.rain_sum[k] ?? 0,
          tmax: d.temperature_2m_max[k],
          tmin: d.temperature_2m_min[k],
          wind: d.wind_speed_10m_max[k],
          code: d.weather_code[k],
        })),
      };
    });
  }
  SKI.cache.set("forecast2", out);
  return out;
};

/**
 * Daily snowfall at each resort over the last 10 complete winters (1 Nov – 30 Apr).
 * Built once by scripts/build-history.js from the Open-Meteo archive and shipped in
 * js/history-data.js, so browsers don't need to call the rate-limited archive API.
 */
SKI.getHistory = async function () {
  if (!SKI.HISTORY) throw new Error("js/history-data.js is missing. Run: node scripts/build-history.js");
  return SKI.HISTORY;
};
