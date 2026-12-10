// Turns resort data + live routes + forecast + past winters into comparable 0..1 component scores
// and a 0..100 total.
var SKI = window.SKI = window.SKI || {};

const clamp01 = x => Math.max(0, Math.min(1, x));
const isoDay = d => d.toISOString().slice(0, 10);
const addDays = (iso, n) => { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return isoDay(d); };
const daysBetween = (a, b) => Math.round((new Date(b + "T12:00:00Z") - new Date(a + "T12:00:00Z")) / 86400000);
const median = xs => { const s = [...xs].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

SKI.addDays = addDays;
SKI.daysBetween = daysBetween;
SKI.todayIso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
SKI.tripDates = state => Array.from({ length: state.days }, (_, i) => addDays(state.start, i));
SKI.originKey = p => `${p.lat.toFixed(4)},${p.lon.toFixed(4)}`;
SKI.regionGroup = r => (r.region === "alps" ? "alps" : r.country);
SKI.FORECAST_DAYS = 16;

/** €/km for a car, from either a flat rate or fuel price × consumption. */
SKI.carRate = c => (c.mode === "fuel" ? (c.fuelPrice * c.consumption) / 100 : c.perKm);
SKI.carLabel = (c, friends) => {
  const d = friends.find(f => f.id === c.driver);
  return c.name || (d?.name ? SKI.t("carOf", { name: d.name }) : SKI.t("car"));
};

/** Winter season a date falls in, as "2026/27". */
SKI.seasonOf = iso => { const y = Number(iso.slice(0, 4)) - (Number(iso.slice(5, 7)) < 7 ? 1 : 0); return `${y}/${String((y + 1) % 100).padStart(2, "0")}`; };
function inSeason(r, month) {
  const [from, to] = r.season; // wraps over new year, e.g. [12, 4]
  return from <= to ? month >= from && month <= to : month >= from || month <= to;
}

/** Fallback long-run snow likelihood when past-winter data isn't available (0..1). */
function monthReliability(r, month) {
  const curve = SKI.MONTH_CURVE[r.region][month] ?? 0;
  const altitude = r.region === "sierra-nevada" ? 1 : clamp01(0.4 + (r.top - 1800) / 1000);
  return curve * altitude;
}

/** Median published day price in the resort's country, used only when its own price isn't published. */
function fallbackPass(r) {
  const known = SKI.RESORTS.filter(x => x.country === r.country && x.region !== "alps" && x.pass != null).map(x => x.pass);
  return median(known);
}

const SNOWMAKING_COVER = { high: 0.45, medium: 0.25, low: 0.05 };

// Natural snow depth (cm, modelled at mid-mountain) that counts as a skiable base on groomed runs.
SKI.GOOD_DEPTH = 40;
// Highlights in the ranking: a skiable natural base right now (GOOD_DEPTH), a deep one, and a powder-sized snowfall.
SKI.DEEP_DEPTH = 100;
SKI.POWDER_CM = 20;

/**
 * How the trip's calendar dates went in each of the last 10 winters.
 * For each winter: the thinnest natural snow depth during the trip ("depth") and the snow that fell
 * in the 2 weeks before and during it ("recent").
 */
SKI.pastWinters = function (history, resortId, start, days) {
  const series = history?.byResort?.[resortId];
  if (!series?.depth) return null;
  const m = Number(start.slice(5, 7));
  const seasonYear = Number(start.slice(0, 4)) - (m >= 11 ? 0 : 1);
  const idx = daysBetween(`${seasonYear}-${history.startMonthDay}`, start); // day of winter the trip starts on
  if (idx < 0 || idx + days > history.days) return null;
  const years = history.winters.map((w, i) => {
    const snow = series.snow[i], depthDays = series.depth[i];
    const recent = snow.slice(Math.max(0, idx - 14), idx + days).reduce((x, y) => x + y, 0);
    const depth = Math.min(...depthDays.slice(idx, idx + days));
    return { winter: `${w}/${String(w + 1).slice(2)}`, depth, recent, good: depth >= SKI.GOOD_DEPTH };
  });
  const good = years.filter(y => y.good).length;
  const worst = years.reduce((a, b) => (b.depth < a.depth ? b : a));
  return {
    years, good, n: years.length,
    medianDepth: median(years.map(y => y.depth)),
    medianRecent: median(years.map(y => y.recent)),
    worst,
  };
};

// ---- crowds ----
// How busy a day is likely to be, 0..1. Holiday dates are official (js/holidays-data.js); the levels
// and which regions fill which resort (SKI.CATCHMENT) are our estimate.
const LEVEL = { public: 0.9, bridge: 0.7, school: 0.6, saturday: 0.5, sunday: 0.35 };
function holidaysOn(date) {
  return (SKI.HOLIDAYS?.list || []).filter(h => date >= h.from && date <= h.to);
}
function regionWeight(r, h) {
  const catchment = SKI.CATCHMENT[r.id] || [];
  let best = 0;
  for (const [code, w] of catchment) {
    const country = code.slice(0, 2);
    const hits = h.regions ? h.regions.includes(code) : country === h.country;
    if (hits) best = Math.max(best, w);
  }
  return best;
}
const isPublicFor = (r, date) => holidaysOn(date).some(h => h.type === "public" && regionWeight(r, h) >= 0.5);
SKI.crowdDay = function (r, date) {
  const dow = new Date(date + "T12:00:00Z").getUTCDay();
  const reasons = [];
  let level = 0;
  const add = (lvl, label, source, kind = "holiday") => { reasons.push({ label, level: lvl, source, kind }); level = Math.max(level, lvl); };
  if (dow === 6) add(LEVEL.saturday, SKI.t("saturday"), null, "weekend");
  if (dow === 0) add(LEVEL.sunday, SKI.t("sunday"), null, "weekend");
  for (const h of holidaysOn(date)) {
    const w = regionWeight(r, h);
    if (!w) continue;
    const relevant = (SKI.CATCHMENT[r.id] || []).map(([c]) => c).filter(c => (h.regions ? h.regions.includes(c) : c.slice(0, 2) === h.country));
    const where = h.regions ? relevant.map(c => SKI.REGION_NAMES[c] || c).join(", ") : SKI.REGION_NAMES[h.country] || h.country;
    add(LEVEL[h.type] * w, `${SKI.hName(h)} (${where})`, h.source);
  }
  // a working day squeezed between a public holiday and the weekend: a "puente"
  if (dow === 1 && isPublicFor(r, addDays(date, 1))) add(LEVEL.bridge, SKI.t("bridgeMon"));
  if (dow === 5 && isPublicFor(r, addDays(date, -1))) add(LEVEL.bridge, SKI.t("bridgeFri"));
  // several reasons at once (a holiday weekend) is busier than either alone
  if (reasons.length > 1) level = Math.min(1, level + 0.1);
  return { date, level, reasons };
};

// ---- lift passes ----
// Days at least this busy count as high season where a resort has two prices but no readable calendar:
// any weekend day, school holidays where its visitors live, public holidays and bridges.
const BUSY_DAY = 0.35;
const inRanges = (date, ranges) => (ranges || []).some(([a, b]) => date >= a && date <= b);
function onDays(spec, r, date) {
  if (spec === "busy") return SKI.crowdDay(r, date).level >= BUSY_DAY;
  const dow = new Date(date + "T12:00:00Z").getUTCDay();
  return (spec.weekends && (dow === 0 || dow === 6)) || (spec.saturdays && dow === 6)
    || (spec.holidays && isPublicFor(r, date)) || inRanges(date, spec.dates);
}
/** One day's adult pass at a resort: { price, tier: std | high | low | dyn, guessed }. See SKI.PRICES. */
SKI.dayPrice = function (r, date, base = r.pass) {
  const p = r.price || {};
  if (p.low == null || r.pass == null) return { price: base, tier: "std", guessed: false };
  if (p.dynamic) {
    const level = SKI.crowdDay(r, date).level;
    return { price: Math.round((p.low + (p.eur - p.low) * level) * 100) / 100, tier: "dyn", guessed: true };
  }
  const high = p.highOn ? onDays(p.highOn, r, date) : !onDays(p.lowOn, r, date);
  return { price: high ? p.eur : p.low, tier: high ? "high" : "low", guessed: p.highOn === "busy" };
};
/** Published multi-day discount for n consecutive days, as a factor (1 = none). */
function multiFactor(p, n) {
  const pick = table => Object.keys(table || {}).map(Number).filter(k => k <= n).sort((a, b) => b - a)[0];
  const k = pick(p?.multi);
  if (k && k > 1) return p.multi[k] / (k * p.eur);
  const kp = pick(p?.multiPct);
  return kp ? 1 - p.multiPct[kp] / 100 : 1;
}
/** Lift passes for the trip's days, per person. `fallback` stands in for an unpublished price. */
SKI.liftCost = function (r, dates, fallback) {
  const days = dates.map(d => ({ date: d, ...SKI.dayPrice(r, d, r.pass ?? fallback) }));
  const gross = days.reduce((s, d) => s + d.price, 0);
  const factor = multiFactor(r.price, dates.length);
  const total = gross * factor;
  return { days, gross, factor, total, avg: dates.length ? total / dates.length : 0, guessed: days.some(d => d.guessed) };
};

// ---- where to stay ----
/** Per-person cost of an offer the group found, for this trip. */
// A stay this close to the lifts counts as walking distance: no daily drive.
SKI.WALK_KM = 1.5;
/** Daily drives from a stay to the lifts and back, per person: every car, every ski day. null = not located yet. */
SKI.commuteCost = function (o, carRates, people, days) {
  if (!o.where) return null;
  if (o.where.km <= SKI.WALK_KM) return 0;
  return (carRates.reduce((s, rate) => s + 2 * o.where.km * rate * days, 0)) / Math.max(1, people);
};
SKI.offerCost = function (o, r, lift, nights, days, groupSize) {
  const perPerson = o.basis === "whole" ? o.price / (o.sleeps || groupSize) : o.price;
  if (o.kind === "pack") {
    const extraDays = Math.max(0, days - (o.skiDays || 0));
    const extraNights = Math.max(0, nights - (o.nights || 0));
    return { pack: perPerson, lift: extraDays * lift.avg, lodging: extraNights * r.lodging, extraDays, extraNights, lodgingEstimated: extraNights > 0 };
  }
  const perNight = perPerson / Math.max(1, o.nights || 1);
  return { pack: 0, lift: lift.total, lodging: perNight * nights, perNight, extraDays: 0, extraNights: 0, lodgingEstimated: false };
};
/** Lift + lodging (or pack) per person, using the chosen offer if the group added one. */
SKI.stayCost = function (state, r, lift, nights, groupSize, commute = () => 0) {
  const offers = (state.offers || []).filter(o => o.resortId === r.id);
  const choice = state.useOffer?.[r.id];
  const priced = offers.map(o => {
    const c = SKI.offerCost(o, r, lift, nights, state.days, groupSize);
    c.commute = commute(o) ?? 0;
    return { o, c };
  });
  priced.forEach(p => { p.total = p.c.pack + p.c.lift + p.c.lodging + p.c.commute; });
  let used = null;
  if (choice !== "none" && priced.length) {
    used = priced.find(p => p.o.id === choice) || priced.reduce((a, b) => (b.total < a.total ? b : a));
  }
  const base = { liftEstimated: r.pass == null, liftInfo: lift, dayPass: lift.avg, offers: priced, offer: used?.o || null };
  if (used) return { ...base, ...used.c, lodgingEstimated: used.c.lodgingEstimated };
  return { ...base, pack: 0, lift: lift.total, lodging: r.lodging * nights, commute: 0, lodgingEstimated: true };
};

// ---- tolls ----
// Rough Pyrenees border (lon, lat), west to east: north of it is France. Good enough to pick a country's
// average toll for a motorway, which never runs close to the border.
const BORDER = [[-1.78, 43.37], [-1.45, 43.27], [-0.75, 42.95], [-0.3, 42.83], [0, 42.69], [0.35, 42.7], [0.7, 42.86],
  [1.0, 42.75], [1.42, 42.6], [1.79, 42.48], [2.0, 42.44], [2.5, 42.35], [3.17, 42.43]];
SKI.countryAt = (lat, lon) => {
  if (lat > 42.43 && lat < 42.66 && lon > 1.41 && lon < 1.79) return "AD";
  if (lon < BORDER[0][0]) return lon < -6.2 && lat < 42.1 ? "PT" : "ES";
  if (lon > BORDER[BORDER.length - 1][0]) return lat > 42.43 ? "FR" : "ES";
  const i = BORDER.findIndex(([x]) => x >= lon);
  const [x0, y0] = BORDER[i - 1], [x1, y1] = BORDER[i];
  return lat > y0 + ((lon - x0) / (x1 - x0)) * (y1 - y0) ? "FR" : "ES";
};
// km from a point to a segment, on a local flat projection
function kmToSegment([la, lo], [a1, o1], [a2, o2]) {
  const k = Math.cos((la * Math.PI) / 180) * 111.32, ky = 110.57;
  const px = (lo - o1) * k, py = (la - a1) * ky, dx = (o2 - o1) * k, dy = (a2 - a1) * ky;
  const t = dx || dy ? Math.max(0, Math.min(1, (px * dx + py * dy) / (dx * dx + dy * dy))) : 0;
  return Math.hypot(px - t * dx, py - t * dy);
}
const nearRun = (b, pts) => pts.some((p, i) => kmToSegment([b.lat, b.lon], p, pts[Math.min(i + 1, pts.length - 1)]) <= b.r);
/**
 * Price one way's tolled stretches (from js/services.js) with SKI.TOLLS.
 * Returns { eur, items: [{ name, eur, how: barrier | road | average, km?, shields? (road numbers),
 *   id/road/kind (barriers) }] }.
 */
SKI.tollCost = function (runs) {
  const T = SKI.TOLLS, items = [];
  const paid = new Set();
  for (const run of runs) {
    if (!run.pts?.length) continue;
    const hits = T.barriers.filter(b => !paid.has(b.id) && nearRun(b, run.pts));
    if (hits.length || T.barriers.some(b => paid.has(b.id) && nearRun(b, run.pts))) {
      // a barrier road: the barriers are the price, whatever its length
      hits.forEach(b => { paid.add(b.id); items.push({ id: b.id, name: b.name, road: b.road, kind: b.kind, motorway: b.motorway, eur: b.eur, how: "barrier", note: b.note }); });
      continue;
    }
    const mid = run.pts[Math.floor(run.pts.length / 2)];
    const country = SKI.countryAt(mid[0], mid[1]);
    const road = T.roads.find(r => r.ref === run.ref)
      || (!run.ref && T.roads.find(r => r.country === country && run.names?.includes(r.ref)));
    const ref = road?.ref ?? run.ref ?? "";
    // road numbers to show as signs: the road's own, else the stretch's, else its first name if that's a number
    const shields = road?.shields || (ref ? [ref] : (run.names || []).filter(n => /^[A-Z]{1,3}[- ]?\d/.test(n)).slice(0, 1));
    const name = shields.join(" / ") || run.names?.[0] || SKI.t("tollRoad");
    if (road) {
      // split the stretch's km over its points, for roads priced by zone
      const per = run.km / run.pts.length;
      const eur = run.pts.reduce((sum, [la]) => sum + per * (road.zones ? road.zones.find(z => z.minLat == null || la >= z.minLat).perKm : road.perKm), 0);
      items.push({ name, shields, eur, km: run.km, how: "road" });
    } else {
      const rate = T.average[country] ?? T.average.ES;
      if (rate) items.push({ name, shields, eur: run.km * rate, km: run.km, how: "average" });
    }
  }
  return { eur: items.reduce((s, x) => s + x.eur, 0), items };
};

/** Car route for one resort: driver's home, then pickups in the fastest order, then the resort. */
function carRoute(car, members, drive, legs, resortId, tolls) {
  const located = members.filter(f => f.place);
  if (!located.length) return null;
  const driver = located.find(f => f.id === car.driver) || located[0];
  const dKey = SKI.originKey(driver.place);
  const stops = [...new Set(located.map(f => SKI.originKey(f.place)).filter(k => k !== dKey))];

  const perms = a => (a.length <= 1 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p])));
  let best = null;
  for (const order of perms(stops)) {
    const path = [dKey, ...order];
    const legsUsed = [];
    let ok = true;
    for (let i = 0; i < path.length - 1; i++) {
      const leg = legs?.[path[i]]?.[path[i + 1]];
      if (!leg) { ok = false; break; }
      legsUsed.push(leg);
    }
    const last = drive?.[path[path.length - 1]]?.[resortId];
    if (!ok || !last) continue;
    legsUsed.push(last);
    const hours = legsUsed.reduce((s, l) => s + l.hours, 0);
    if (!best || hours < best.hours) best = { path, legsUsed, hours, km: legsUsed.reduce((s, l) => s + l.km, 0) };
  }
  if (!best) return { driver, members: located, ready: false };

  // time each person spends in the car: from their pickup to the resort
  const fromStop = best.path.map((_, i) => best.legsUsed.slice(i).reduce((s, l) => s + l.hours, 0));
  const onboard = new Map(located.map(f => [f.id, fromStop[best.path.indexOf(SKI.originKey(f.place))]]));
  const rate = SKI.carRate(car);
  const fuel = 2 * best.km * rate; // there and back on the same roads
  // tolls, leg by leg; null until every leg's tolled stretches have loaded
  const hops = best.path.map((k, i) => [k, best.path[i + 1] ?? resortId]);
  const runs = hops.map(([a, b]) => tolls?.(a, b));
  const oneWay = runs.every(Boolean) ? runs.map(SKI.tollCost) : null;
  const toll = oneWay ? {
    eur: 2 * oneWay.reduce((s, x) => s + x.eur, 0),
    items: oneWay.flatMap(x => x.items),
  } : null;
  const cost = fuel + (toll?.eur ?? 0);
  const pickupOrder = best.path.map(k => located.filter(f => SKI.originKey(f.place) === k).map(f => f.name || SKI.t("someone")).join(" + "));
  return { driver, members: located, ready: true, hours: best.hours, km: best.km, rate, fuel, toll, cost, perPerson: cost / located.length, onboard, pickupOrder, hops };
}

