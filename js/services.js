// Network services: real driving times (OSRM), town search (Nominatim), snow forecast (Open-Meteo).
// Everything is cached in localStorage so the free public services are hit as little as possible.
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

async function fetchJson(url, tries = 2) {
  let lastErr;
  for (let i = 0; i < tries; i++) {
    try {
      // Public APIs occasionally stall; abort and retry rather than hang the UI.
      const res = await fetch(url, { signal: AbortSignal.timeout(12000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (e) {
      lastErr = e;
      await new Promise(r => setTimeout(r, 800 * (i + 1)));
    }
  }
  throw lastErr;
}

/**
 * Real road durations/distances from each origin to every resort, via the OSRM table service.
 * Returns { [originKey]: { [resortId]: { hours, km } | null } }. A null cell means no route was found.
 * Results per origin are cached for 30 days (roads don't change often).
 */
SKI.getDriveMatrix = async function (origins, resorts) {
  const out = {};
  const missing = [];
  for (const o of origins) {
    const cached = SKI.cache.get("route:" + o.key, 30 * DAY);
    if (cached && resorts.every(r => r.id in cached)) out[o.key] = cached;
    else missing.push(o);
  }
  if (missing.length === 0) return out;

  // One request per batch of origins; keep the coordinate count well under the server's 100 limit.
  const BATCH = 8;
  for (let i = 0; i < missing.length; i += BATCH) {
    const batch = missing.slice(i, i + BATCH);
    const coords = [
      ...batch.map(o => `${round4(o.lon)},${round4(o.lat)}`),
      ...resorts.map(r => `${r.routeLon ?? r.lon},${r.routeLat ?? r.lat}`),
    ].join(";");
    const sources = batch.map((_, j) => j).join(";");
    const dests = resorts.map((_, j) => j + batch.length).join(";");
    const url = `https://router.project-osrm.org/table/v1/driving/${coords}?sources=${sources}&destinations=${dests}&annotations=duration,distance`;
    const data = await fetchJson(url, 3);
    if (data.code !== "Ok") throw new Error(data.message || data.code);
    batch.forEach((o, si) => {
      const row = {};
      resorts.forEach((r, di) => {
        const sec = data.durations[si][di];
        const m = data.distances[si][di];
        row[r.id] = sec == null ? null : { hours: sec / 3600, km: m / 1000 };
      });
      SKI.cache.set("route:" + o.key, row);
      out[o.key] = row;
    });
  }
  return out;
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
 * Snow and weather for every resort: 7 past days + 16 forecast days, sampled at mid-mountain
 * altitude so temperatures and snow/rain split reflect the slopes, not the valley.
 * Returns { [resortId]: { days: [{date, snow, rain, tmax, tmin, wind, code}], depthCm } }.
 */
SKI.getForecasts = async function (resorts) {
  const cached = SKI.cache.get("forecast", 3 * 3600 * 1000);
  if (cached && resorts.every(r => r.id in cached)) return cached;

  const daily = "snowfall_sum,rain_sum,temperature_2m_max,temperature_2m_min,weather_code,wind_speed_10m_max";
  const out = {};
  const BATCH = 20;
  for (let i = 0; i < resorts.length; i += BATCH) {
    const batch = resorts.slice(i, i + BATCH);
    const q = new URLSearchParams({
      latitude: batch.map(r => r.lat).join(","),
      longitude: batch.map(r => r.lon).join(","),
      elevation: batch.map(r => Math.round((r.base + r.top) / 2)).join(","),
      daily, current: "snow_depth",
      past_days: 7, forecast_days: 16, timezone: "Europe/Madrid",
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
  SKI.cache.set("forecast", out);
  return out;
};
