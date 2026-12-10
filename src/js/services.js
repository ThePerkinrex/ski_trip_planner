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

/**
 * Real road durations/distances from each origin to every resort, via the OSRM table service.
 * Returns { [originKey]: { [resortId]: { hours, km } | null } }. A null cell means no route was found.
 * Cached for 30 days per origin (roads don't change often).
 */
SKI.getDriveMatrix = async function (origins, resorts) {
  const out = {};
  const missing = [];
  for (const o of origins) {
    const cached = SKI.cache.get("route:" + o.key, 30 * DAY);
    if (cached && resorts.every(r => r.id in cached)) out[o.key] = cached;
    else missing.push(o);
  }
  const BATCH = 8; // keep the coordinate count well under the server's limit of 100
  for (let i = 0; i < missing.length; i += BATCH) {
    const batch = missing.slice(i, i + BATCH);
    const dests = resorts.map(r => ({ lat: r.routeLat ?? r.lat, lon: r.routeLon ?? r.lon }));
    const cell = await osrmTable(batch, dests);
    batch.forEach((o, si) => {
      const row = {};
      resorts.forEach((r, di) => { row[r.id] = cell(si, di); });
      SKI.cache.set("route:" + o.key, row);
      out[o.key] = row;
    });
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
async function tollRuns(a, b) {
  const body = { locations: [{ lat: a.lat, lon: a.lon }, { lat: b.lat, lon: b.lon }], costing: "auto", directions_options: { units: "kilometers" } };
  const data = await fetchJson("https://valhalla1.openstreetmap.de/route?json=" + encodeURIComponent(JSON.stringify(body)), 2, 20000);
  const trip = data.trip;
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
// v2: one stretch per road (v1 merged consecutive toll roads into one)
const tollKey = (fromKey, toKey) => `toll2:${fromKey}>${toKey}`;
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
 * Where a stay the group found is, and the drive from it to the resort's lifts.
 * The town is searched near the resort first (it's usually in the valley below), then anywhere; only towns
 * and villages count, so "Jaca" can't match a stream called "Rec de la Gran Jaça".
 * Returns { name, lat, lon, km, hours }, or null when the town can't be found or routed.
 */
SKI.locateStay = async function (town, r) {
  const lat = r.routeLat ?? r.lat, lon = r.routeLon ?? r.lon;
  const near = `&viewbox=${lon - 0.6},${lat + 0.45},${lon + 0.6},${lat - 0.45}&bounded=1`;
  const search = async extra => fetchJson(`https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=es,ad,fr&featureType=settlement${extra}&q=${encodeURIComponent(town)}`, 1);
  let hit = (await search(near))[0];
  if (!hit) { await new Promise(res => setTimeout(res, 1100)); hit = (await search(""))[0]; }
  if (!hit) return null;
  const from = { lat: Number(hit.lat), lon: Number(hit.lon) };
  const route = await fetchJson(`https://router.project-osrm.org/route/v1/driving/${coord(from)};${coord({ lat, lon })}?overview=false`, 2);
  if (route.code !== "Ok" || !route.routes?.length) return null;
  return {
    name: hit.display_name.split(",")[0].trim(), ...from,
    km: Math.round(route.routes[0].distance / 100) / 10, hours: route.routes[0].duration / 3600,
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
