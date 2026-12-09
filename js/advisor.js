// Plain-language recommendations built from the ranked results.
var SKI = window.SKI = window.SKI || {};

const fmtH = h => { const m = Math.round(h * 60); return `${Math.floor(m / 60)}h${String(m % 60).padStart(2, "0")}`; };
const eur = n => `€${Math.round(n)}`;
SKI.fmtH = fmtH;
SKI.eur = eur;

const PART_WORDS = {
  snow: "the best snow outlook",
  drive: "short drives for everyone",
  cost: "a low cost per person",
  terrain: "lots of good terrain",
  crowds: "quiet slopes on your dates",
};

/** Returns [{ text, id? }] — id links a note to a resort. */
SKI.advise = function (state, rows, status) {
  const notes = [];
  const ok = rows.filter(x => !x.tooFar && x.open);
  if (state.friends.filter(f => f.place).length === 0) {
    return [{ text: "Add who's going and where each person starts from. Drive times come from real road routes, so every ranking depends on them." }];
  }
  if (status.routes === "error") notes.push({ text: "The routing service didn't answer, so drive times and travel costs are missing and resorts can't be compared on distance. Use Retry above." });
  if (!ok.length) {
    notes.push({ text: `No open resort is within ${state.maxDrive}h for everyone. Raise the drive limit or turn on more regions.` });
    return notes;
  }

  const top = ok[0];
  const strengths = Object.entries(top.parts).filter(([k]) => state.weights[k] > 0)
    .sort((a, b) => b[1] * state.weights[b[0]] - a[1] * state.weights[a[0]]).slice(0, 2).map(([k]) => PART_WORDS[k]);
  notes.push({ id: top.r.id, text: `${top.r.name} is the best match (${top.score}/100), mainly for ${strengths.join(" and ")}. It costs about ${eur(top.cost.total)} per person and the longest drive is ${fmtH(top.maxH ?? 0)}.` });

  const runnerUp = ok[1];
  if (runnerUp && top.score - runnerUp.score <= 4) {
    notes.push({ id: runnerUp.r.id, text: `${runnerUp.r.name} is effectively tied (${runnerUp.score}). Let the forecast decide closer to the date.` });
  }

  const powder = ok.filter(x => (x.fresh ?? 0) >= 20).sort((a, b) => b.fresh - a.fresh)[0];
  if (powder) notes.push({ id: powder.r.id, text: `Powder watch: ${powder.r.name} is forecast about ${Math.round(powder.fresh)} cm of new snow around your dates.` });

  const rainy = ok.slice(0, 5).filter(x => x.rainDays > 0);
  if (rainy.length) notes.push({ id: rainy[0].r.id, text: `Rain is forecast at mid-mountain at ${rainy.map(x => x.r.name).join(", ")}. Wet snow and closed upper lifts are likely on those days.` });

  const fair = [...ok].sort((a, b) => a.maxH - b.maxH).find(x => x.r.quality >= 3);
  if (fair && fair !== top) notes.push({ id: fair.r.id, text: `Fairest drive: ${fair.r.name}, where nobody drives more than ${fmtH(fair.maxH)}.` });

  const cheap = [...ok].sort((a, b) => a.cost.total - b.cost.total).find(x => x.r.quality >= 3);
  if (cheap && cheap !== top) notes.push({ id: cheap.r.id, text: `Budget pick: ${cheap.r.name} at about ${eur(cheap.cost.total)} per person, ${eur(top.cost.total - cheap.cost.total)} less than ${top.r.name}.` });

  const busy = top.crowdReasons;
  if (busy.length) notes.push({ text: `Your dates overlap ${busy.join(" and ")}. Expect queues and higher lodging prices. Shifting by a few days could help a lot.` });

  const firstDay = new Date(state.start + "T12:00:00Z").getUTCDay();
  if (state.days <= 3 && (firstDay === 5 || firstDay === 6) && !busy.length) {
    notes.push({ text: "It's a weekend trip, so leave on Friday before 15:00 or the mountain roads and the Andorra border will be slow." });
  }

  const daysOut = Math.round((new Date(state.start) - new Date(new Date().toISOString().slice(0, 10))) / 86400000);
  if (daysOut > 15) notes.push({ text: `Your trip is ${daysOut} days away, beyond the 16-day forecast, so snow scores use each resort's typical snow for that month. Check back within two weeks of leaving for live forecasts.` });
  else if (daysOut >= 0 && status.forecast === "ok") notes.push({ text: "Your dates are inside the forecast window. Snow scores use live forecasts and the model's current snow depth, which refresh every 3 hours." });

  const tip = SKI.MONTH_TIPS[Number(state.start.slice(5, 7))];
  if (tip) notes.push({ text: tip });
  return notes;
};
