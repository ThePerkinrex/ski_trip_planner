// Plain-language recommendations built from the ranked results.
var SKI = window.SKI = window.SKI || {};

const fmtH = h => { const m = Math.round(h * 60); return `${Math.floor(m / 60)}h${String(m % 60).padStart(2, "0")}`; };
const eur = n => SKI.eur(n);
const longDate = iso => new Date(iso + "T12:00:00Z").toLocaleDateString(SKI.LOCALE, { weekday: "short", day: "numeric", month: "long", timeZone: "UTC" });
SKI.fmtH = fmtH;
SKI.longDate = longDate;
const t = (k, v) => SKI.t(k, v);
const sm = r => t("sm_" + r.snowmaking);

/** Returns [{ text, id? }]. id links a note to a resort. */
SKI.advise = function (state, rows, status) {
  const notes = [];
  const meta = rows.meta || {};
  const ok = rows.filter(x => !x.tooFar && x.open);
  if (state.friends.filter(f => f.place).length === 0) {
    return [{ text: t("a_start") }];
  }
  if (status.routes === "error") notes.push({ text: t("a_routeErr") });
  for (const c of state.cars) {
    const n = state.friends.filter(f => f.car === c.id).length;
    if (n > 5) notes.push({ text: t("a_seats", { car: SKI.carLabel(c, state.friends), n }) });
  }
  if (!ok.length) {
    notes.push({ text: t("a_none", { h: SKI.limitText(state) }) });
    return notes;
  }

  const top = ok[0];
  const w = meta.weights || state.weights; // "Short drives" as the cars weigh it
  const strengths = Object.entries(top.parts).filter(([k]) => w[k] > 0)
    .sort((a, b) => b[1] * w[b[0]] - a[1] * w[a[0]]).slice(0, 2).map(([k]) => t("p_" + k));
  notes.push({ id: top.r.id, text: t("a_top", { name: top.r.name, s: top.score, why: strengths.join(t("and")), e: eur(top.cost.total), h: fmtH(top.maxH ?? 0) }) });

  const runnerUp = ok[1];
  if (runnerUp && top.score - runnerUp.score <= 4) {
    notes.push({ id: runnerUp.r.id, text: t("a_tied", { name: runnerUp.r.name, s: runnerUp.score }) });
  }

  // snow certainty: the Spanish problem
  if (top.past) {
    const { good, n, worst } = top.past;
    if (good / n < 0.6) {
      notes.push({ id: top.r.id, text: t("a_unsure", { name: top.r.name, g: good, n, w: worst.winter, d: Math.round(worst.depth), sm: sm(top.r) }) });
    } else if (good / n < 0.9) {
      notes.push({ id: top.r.id, text: t("a_fair", { name: top.r.name, g: good, n, sm: sm(top.r) }) });
    } else {
      notes.push({ id: top.r.id, text: t("a_sure", { name: top.r.name, g: good, n }) });
    }
  }
  const surest = [...ok].filter(x => x.past).sort((a, b) => b.certainty - a.certainty).find(x => x.r.rating >= 3);
  if (surest && surest !== top && surest.certainty - top.certainty > 0.1) {
    notes.push({ id: surest.r.id, text: t("a_safest", { name: surest.r.name, g: surest.past.good, n: surest.past.n, sm: sm(surest.r) }) });
  }

  const powder = ok.filter(x => (x.fresh ?? 0) >= SKI.POWDER_CM).sort((a, b) => b.fresh - a.fresh)[0];
  if (powder) notes.push({ id: powder.r.id, text: t("a_powder", { name: powder.r.name, cm: Math.round(powder.fresh) }) });

  const rainy = ok.slice(0, 5).filter(x => x.rainDays > 0);
  if (rainy.length) notes.push({ id: rainy[0].r.id, text: t("a_rain", { list: rainy.map(x => x.r.name).join(", ") }) });

  const fair = [...ok].sort((a, b) => a.maxH - b.maxH).find(x => x.r.rating >= 3);
  if (fair && fair !== top) notes.push({ id: fair.r.id, text: t("a_shortest", { name: fair.r.name, h: fmtH(fair.maxH) }) });

  const cheap = [...ok].filter(x => !x.cost.liftEstimated).sort((a, b) => a.cost.total - b.cost.total).find(x => x.r.rating >= 3);
  if (cheap && cheap !== top) notes.push({ id: cheap.r.id, text: t("a_budget", { name: cheap.r.name, e: eur(cheap.cost.total), diff: eur(top.cost.total - cheap.cost.total), top: top.r.name }) });

  // pickups that add a lot of driving
  const pickupCar = top.cars.find(c => c.ready && c.pickupOrder.length > 1);
  if (pickupCar) {
    notes.push({ id: top.r.id, text: t("a_pickup", { car: pickupCar.label, order: pickupCar.pickupOrder.join(t("then")), name: top.r.name, h: fmtH(pickupCar.hours) }) });
  }

  const busy = top.crowdReasons;
  if (busy.length) {
    // the quietest start within a week either side, for the same resort and trip length
    const load = start => Array.from({ length: state.days }, (_, i) => SKI.crowdDay(top.r, SKI.addDays(start, i)).level).reduce((a, b) => a + b, 0);
    const now = load(state.start);
    let best = null;
    for (let k = -7; k <= 7; k++) {
      const s = SKI.addDays(state.start, k);
      if (k === 0 || s < SKI.todayIso()) continue;
      const l = load(s);
      if (l < now - 0.5 && (!best || l < best.l || (l === best.l && Math.abs(k) < Math.abs(best.k)))) best = { s, l, k };
    }
    notes.push({ text: t("a_busy", { name: top.r.name, list: busy.slice(0, 3).join("; ") + (busy.length > 3 ? t("andMore") : ""), better: best ? t("a_better", { date: longDate(best.s) }) : "" }) });
  }

  const firstDay = new Date(state.start + "T12:00:00Z").getUTCDay();
  if (state.days <= 3 && (firstDay === 5 || firstDay === 6) && !busy.length) {
    notes.push({ text: t("a_weekend") });
  }

  if (meta.laterSeason) {
    notes.push({ text: t("a_laterSeason", { season: meta.laterSeason.season, now: meta.laterSeason.now }) });
  } else if (meta.beyondForecast) {
    notes.push({ text: t("a_beyond", { end: longDate(meta.forecastEnd), from: longDate(meta.forecastFrom) }) });
  } else if (status.forecast === "ok") {
    notes.push({ text: t("a_inside") });
  }

  const tip = SKI.MONTH_TIPS[Number(state.start.slice(5, 7))];
  if (tip) notes.push({ text: tip });
  return notes;
};
