// UI: state, persistence, map, ranking, advisor and the resort "ticket".
var SKI = window.SKI = window.SKI || {};
(function () {
  const $ = sel => document.querySelector(sel);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmtH = SKI.fmtH, eur = SKI.eur;

  const WEIGHTS = [
    ["snow", "Snow"], ["drive", "Short drives"], ["cost", "Low cost"], ["terrain", "Size, quality"], ["crowds", "No crowds"],
  ];
  const REGION_NAMES = { ES: "Spain", AD: "Andorra", FR: "France", alps: "Alps" };

  // ---------- state ----------
  function nextFriday() {
    const d = new Date(); d.setDate(d.getDate() + 7);
    while (d.getDay() !== 5) d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  }
  const DEFAULT = {
    friends: [{ name: "Me", place: null }],
    start: nextFriday(), days: 3,
    weights: { snow: 3, drive: 3, cost: 2, terrain: 2, crowds: 1 },
    maxDrive: 7, perCar: 4, costPerKm: 0.12,
    regions: { ES: true, AD: true, FR: true, alps: false },
  };

  function loadState() {
    try {
      if (location.hash.startsWith("#plan=")) {
        const json = decodeURIComponent(escape(atob(location.hash.slice(6))));
        return { ...DEFAULT, ...JSON.parse(json) };
      }
    } catch { /* bad link: fall through */ }
    try {
      const saved = JSON.parse(localStorage.getItem("ski:state"));
      if (saved) return { ...DEFAULT, ...saved };
    } catch { /* ignore */ }
    return structuredClone(DEFAULT);
  }
  const state = loadState();
  const save = () => localStorage.setItem("ski:state", JSON.stringify(state));

  let drive = null, forecast = null, selectedId = null, rows = [];
  const status = { routes: "idle", forecast: "idle" };

  // ---------- network ----------
  async function loadRoutes() {
    const origins = [];
    const seen = new Set();
    for (const f of state.friends) {
      if (!f.place) continue;
      const key = SKI.originKey(f.place);
      if (!seen.has(key)) { seen.add(key); origins.push({ key, lat: f.place.lat, lon: f.place.lon }); }
    }
    if (!origins.length) { drive = {}; render(); return; }
    status.routes = "loading"; renderStatus();
    try {
      drive = await SKI.getDriveMatrix(origins, SKI.RESORTS);
      status.routes = "ok";
    } catch (e) {
      console.error(e);
      status.routes = "error";
    }
    render();
  }

  async function loadForecast() {
    status.forecast = "loading"; renderStatus();
    try {
      forecast = await SKI.getForecasts(SKI.RESORTS);
      status.forecast = "ok";
    } catch (e) {
      console.error(e);
      status.forecast = "error";
    }
    render();
  }

  function renderStatus() {
    const el = $("#status");
    const parts = [];
    if (status.routes === "loading") parts.push("Getting drive times");
    if (status.forecast === "loading") parts.push("Getting snow forecasts");
    const errs = [];
    if (status.routes === "error") errs.push("drive times");
    if (status.forecast === "error") errs.push("snow forecast");
    el.innerHTML = parts.length ? esc(parts.join(" and ")) + "…" :
      errs.length ? `Couldn't load ${esc(errs.join(" or "))}.<button class="btn btn-quiet" id="retry" type="button">Retry</button>` : "";
    $("#retry")?.addEventListener("click", () => {
      if (status.routes === "error") loadRoutes();
      if (status.forecast === "error") loadForecast();
    });
  }

  // ---------- controls ----------
  function renderFriends() {
    const ul = $("#friends");
    ul.innerHTML = "";
    state.friends.forEach((f, i) => {
      const li = document.createElement("li");
      li.className = "friend";
      li.innerHTML = `
        <input aria-label="Friend's name" value="${esc(f.name)}" placeholder="Name">
        <div class="place-wrap">
          <input aria-label="Home town for ${esc(f.name || "friend")}" list="quickCities" value="${esc(f.place?.name ?? "")}" placeholder="Home town">
          <div class="place-state ${f.place ? "ok" : "warn"}">${f.place ? "Located" : "Type a town and press Enter"}</div>
        </div>
        <button class="btn-icon" type="button" aria-label="Remove ${esc(f.name || "friend")}" ${state.friends.length === 1 ? "disabled" : ""}>×</button>`;
      const [nameIn, placeIn] = li.querySelectorAll("input");
      const stateEl = li.querySelector(".place-state");
      nameIn.addEventListener("change", () => { f.name = nameIn.value.trim(); save(); render(); });
      const pick = place => {
        f.place = place; save(); renderFriends(); fitMap(); loadRoutes();
      };
      const resolve = async () => {
        const q = placeIn.value.trim();
        li.querySelector(".suggest")?.remove();
        if (!q) { if (f.place) { f.place = null; save(); renderFriends(); render(); } return; }
        if (f.place && q === f.place.name) return;
        const quick = SKI.QUICK_CITIES.find(c => c[0].toLowerCase() === q.toLowerCase());
        if (quick) return pick({ name: quick[0], lat: quick[1], lon: quick[2] });
        stateEl.className = "place-state"; stateEl.textContent = "Searching…";
        try {
          const results = await SKI.searchPlace(q);
          if (!results.length) { stateEl.className = "place-state warn"; stateEl.textContent = `No town called "${q}". Try a nearby city.`; return; }
          if (results.length === 1) return pick(results[0]);
          stateEl.className = "place-state"; stateEl.textContent = "Pick the right one";
          const list = document.createElement("ul");
          list.className = "suggest";
          results.forEach(r => {
            const b = document.createElement("button");
            b.type = "button"; b.textContent = r.name;
            b.addEventListener("click", () => pick(r));
            const item = document.createElement("li"); item.append(b); list.append(item);
          });
          li.querySelector(".place-wrap").append(list);
          list.querySelector("button").focus();
        } catch {
          stateEl.className = "place-state warn"; stateEl.textContent = "Town search is unavailable. Pick a city from the list.";
        }
      };
      placeIn.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); resolve(); } });
      placeIn.addEventListener("change", resolve);
      li.querySelector(".btn-icon").addEventListener("click", () => {
        state.friends.splice(i, 1); save(); renderFriends(); fitMap(); loadRoutes();
      });
      ul.append(li);
    });
  }

  function initControls() {
    $("#quickCities").innerHTML = SKI.QUICK_CITIES.map(c => `<option value="${esc(c[0])}">`).join("");
    $("#addFriend").addEventListener("click", () => {
      state.friends.push({ name: "", place: null }); save(); renderFriends();
      $("#friends li:last-child input").focus();
    });

    const bindNum = (id, key, min, max) => {
      const el = $("#" + id);
      el.value = state[key];
      el.addEventListener("change", () => {
        const v = Number(el.value);
        if (Number.isFinite(v) && v >= min && v <= max) { state[key] = v; save(); render(); } else el.value = state[key];
      });
    };
    bindNum("days", "days", 1, 10);
    bindNum("maxDrive", "maxDrive", 1, 20);
    bindNum("perCar", "perCar", 1, 9);
    bindNum("costPerKm", "costPerKm", 0, 1);
    const start = $("#start");
    start.value = state.start;
    start.addEventListener("change", () => { if (start.value) { state.start = start.value; save(); render(); } });

    $("#weights").innerHTML = WEIGHTS.map(([k, label]) => `
      <label class="weight"><span>${label}</span>
        <input type="range" min="0" max="5" step="1" data-k="${k}" value="${state.weights[k]}">
        <output>${state.weights[k]}</output></label>`).join("");
    $("#weights").addEventListener("input", e => {
      const k = e.target.dataset.k; if (!k) return;
      state.weights[k] = Number(e.target.value);
      e.target.nextElementSibling.textContent = e.target.value;
      save(); render();
    });

    document.querySelectorAll(".regions input").forEach(cb => {
      cb.checked = !!state.regions[cb.value];
      cb.addEventListener("change", () => { state.regions[cb.value] = cb.checked; save(); render(); });
    });

    $("#guide").innerHTML = SKI.GUIDE.map(g => `<h3>${esc(g.title)}</h3><p>${esc(g.body)}</p>`).join("");

    $("#shareBtn").addEventListener("click", async () => {
      const link = location.href.split("#")[0] + "#plan=" + btoa(unescape(encodeURIComponent(JSON.stringify(state))));
      try { await navigator.clipboard.writeText(link); $("#shareBtn").textContent = "Link copied"; }
      catch { prompt("Copy this link:", link); }
      setTimeout(() => ($("#shareBtn").textContent = "Copy share link"), 2000);
    });
  }

  // ---------- map ----------
  let map, resortLayer, homeLayer;
  function initMap() {
    map = L.map("map", { zoomControl: true, scrollWheelZoom: true }).setView([41.5, 0.5], 6);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 13, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);
    homeLayer = L.layerGroup().addTo(map);
    resortLayer = L.layerGroup().addTo(map);
  }
  function fitMap() {
    const pts = state.friends.filter(f => f.place).map(f => [f.place.lat, f.place.lon]);
    rows.filter(x => !x.tooFar).slice(0, 8).forEach(x => pts.push([x.r.lat, x.r.lon]));
    if (pts.length >= 2) map.fitBounds(pts, { padding: [30, 30], maxZoom: 8 });
  }
  const css = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  function scoreColor(s) {
    return css(s >= 75 ? "--seq-5" : s >= 65 ? "--seq-4" : s >= 55 ? "--seq-3" : s >= 40 ? "--seq-2" : "--seq-1");
  }
  function renderMap() {
    homeLayer.clearLayers();
    state.friends.filter(f => f.place).forEach(f => {
      L.marker([f.place.lat, f.place.lon], { icon: L.divIcon({ className: "", html: '<div class="home-pin"></div>', iconSize: [12, 12] }), keyboard: false })
        .bindTooltip(`${esc(f.name || "Friend")} starts in ${esc(f.place.name)}`).addTo(homeLayer);
    });
    resortLayer.clearLayers();
    const shown = new Set(rows.map(x => x.r.id));
    [...rows].reverse().forEach(x => {
      const sel = x.r.id === selectedId;
      const dim = x.tooFar || !x.open;
      const m = L.circleMarker([x.r.lat, x.r.lon], {
        radius: 5 + Math.sqrt(x.r.km) * 0.55,
        color: sel ? css("--red") : css("--paper"), weight: sel ? 3 : 2,
        fillColor: dim ? css("--muted-mark") : scoreColor(x.score), fillOpacity: 1,
      });
      m.bindTooltip(`<b>${esc(x.r.name)}</b><br>${dim ? (x.tooFar ? "Too far for someone" : "Likely closed") : `Match ${x.score}/100`}${x.maxH != null ? `<br>Longest drive ${fmtH(x.maxH)}` : ""}`);
      m.on("click", () => select(x.r.id, false));
      m.addTo(resortLayer);
    });
    SKI.RESORTS.filter(r => !shown.has(r.id)).forEach(r => {
      L.circleMarker([r.lat, r.lon], { radius: 4, color: css("--paper"), weight: 1, fillColor: css("--muted-mark"), fillOpacity: 0.6 })
        .bindTooltip(`${esc(r.name)} (region turned off)`).addTo(resortLayer);
    });
  }

  // ---------- results ----------
  function rankRow(x, i) {
    const facts = [];
    if (x.maxH != null) facts.push(`longest drive ${fmtH(x.maxH)}`);
    else if (state.friends.some(f => f.place)) facts.push(status.routes === "error" ? "no route data" : "routing…");
    facts.push(`${eur(x.cost.total)} per person`);
    if (x.fresh != null && x.fresh >= 1) facts.push(`${Math.round(x.fresh)} cm new snow`);
    if (!x.open) facts.push("likely closed");
    return `<li class="rank-row" tabindex="0" data-id="${x.r.id}" aria-current="${x.r.id === selectedId}">
      <span class="pos">${i + 1}</span>
      <div><div class="name">${esc(x.r.name)}</div>
        <div class="facts">${facts.map(f => `<span>${esc(f)}</span>`).join("")}</div>
        <div class="bar" style="width:${x.score}%" aria-hidden="true"></div></div>
      <span class="score" aria-label="Match ${x.score} out of 100">${x.score}</span></li>`;
  }
  function renderRanking() {
    const inRange = rows.filter(x => !x.tooFar);
    const out = rows.filter(x => x.tooFar);
    $("#ranking").innerHTML = inRange.length ? inRange.map(rankRow).join("") :
      `<li class="empty">No resort fits within ${state.maxDrive}h for everyone. Raise "Longest drive for anyone" or turn on more regions.</li>`;
    const det = $("#outOfRange");
    det.hidden = out.length === 0;
    det.querySelector("summary").textContent = `${out.length} more resort${out.length === 1 ? " is" : "s are"} over ${state.maxDrive}h for someone`;
    det.querySelector("ol").innerHTML = out.map((x, i) => rankRow(x, inRange.length + i)).join("");
  }
  function renderAdvisor() {
    const notes = SKI.advise(state, rows, status);
    $("#advisor").innerHTML = `<h2>Our read</h2><ul>${notes.map(n => `<li>${n.id
      ? esc(n.text).replace(esc(SKI.RESORTS.find(r => r.id === n.id).name), m => `<button type="button" data-id="${n.id}">${m}</button>`)
      : esc(n.text)}</li>`).join("")}</ul>`;
  }

  // ---------- ticket ----------
  const WMO = c => c >= 95 ? "Thunderstorm" : c >= 85 ? "Snow showers" : c >= 80 ? "Rain showers" : c >= 71 ? "Snow" : c >= 61 ? "Rain" : c >= 51 ? "Drizzle" : c >= 45 ? "Fog" : c >= 2 ? "Cloudy" : "Clear";
  const dayLabel = iso => new Date(iso + "T12:00:00Z").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

  function snowChart(x) {
    const fc = forecast?.[x.r.id];
    if (!fc) return `<p class="source">${status.forecast === "error" ? "Snow forecast unavailable right now." : "Loading forecast…"}</p>`;
    const days = fc.days, n = days.length;
    const W = 460, H = 120, top = 14, bottom = 22, gap = 2;
    const bw = (W - gap * (n - 1)) / n;
    const maxSnow = Math.max(10, ...days.map(d => d.snow));
    const y = v => (H - bottom) - (v / maxSnow) * (H - bottom - top);
    const today = new Date().toISOString().slice(0, 10);
    const trip = new Set(SKI.tripDates(state));
    const tripIdx = days.map((d, i) => trip.has(d.date) ? i : -1).filter(i => i >= 0);
    let svg = `<svg class="snow-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Daily snowfall at mid-mountain, past 7 days and next 16 days">`;
    if (tripIdx.length) {
      const x0 = tripIdx[0] * (bw + gap) - gap / 2, x1 = tripIdx[tripIdx.length - 1] * (bw + gap) + bw + gap / 2;
      svg += `<rect class="trip-band" x="${x0}" y="0" width="${x1 - x0}" height="${H - bottom}" rx="3"/>`;
      svg += `<text x="${x0 + 4}" y="10">Your trip</text>`;
    }
    svg += `<line class="axis" x1="0" x2="${W}" y1="${H - bottom}" y2="${H - bottom}"/>`;
    days.forEach((d, i) => {
      const bx = i * (bw + gap);
      if (d.snow > 0.2) {
        const by = y(d.snow), h = (H - bottom) - by;
        // rounded data-end only, square at baseline
        const r = Math.min(4, bw / 2, h);
        svg += `<path class="bar ${d.date < today ? "past" : ""}" d="M${bx},${H - bottom} V${by + r} Q${bx},${by} ${bx + r},${by} H${bx + bw - r} Q${bx + bw},${by} ${bx + bw},${by + r} V${H - bottom} Z"/>`;
      }
      if (d.rain > 3 && d.tmax > 2) svg += `<circle class="rain" cx="${bx + bw / 2}" cy="${H - bottom - 5}" r="2.5"/>`;
      const dt = new Date(d.date + "T12:00:00Z");
      if (dt.getUTCDay() === 1 || i === 0) svg += `<text x="${bx}" y="${H - 6}">${dt.getUTCDate()}/${dt.getUTCMonth() + 1}</text>`;
      if (d.date === today) svg += `<text x="${bx}" y="${H - bottom + 11}" font-weight="700">▲</text>`;
      const tip = `${dayLabel(d.date)}${d.date < today ? " (observed)" : ""}: ${d.snow.toFixed(0)} cm snow${d.rain > 0.5 ? `, ${d.rain.toFixed(0)} mm rain` : ""}, ${Math.round(d.tmin)}° to ${Math.round(d.tmax)}°C, wind up to ${Math.round(d.wind)} km/h, ${WMO(d.code)}`;
      svg += `<rect class="hit" x="${bx - gap / 2}" y="0" width="${bw + gap}" height="${H}" tabindex="0" data-tip="${esc(tip)}"/>`;
    });
    svg += `</svg>`;
    const rows = days.map(d => `<tr><td>${dayLabel(d.date)}</td><td class="num">${d.snow.toFixed(1)}</td><td class="num">${d.rain.toFixed(1)}</td><td class="num">${Math.round(d.tmin)}…${Math.round(d.tmax)}</td></tr>`).join("");
    return `${svg}
      <div class="snow-legend"><span><i style="background:var(--seq-2)"></i>Past 7 days</span><span><i style="background:var(--blue)"></i>Forecast</span><span><i style="background:var(--ink-soft);border-radius:50%"></i>Rain likely</span><span>▲ today</span></div>
      <details><summary>Show as table</summary><table class="tbl"><thead><tr><th>Day</th><th class="num">Snow cm</th><th class="num">Rain mm</th><th class="num">°C</th></tr></thead><tbody>${rows}</tbody></table></details>
      <p class="source">Open-Meteo forecast at ${Math.round((x.r.base + x.r.top) / 2)} m. Model snow depth: ${x.depth != null ? x.depth + " cm" : "n/a"}. Models often miss piste snow made by snow cannons and grooming.</p>`;
  }

  function renderTicket() {
    const x = rows.find(r => r.r.id === selectedId) || rows.find(r => !r.tooFar) || rows[0];
    const t = $("#ticket");
    if (!x) { t.innerHTML = ""; return; }
    selectedId = x.r.id;
    const r = x.r;
    const nights = Math.max(0, state.days - 1);
    const drives = x.drives.map(d => `<tr><td>${esc(d.name)}</td><td>${esc(d.from)}</td>
      <td class="num">${d.hours != null ? fmtH(d.hours) : "–"}</td><td class="num">${d.km != null ? Math.round(d.km) + " km" : "–"}</td>
      <td class="num">${d.fuel != null ? eur(d.fuel) : "–"}</td></tr>`).join("");
    const parts = WEIGHTS.map(([k, label]) => {
      const v = Math.round(x.parts[k] * 100), off = state.weights[k] === 0;
      return `<div class="part ${off ? "off" : ""}"><span>${label}</span><span class="track"><span class="fill" style="width:${v}%"></span></span><span class="val">${v}</span></div>`;
    }).join("");
    const warn = [];
    if (!x.open) warn.push("This resort is usually closed in that month.");
    if (x.tooFar) warn.push(`Someone would drive more than your ${state.maxDrive}h limit.`);
    if (x.crowdReasons.length) warn.push(`Busy dates: ${x.crowdReasons.join(", ")}.`);
    t.innerHTML = `
      <div class="stub"><span class="big">${x.score}</span><span class="of">of 100</span><span class="flag">${REGION_NAMES[SKI.regionGroup(r)]}</span></div>
      <div class="ticket-body">
        <h2>${esc(r.name)}</h2>
        <p class="where">${esc(r.area)}</p>
        <ul class="specs">
          <li><b>${r.km}</b>km of pistes</li><li><b>${r.lifts}</b>lifts</li>
          <li><b>${r.base}–${r.top}</b>m</li><li><b>${"★".repeat(Math.floor(r.quality))}${r.quality % 1 ? "½" : ""}</b>our rating</li>
        </ul>
        <p class="notes">${esc(r.notes)}</p>
        ${warn.map(w => `<p class="warn-line">${esc(w)}</p>`).join("")}

        <h3>Why it scores ${x.score}</h3>
        <div class="parts">${parts}</div>

        <h3>Snow around your dates</h3>
        ${snowChart(x)}

        <h3>Getting there</h3>
        ${x.drives.length ? `<table class="tbl"><thead><tr><th>Who</th><th>From</th><th class="num">Drive</th><th class="num">Distance</th><th class="num">Car share, return</th></tr></thead><tbody>${drives}</tbody></table>
        <p class="source">Drive times come from OSRM, using OpenStreetMap road data. They assume no traffic and clear roads.${r.routeLat ? " Times go to the train station at Queralbs." : ""}</p>` : `<p class="source">Add home towns to see real drive times.</p>`}

        <h3>Cost per person</h3>
        <table class="tbl"><tbody>
          <tr><td>Lift pass, ${state.days} day${state.days > 1 ? "s" : ""} at about ${eur(r.pass)}</td><td class="num">${eur(x.cost.lift)}</td></tr>
          <tr><td>Lodging, ${nights} night${nights === 1 ? "" : "s"} at about ${eur(r.lodging)} in a shared apartment</td><td class="num">${eur(x.cost.lodging)}</td></tr>
          <tr><td>Fuel and car, group average</td><td class="num">${x.routesReady ? eur(x.cost.travel) : "–"}</td></tr>
        </tbody><tfoot><tr><td>Total, about</td><td class="num">${eur(x.cost.total)}</td></tr></tfoot></table>
        <p class="source">Window prices for the 2025/26 season. Buying online is usually cheaper. Tolls aren't included. <a href="${esc(r.url)}" target="_blank" rel="noopener">Check current prices on the resort's site</a></p>
      </div>`;
  }

  // tooltip for chart cells
  const tooltip = $("#tooltip");
  function showTip(e) {
    const tip = e.target.dataset?.tip; if (!tip) return;
    tooltip.textContent = tip; tooltip.hidden = false;
    const rect = e.target.getBoundingClientRect();
    const x = Math.min(window.innerWidth - 250, Math.max(8, rect.left + rect.width / 2 - 120));
    tooltip.style.left = x + "px";
    tooltip.style.top = Math.max(8, rect.top - tooltip.offsetHeight - 8) + "px";
  }
  document.addEventListener("mouseover", showTip);
  document.addEventListener("focusin", showTip);
  document.addEventListener("mouseout", e => { if (e.target.dataset?.tip) tooltip.hidden = true; });
  document.addEventListener("focusout", e => { if (e.target.dataset?.tip) tooltip.hidden = true; });

  // ---------- selection & render ----------
  function select(id, pan = true) {
    selectedId = id;
    renderRanking(); renderTicket(); renderMap();
    const r = SKI.RESORTS.find(z => z.id === id);
    if (pan && r) map.panTo([r.lat, r.lon]);
    if (window.innerWidth < 1100) $("#ticket").scrollIntoView({ behavior: "smooth", block: "start" });
  }
  document.addEventListener("click", e => {
    const el = e.target.closest("[data-id]");
    if (el && (el.classList.contains("rank-row") || el.closest(".advisor"))) select(el.dataset.id);
  });
  document.addEventListener("keydown", e => {
    if ((e.key === "Enter" || e.key === " ") && e.target.classList?.contains("rank-row")) { e.preventDefault(); select(e.target.dataset.id); }
  });

  function renderTripLine() {
    const n = state.friends.length;
    const end = SKI.addDays(state.start, state.days - 1);
    $("#tripLine").textContent = `${state.days} ski day${state.days > 1 ? "s" : ""}, ${dayLabel(state.start)}${state.days > 1 ? " to " + dayLabel(end) : ""}, ${n} ${n === 1 ? "person" : "people"}`;
  }

  function render() {
    rows = SKI.evaluate(state, drive, forecast);
    renderStatus(); renderTripLine(); renderAdvisor(); renderRanking(); renderTicket(); renderMap();
  }

  // ---------- boot ----------
  initControls();
  initMap();
  renderFriends();
  render();
  loadForecast();
  loadRoutes().then(fitMap);
  if (location.hash.startsWith("#plan=")) { save(); history.replaceState(null, "", location.pathname); }
})();