function scoreOf(w, parts) {
  const wsum = Object.values(w).reduce((a, b) => a + b, 0) || 1;
  return Math.round((100 * Object.keys(w).reduce((s, k) => s + w[k] * (parts[k] ?? 0), 0)) / wsum);
}
/**
 * Every stay the group found, ranked like the resorts: its resort's score, with the cost part
 * worked out from this stay's own costs (lodging or pack, lift, daily drive, travel) on the same scale.
 */
SKI.rankStays = function (state, rows) {
  const { lo, hi } = rows.meta.costRange;
  const out = rows.flatMap(x => x.cost.offers.map(p => {
    const total = p.total + x.cost.travel;
    const costPart = hi > lo ? 1 - clamp01((total - lo) / (hi - lo)) : 1;
    return { o: p.o, x, c: p.c, total, score: scoreOf(state.weights, { ...x.parts, cost: costPart }) };
  }));
  return out.sort((a, b) => (a.x.tooFar - b.x.tooFar) || (b.score - a.score) || (a.total - b.total));
};

/**
 * Evaluate every resort for the current state.
 * data: { drive, legs, forecast, history }, any of which may be null while loading.
 */
SKI.evaluate = function (state, data) {
  const { drive, legs, forecast, history, tolls } = data;
  const dates = SKI.tripDates(state);
  const last = dates[dates.length - 1];
  const month = Number(state.start.slice(5, 7));
  const nights = state.nights ?? state.days;
  const today = SKI.todayIso();
  const forecastEnd = addDays(today, SKI.FORECAST_DAYS - 1);
  const located = state.friends.filter(f => f.place);

  const rows = SKI.RESORTS.filter(r => state.regions[SKI.regionGroup(r)]).map(r => {
    // ---- driving: real routes, car by car ----
    const cars = state.cars.map(c => {
      const members = state.friends.filter(f => f.car === c.id);
      const route = carRoute(c, members, drive, legs, r.id, tolls);
      return route && { car: c, label: SKI.carLabel(c, state.friends), ...route };
    }).filter(Boolean);
    const routesReady = located.length > 0 && cars.length > 0 && cars.every(c => c.ready);
    const drives = located.map(f => {
      const c = cars.find(x => x.members.includes(f));
      return {
        name: f.name || SKI.t("someone"), from: f.place.name, car: c?.label ?? "–", carRef: c?.car,
        hours: c?.ready ? c.onboard.get(f.id) : null, share: c?.ready ? c.perPerson : null,
        tollShare: c?.ready ? (c.toll?.eur ?? 0) / c.members.length : null, driver: c?.driver === f,
      };
    });
    const maxH = routesReady ? Math.max(...cars.map(c => c.hours)) : null;
    const avgH = routesReady ? drives.reduce((s, d) => s + d.hours, 0) / drives.length : null;
    const driveScore = routesReady ? 1 - clamp01((0.6 * avgH + 0.4 * maxH - 1.5) / 7.5) : 0.5;

    // ---- cost per person ----
    const travel = routesReady ? drives.reduce((s, d) => s + d.share, 0) / drives.length : 0;
    const tollsTravel = routesReady ? drives.reduce((s, d) => s + d.tollShare, 0) / drives.length : 0;
    const tollsReady = routesReady && cars.every(c => c.toll);
    // Unpublished prices: compare using the median of the same country's known prices, and say so.
    const lift = SKI.liftCost(r, dates, fallbackPass(r));
    // each car drives from the stay to the lifts and back every ski day
    const going = cars.filter(c => c.ready);
    const carRates = (going.length ? going.map(c => c.rate) : state.cars.map(SKI.carRate));
    const people = located.length || state.friends.length;
    const commute = o => SKI.commuteCost(o, carRates, people, state.days);
    const cost = SKI.stayCost(state, r, lift, nights, people, commute);
    cost.travel = travel;
    cost.tolls = tollsTravel; cost.tollsReady = tollsReady;
    cost.total = cost.lift + cost.lodging + cost.pack + cost.commute + cost.travel;

    // ---- snow certainty: how often these dates had good snow in past winters ----
    const past = SKI.pastWinters(history, r.id, state.start, state.days);
    const natural = past ? past.good / past.n : monthReliability(r, month);
    const certainty = 1 - (1 - natural) * (1 - SNOWMAKING_COVER[r.snowmaking]);

    // ---- snow amount: live forecast when the dates are close, typical amounts when they're not ----
    const fc = forecast?.[r.id];
    let fresh = null, tripSnow = null, rainDays = 0, coverage = 0, last60 = null, next7 = null;
    const depth = fc?.depthCm ?? null;
    if (fc) {
      const inRange = fc.days.filter(d => d.date >= addDays(state.start, -5) && d.date <= last);
      const tripDays = fc.days.filter(d => d.date >= state.start && d.date <= last);
      coverage = tripDays.length / dates.length;
      if (inRange.length) fresh = inRange.reduce((s, d) => s + d.snow, 0);
      if (tripDays.length) tripSnow = tripDays.reduce((s, d) => s + d.snow, 0);
      rainDays = tripDays.filter(d => d.rain > 3 && d.tmax > 2).length;
      last60 = fc.days.filter(d => d.date < today).reduce((s, d) => s + d.snow, 0);
      next7 = fc.days.filter(d => d.date >= today && d.date < addDays(today, 7)).reduce((s, d) => s + d.snow, 0);
    }
    const typical = past ? 0.65 * clamp01(past.medianDepth / 100) + 0.35 * clamp01(past.medianRecent / 40) : natural;
    let amount = typical;
    if (fc && fresh != null) {
      const live = clamp01(0.3 * clamp01((depth ?? 0) / 120) + 0.45 * clamp01(fresh / 40) + 0.25 * typical - 0.12 * rainDays);
      const w = Math.max(coverage, 0.5);
      amount = live * w + typical * (1 - w);
    } else if (last60 != null) {
      // dates beyond the forecast: what has already fallen this season still builds the base
      amount = 0.75 * typical + 0.25 * clamp01(last60 / 100);
    }
    const closedSeason = r.closedSeasons?.includes(SKI.seasonOf(state.start));
    const open = inSeason(r, month) && !closedSeason;
    const closedFactor = open ? 1 : 0.3;

    // ---- terrain ----
    // rating: Skiresort.info blended with ours. Real ratings span about 2–5 stars, so stretch that range.
    const terrainScore = 0.55 * clamp01((r.rating - 2) / 3) + 0.45 * clamp01(Math.sqrt(r.km / 250));

    // ---- crowds: real holiday dates, our estimate of how much they fill this resort ----
    const crowdDays = dates.map(d => SKI.crowdDay(r, d));
    const pressure = crowdDays.reduce((sum, d) => sum + d.level, 0);
    const reasons = [...new Set(crowdDays.flatMap(d => d.reasons.filter(x => x.kind !== "weekend").map(x => x.label)))];

    return {
      r, cars, drives, avgH, maxH, routesReady, cost, open, closedSeason, fresh, tripSnow, depth, rainDays, coverage, last60, next7,
      past, natural, certainty,
      crowdReasons: reasons, crowdDays,
      parts: {
        snow: amount * closedFactor, certainty: certainty * closedFactor, drive: driveScore,
        cost: 0, terrain: terrainScore, crowds: 1 - pressure / dates.length,
      },
      tooFar: routesReady && maxH > state.maxDrive,
    };
  });

  // cost is relative to the other candidates
  const eligible = rows.filter(x => !x.tooFar);
  const costs = eligible.map(x => x.cost.total);
  const lo = Math.min(...costs), hi = Math.max(...costs);
  rows.forEach(x => { x.parts.cost = hi > lo ? 1 - clamp01((x.cost.total - lo) / (hi - lo)) : 1; });

  rows.forEach(x => { x.score = scoreOf(state.weights, x.parts); });
  rows.sort((a, b) => (a.tooFar - b.tooFar) || (b.score - a.score));
  rows.meta = { costRange: { lo, hi }, forecastEnd, beyondForecast: state.start > forecastEnd, forecastFrom: addDays(state.start, -(SKI.FORECAST_DAYS - 1)) };
  return rows;
};
