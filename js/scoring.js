// Turns resort data + live routes + forecast into comparable 0..1 component scores and a 0..100 total.
var SKI = window.SKI = window.SKI || {};

const clamp01 = x => Math.max(0, Math.min(1, x));
const isoDay = d => d.toISOString().slice(0, 10);
const addDays = (iso, n) => { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return isoDay(d); };

SKI.addDays = addDays;
SKI.tripDates = state => Array.from({ length: state.days }, (_, i) => addDays(state.start, i));
SKI.originKey = p => `${p.lat.toFixed(4)},${p.lon.toFixed(4)}`;
SKI.regionGroup = r => (r.region === "alps" ? "alps" : r.country);

function inSeason(r, month) {
  const [from, to] = r.season; // wraps over new year, e.g. [12, 4]
  return from <= to ? month >= from && month <= to : month >= from || month <= to;
}

/** Long-run likelihood of good snow for this resort in the trip's month (0..1). */
function reliability(r, month) {
  const curve = SKI.MONTH_CURVE[r.region][month] ?? 0;
  const altitude = r.region === "sierra-nevada" ? 1 : clamp01(0.4 + (r.top - 1800) / 1000);
  return curve * altitude;
}

/** Crowd pressure for each trip day: weekends plus holiday periods. Returns { score, reasons }. */
function crowds(r, dates) {
  const reasons = new Set();
  let total = 0;
  for (const date of dates) {
    const dow = new Date(date + "T12:00:00Z").getUTCDay();
    let p = dow === 6 ? 0.55 : dow === 0 ? 0.4 : 0;
    for (const b of SKI.BUSY_PERIODS) {
      if (date < b.from || date > b.to) continue;
      const applies = b.regions === "all" ? r.region !== "alps" : b.countries ? b.countries.includes(r.country) : b.ids?.includes(r.id);
      if (applies) { p = Math.max(p, b.level); reasons.add(b.label); }
    }
    total += p;
  }
  return { score: 1 - total / dates.length, reasons: [...reasons] };
}

/**
 * Evaluate every resort for the current state.
 * drive: output of SKI.getDriveMatrix (may be null while loading), forecast: SKI.getForecasts (may be null).
 */
SKI.evaluate = function (state, drive, forecast) {
  const dates = SKI.tripDates(state);
  const month = Number(state.start.slice(5, 7));
  const nights = Math.max(0, state.days - 1);
  const friends = state.friends.filter(f => f.place);

  const rows = SKI.RESORTS.filter(r => state.regions[SKI.regionGroup(r)]).map(r => {
    // ---- driving (real routes only; null if not loaded or unroutable) ----
    const drives = friends.map(f => {
      const cell = drive?.[SKI.originKey(f.place)]?.[r.id];
      return { name: f.name || "Friend", from: f.place.name, hours: cell?.hours ?? null, km: cell?.km ?? null };
    });
    const known = drives.filter(d => d.hours != null);
    const routesReady = friends.length > 0 && known.length === friends.length;
    const avgH = known.length ? known.reduce((s, d) => s + d.hours, 0) / known.length : null;
    const maxH = known.length ? Math.max(...known.map(d => d.hours)) : null;
    const driveScore = routesReady ? 1 - clamp01((0.6 * avgH + 0.4 * maxH - 1.5) / 7.5) : 0.5;

    // ---- cost per person ----
    const fuelEach = known.map(d => (2 * d.km * state.costPerKm) / state.perCar);
    const travel = fuelEach.length ? fuelEach.reduce((a, b) => a + b, 0) / fuelEach.length : 0;
    const cost = { lift: r.pass * state.days, lodging: r.lodging * nights, travel, total: 0 };
    cost.total = cost.lift + cost.lodging + cost.travel;
    drives.forEach((d, i) => { d.fuel = d.km != null ? (2 * d.km * state.costPerKm) / state.perCar : null; });

    // ---- snow ----
    const rel = reliability(r, month);
    const fc = forecast?.[r.id];
    const windowStart = addDays(state.start, -5);
    const last = dates[dates.length - 1];
    let fresh = null, tripSnow = null, rainDays = 0, coverage = 0, depth = fc?.depthCm ?? null;
    if (fc) {
      const inRange = fc.days.filter(d => d.date >= windowStart && d.date <= last);
      const tripDays = fc.days.filter(d => d.date >= state.start && d.date <= last);
      coverage = tripDays.length / dates.length;
      if (inRange.length) fresh = inRange.reduce((s, d) => s + d.snow, 0);
      if (tripDays.length) tripSnow = tripDays.reduce((s, d) => s + d.snow, 0);
      rainDays = tripDays.filter(d => d.rain > 3 && d.tmax > 2).length;
    }
    let snowScore = rel;
    if (fc && (coverage > 0 || fresh != null)) {
      const live = 0.3 * clamp01((depth ?? 0) / 120) + 0.4 * clamp01((fresh ?? 0) / 40) + 0.3 * rel - 0.12 * rainDays;
      const w = Math.max(coverage, fresh != null ? 0.5 : 0);
      snowScore = clamp01(live * w + rel * (1 - w));
    }
    const open = inSeason(r, month);
    if (!open) snowScore *= 0.3;

    // ---- terrain ----
    const terrainScore = 0.55 * (r.quality / 5) + 0.45 * clamp01(Math.sqrt(r.km / 250));

    const crowd = crowds(r, dates);

    return {
      r, drives, avgH, maxH, routesReady, cost, open, rel, fresh, tripSnow, depth, rainDays, coverage,
      crowdReasons: crowd.reasons,
      parts: { snow: snowScore, drive: driveScore, cost: 0, terrain: terrainScore, crowds: crowd.score },
      tooFar: routesReady && maxH > state.maxDrive,
    };
  });

  // cost is relative to the other candidates
  const eligible = rows.filter(x => !x.tooFar);
  const costs = eligible.map(x => x.cost.total);
  const lo = Math.min(...costs), hi = Math.max(...costs);
  rows.forEach(x => { x.parts.cost = hi > lo ? 1 - clamp01((x.cost.total - lo) / (hi - lo)) : 1; });

  const w = state.weights;
  const wsum = Object.values(w).reduce((a, b) => a + b, 0) || 1;
  rows.forEach(x => {
    x.score = Math.round((100 * Object.keys(w).reduce((s, k) => s + w[k] * x.parts[k], 0)) / wsum);
  });
  rows.sort((a, b) => (a.tooFar - b.tooFar) || (b.score - a.score));
  return rows;
};
