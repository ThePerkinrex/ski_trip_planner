// Plain-language recommendations built from the ranked results.
var SKI = window.SKI = window.SKI || {};

const fmtH = h => { const m = Math.round(h * 60); return `${Math.floor(m / 60)}h${String(m % 60).padStart(2, "0")}`; };
const eur = n => `€${Math.round(n)}`;
const longDate = iso => new Date(iso + "T12:00:00Z").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "long", timeZone: "UTC" });
SKI.fmtH = fmtH;
SKI.eur = eur;
SKI.longDate = longDate;

const PART_WORDS = {
  snow: "the most snow",
  certainty: "reliable snow on these dates",
  drive: "short drives for everyone",
  cost: "a low cost per person",
  terrain: "lots of good terrain",
  crowds: "quiet slopes on your dates",
};

/** Returns [{ text, id? }]. id links a note to a resort. */
SKI.advise = function (state, rows, status) {
  const notes = [];
  const meta = rows.meta || {};
  const ok = rows.filter(x => !x.tooFar && x.open);
  if (state.friends.filter(f => f.place).length === 0) {
    return [{ text: "Add who's going and where each person starts from. Drive times come from real road routes, so every ranking depends on them." }];
  }
  if (status.routes === "error") notes.push({ text: "The routing service didn't answer, so drive times and travel costs are missing and resorts can't be compared on distance. Use Retry above." });
  for (const c of state.cars) {
    const n = state.friends.filter(f => f.car === c.id).length;
    if (n > 5) notes.push({ text: `${SKI.carLabel(c, state.friends)} has ${n} people, but most cars seat 5. Add another car.` });
  }
  if (!ok.length) {
    notes.push({ text: `No open resort is within ${state.maxDrive}h for every car. Raise the drive limit or turn on more regions.` });
    return notes;
  }

  const top = ok[0];
  const strengths = Object.entries(top.parts).filter(([k]) => state.weights[k] > 0)
    .sort((a, b) => b[1] * state.weights[b[0]] - a[1] * state.weights[a[0]]).slice(0, 2).map(([k]) => PART_WORDS[k]);
  notes.push({ id: top.r.id, text: `${top.r.name} is the best match (${top.score}/100), mainly for ${strengths.join(" and ")}. It costs about ${eur(top.cost.total)} per person, and the longest time anyone spends in a car is ${fmtH(top.maxH ?? 0)}.` });

  const runnerUp = ok[1];
  if (runnerUp && top.score - runnerUp.score <= 4) {
    notes.push({ id: runnerUp.r.id, text: `${runnerUp.r.name} is effectively tied (${runnerUp.score}). Let the forecast decide closer to the date.` });
  }

  // snow certainty: the Spanish problem
  if (top.past) {
    const { good, n, worst } = top.past;
    if (good / n < 0.6) {
      notes.push({ id: top.r.id, text: `${top.r.name} had good natural snow on these dates in only ${good} of the last ${n} winters. In the worst, ${worst.winter}, the natural base was only about ${Math.round(worst.depth)} cm. Its snowmaking is ${top.r.snowmaking}, so keep a backup and book a refundable apartment.` });
    } else {
      notes.push({ id: top.r.id, text: `${top.r.name} had good snow on these dates in ${good} of the last ${n} winters, which is about as safe as it gets in Spain.` });
    }
  }
  const surest = [...ok].filter(x => x.past).sort((a, b) => b.certainty - a.certainty).find(x => x.r.rating >= 3);
  if (surest && surest !== top && surest.certainty - top.certainty > 0.1) {
    notes.push({ id: surest.r.id, text: `Safest snow: ${surest.r.name} had good conditions in ${surest.past.good} of ${surest.past.n} past winters on these dates, and its snowmaking is ${surest.r.snowmaking}.` });
  }

  const powder = ok.filter(x => (x.fresh ?? 0) >= 20).sort((a, b) => b.fresh - a.fresh)[0];
  if (powder) notes.push({ id: powder.r.id, text: `Powder watch: ${powder.r.name} is forecast about ${Math.round(powder.fresh)} cm of new snow around your dates.` });

  const rainy = ok.slice(0, 5).filter(x => x.rainDays > 0);
  if (rainy.length) notes.push({ id: rainy[0].r.id, text: `Rain is forecast at mid-mountain at ${rainy.map(x => x.r.name).join(", ")}. Wet snow and closed upper lifts are likely on those days.` });

  const fair = [...ok].sort((a, b) => a.maxH - b.maxH).find(x => x.r.rating >= 3);
  if (fair && fair !== top) notes.push({ id: fair.r.id, text: `Shortest drive: ${fair.r.name}, where no car drives more than ${fmtH(fair.maxH)}.` });

  const cheap = [...ok].filter(x => !x.cost.liftEstimated).sort((a, b) => a.cost.total - b.cost.total).find(x => x.r.rating >= 3);
  if (cheap && cheap !== top) notes.push({ id: cheap.r.id, text: `Budget pick: ${cheap.r.name} at about ${eur(cheap.cost.total)} per person, ${eur(top.cost.total - cheap.cost.total)} less than ${top.r.name}.` });

  // pickups that add a lot of driving
  const pickupCar = top.cars.find(c => c.ready && c.pickupOrder.length > 1);
  if (pickupCar) {
    notes.push({ id: top.r.id, text: `${pickupCar.label} picks people up in this order: ${pickupCar.pickupOrder.join(", then ")}, then drives to ${top.r.name}. That's ${fmtH(pickupCar.hours)} at the wheel.` });
  }

  const busy = top.crowdReasons.filter(x => x !== "Saturday" && x !== "Sunday");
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
    notes.push({ text: `Your dates at ${top.r.name} overlap ${busy.slice(0, 3).join("; ")}${busy.length > 3 ? " and more" : ""}. Expect queues and higher lodging prices.${best ? ` Starting on ${longDate(best.s)} would be quieter there.` : ""} The busy-days calendar under "When" shows the weeks around your trip.` });
  }

  const firstDay = new Date(state.start + "T12:00:00Z").getUTCDay();
  if (state.days <= 3 && (firstDay === 5 || firstDay === 6) && !busy.length) {
    notes.push({ text: "It's a weekend trip, so leave on Friday before 15:00 or the mountain roads and the Andorra border will be slow." });
  }

  if (meta.beyondForecast) {
    notes.push({ text: `Your trip starts after the forecast ends (${longDate(meta.forecastEnd)}). Snow scores use what happened on these dates in the last 10 winters, plus how much has fallen this season. Live forecasts will cover your first day from ${longDate(meta.forecastFrom)}, so check back then before booking anything non-refundable.` });
  } else if (status.forecast === "ok") {
    notes.push({ text: "Your dates are inside the forecast window. Snow amount uses live forecasts and the model's current snow depth, which refresh every 3 hours." });
  }

  const tip = SKI.MONTH_TIPS[Number(state.start.slice(5, 7))];
  if (tip) notes.push({ text: tip });
  return notes;
};
