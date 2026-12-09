// UI: state, persistence, map, ranking, advisor and the resort "ticket".
var SKI = window.SKI = window.SKI || {};
(function () {
  const $ = sel => document.querySelector(sel);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmtH = SKI.fmtH, eur = SKI.eur;
  const uid = () => Math.random().toString(36).slice(2, 8);

  const WEIGHTS = [
    ["snow", "Snow amount"], ["certainty", "Snow certainty"], ["drive", "Short drives"],
    ["cost", "Low cost"], ["terrain", "Size, quality"], ["crowds", "Quiet days"],
  ];
  const REGION_NAMES = { ES: "Spain", AD: "Andorra", FR: "France", alps: "Alps" };
  const NEW_CAR = { mode: "fuel", perKm: 0.12, fuelPrice: 1.55, consumption: 6.5 };

  // ---------- state ----------
  function nextFriday() {
    const d = new Date(); d.setDate(d.getDate() + 7);
    while (d.getDay() !== 5) d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  }
  function defaults() {
    const car = { id: uid(), name: "", driver: null, ...NEW_CAR };
    const me = { id: uid(), name: "Me", place: null, car: car.id };
    car.driver = me.id;
    return {
      friends: [me], cars: [car],
      start: nextFriday(), days: 3,
      weights: { snow: 2, certainty: 3, drive: 3, cost: 2, terrain: 2, crowds: 1 },
      maxDrive: 7,
      regions: { ES: true, AD: true, FR: true, alps: false },
      offers: [], useOffer: {},
    };
  }

  /** Bring older saved plans and share links up to the current shape. */
  function migrate(s) {
    const d = defaults();
    const out = { ...d, ...s, weights: { ...d.weights, ...(s.weights || {}) }, regions: { ...d.regions, ...(s.regions || {}) } };
    out.friends = (s.friends || d.friends).map(f => ({ id: f.id || uid(), name: f.name ?? "", place: f.place ?? null, car: f.car ?? null }));
    if (!Array.isArray(s.cars) || !s.cars.length) {
      // old plans had one global €/km and "people per car": rebuild cars from that
      const perCar = s.perCar || 4;
      out.cars = [];
      out.friends.forEach((f, i) => {
        if (i % perCar === 0) out.cars.push({ id: uid(), name: "", driver: f.id, ...NEW_CAR, mode: s.costPerKm ? "km" : "fuel", perKm: s.costPerKm ?? 0.12 });
        f.car = out.cars[out.cars.length - 1].id;
      });
    }
    out.cars = out.cars.map(c => ({ ...NEW_CAR, ...c }));
    out.offers = Array.isArray(s.offers) ? s.offers : [];
    out.useOffer = s.useOffer && typeof s.useOffer === "object" ? s.useOffer : {};
    out.friends.forEach(f => { if (!out.cars.some(c => c.id === f.car)) f.car = out.cars[0].id; });
    delete out.perCar; delete out.costPerKm;
    return out;
  }

  function loadState() {
    try {
      if (location.hash.startsWith("#plan=")) {
        return migrate(JSON.parse(decodeURIComponent(escape(atob(location.hash.slice(6))))));
      }
    } catch { /* bad link: fall through */ }
    try {
      const saved = JSON.parse(localStorage.getItem("ski:state"));
      if (saved) return migrate(saved);
    } catch { /* ignore */ }
    return defaults();
  }
  const state = loadState();
  const save = () => localStorage.setItem("ski:state", JSON.stringify(state));

  const data = { drive: null, legs: null, forecast: null, history: null };
  let selectedId = null, rows = [], cardTab = "overview";
  const status = { routes: "idle", forecast: "idle", history: "idle" };

  // ---------- network ----------
  async function loadRoutes() {
    const origins = [];
    const seen = new Set();
    for (const f of state.friends) {
      if (!f.place) continue;
      const key = SKI.originKey(f.place);
      if (!seen.has(key)) { seen.add(key); origins.push({ key, lat: f.place.lat, lon: f.place.lon }); }
    }
    if (!origins.length) { data.drive = {}; data.legs = {}; render(); return; }
    status.routes = "loading"; renderStatus();
    try {
      const [drive, legs] = await Promise.all([SKI.getDriveMatrix(origins, SKI.RESORTS), SKI.getLegMatrix(origins)]);
      data.drive = drive; data.legs = legs;
      status.routes = "ok";
    } catch (e) {
      console.error(e);
      status.routes = "error";
    }
    render();
  }
  async function load(kind, fn) {
    status[kind] = "loading"; renderStatus();
    try { data[kind] = await fn(SKI.RESORTS); status[kind] = "ok"; }
    catch (e) { console.error(e); status[kind] = "error"; }
    render();
  }
  const loadForecast = () => load("forecast", SKI.getForecasts);
  const loadHistory = () => load("history", SKI.getHistory);

  function renderStatus() {
    const el = $("#status");
    const names = { routes: "drive times", forecast: "snow forecast", history: "past winters" };
    const loading = Object.keys(names).filter(k => status[k] === "loading").map(k => names[k]);
    const errs = Object.keys(names).filter(k => status[k] === "error").map(k => names[k]);
    el.innerHTML = loading.length ? `Getting ${esc(loading.join(", "))}…` :
      errs.length ? `Couldn't load ${esc(errs.join(", "))}.<button class="btn btn-quiet" id="retry" type="button">Retry</button>` : "";
    $("#retry")?.addEventListener("click", () => {
      if (status.routes === "error") loadRoutes();
      if (status.forecast === "error") loadForecast();
      if (status.history === "error") loadHistory();
    });
  }

  // ---------- friends ----------
  function carOptions(selected) {
    return state.cars.map(c => `<option value="${c.id}" ${c.id === selected ? "selected" : ""}>${esc(SKI.carLabel(c, state.friends))}</option>`).join("")
      + `<option value="__new">New car</option>`;
  }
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
        <button class="btn-remove" type="button" aria-label="Remove ${esc(f.name || "this friend")}" ${state.friends.length === 1 ? 'disabled title="Add someone else first"' : ""}>Remove</button>
        <label class="friend-car">Car <select aria-label="Car for ${esc(f.name || "friend")}">${carOptions(f.car)}</select></label>`;
      const [nameIn, placeIn] = li.querySelectorAll("input");
      const stateEl = li.querySelector(".place-state");
      nameIn.addEventListener("change", () => { f.name = nameIn.value.trim(); save(); renderCars(); renderFriends(); render(); });
      li.querySelector("select").addEventListener("change", e => {
        if (e.target.value === "__new") {
          const car = { id: uid(), name: "", driver: f.id, ...NEW_CAR };
          state.cars.push(car); f.car = car.id;
        } else f.car = e.target.value;
        tidyCars(); save(); renderFriends(); renderCars(); render();
      });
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
      li.querySelector(".btn-remove").addEventListener("click", () => {
        state.friends.splice(i, 1); tidyCars(); save(); renderFriends(); renderCars(); fitMap(); loadRoutes();
      });
      ul.append(li);
    });
  }

  // ---------- cars ----------
  /** Drop empty cars and make sure every car's driver is one of its passengers. */
  function tidyCars() {
    state.cars = state.cars.filter(c => state.friends.some(f => f.car === c.id));
    if (!state.cars.length) {
      const car = { id: uid(), name: "", driver: state.friends[0]?.id ?? null, ...NEW_CAR };
      state.cars.push(car);
      state.friends.forEach(f => (f.car = car.id));
    }
    state.cars.forEach(c => {
      const members = state.friends.filter(f => f.car === c.id);
      if (!members.some(f => f.id === c.driver)) c.driver = members[0]?.id ?? null;
    });
  }

  function renderCars() {
    const box = $("#cars");
    box.innerHTML = "";
    state.cars.forEach(c => {
      const members = state.friends.filter(f => f.car === c.id);
      const el = document.createElement("div");
      el.className = "car";
      const rate = SKI.carRate(c);
      el.innerHTML = `
        <div class="car-head">
          <h3>${esc(SKI.carLabel(c, state.friends))}</h3>
          <span class="seats ${members.length > 5 ? "over" : ""}">${members.length} ${members.length === 1 ? "person" : "people"}</span>
        </div>
        <label class="field">Driver<select data-f="driver">${members.map(f => `<option value="${f.id}" ${f.id === c.driver ? "selected" : ""}>${esc(f.name || "Unnamed friend")}</option>`).join("")}</select></label>
        <p class="car-members">${members.length > 1 ? "Passengers: " + members.filter(f => f.id !== c.driver).map(f => esc(f.name || "Unnamed friend") + (f.place ? ` (${esc(f.place.name)})` : "")).join(", ") : "No passengers yet. Choose this car for a friend above."}</p>
        <div class="seg" role="radiogroup" aria-label="How to cost this car">
          <label><input type="radio" name="mode-${c.id}" value="fuel" ${c.mode === "fuel" ? "checked" : ""}> Fuel price</label>
          <label><input type="radio" name="mode-${c.id}" value="km" ${c.mode === "km" ? "checked" : ""}> Price per km</label>
        </div>
        ${c.mode === "fuel" ? `
          <div class="field-row">
            <label class="field">Fuel, €/L<input type="number" data-f="fuelPrice" min="0" max="5" step="0.01" value="${c.fuelPrice}"></label>
            <label class="field">Uses, L/100 km<input type="number" data-f="consumption" min="1" max="30" step="0.1" value="${c.consumption}"></label>
          </div>
          <p class="hint">That works out to €${rate.toFixed(3)} per km. Tolls aren't included.</p>` : `
          <label class="field">€ per km, fuel and wear<input type="number" data-f="perKm" min="0" max="2" step="0.01" value="${c.perKm}"></label>`}
        <p class="hint">Pickups go in the fastest order for each resort. The car's cost is split evenly between everyone in it.</p>`;
      el.querySelector('[data-f="driver"]').addEventListener("change", e => { c.driver = e.target.value; save(); renderCars(); renderFriends(); render(); });
      el.querySelectorAll('input[type="radio"]').forEach(r => r.addEventListener("change", () => { c.mode = r.value; save(); renderCars(); render(); }));
      el.querySelectorAll('input[type="number"]').forEach(inp => inp.addEventListener("change", () => {
        const v = Number(inp.value);
        if (Number.isFinite(v) && v >= Number(inp.min) && v <= Number(inp.max)) { c[inp.dataset.f] = v; save(); renderCars(); render(); }
        else inp.value = c[inp.dataset.f];
      }));
      box.append(el);
    });
  }

  // ---------- dates ----------
  function renderDates() {
    $("#start").value = state.start;
    $("#days").value = state.days;
    const forecastEnd = SKI.addDays(SKI.todayIso(), SKI.FORECAST_DAYS - 1);
    const end = SKI.addDays(state.start, state.days - 1);
    const hint = $("#forecastHint");
    const range = `${SKI.longDate(state.start)}${state.days > 1 ? " to " + SKI.longDate(end) : ""}. `;
    if (state.start > forecastEnd) {
      const from = SKI.addDays(state.start, -(SKI.FORECAST_DAYS - 1));
      hint.textContent = range + `The live forecast only reaches ${SKI.longDate(forecastEnd)}. For these dates, snow is judged from the last 10 winters and this season so far. Live forecasts start covering your trip on ${SKI.longDate(from)}.`;
    } else if (end > forecastEnd) {
      hint.textContent = range + `The live forecast covers your first ${SKI.daysBetween(state.start, forecastEnd) + 1} day(s). The rest uses past winters.`;
    } else if (state.start < SKI.todayIso()) {
      hint.textContent = range + "These dates are in the past.";
    } else {
      hint.textContent = range + "Your dates are inside the 16-day live forecast.";
    }
  }

  // ---------- controls ----------
  function initControls() {
    $("#quickCities").innerHTML = SKI.QUICK_CITIES.map(c => `<option value="${esc(c[0])}">`).join("");
    $("#addFriend").addEventListener("click", () => {
      // join the last car if it has a seat, otherwise start a new one
      const lastCar = state.cars[state.cars.length - 1];
      const f = { id: uid(), name: "", place: null, car: lastCar.id };
      if (state.friends.filter(x => x.car === lastCar.id).length >= 5) {
        const car = { id: uid(), name: "", driver: f.id, ...NEW_CAR };
        state.cars.push(car); f.car = car.id;
      }
      state.friends.push(f); save(); renderFriends(); renderCars(); render();
      $("#friends li:last-child input").focus();
    });
    $("#addCar").addEventListener("click", () => {
      // a new car needs someone in it: move the last friend who isn't a driver
      const mover = [...state.friends].reverse().find(f => !state.cars.some(c => c.driver === f.id));
      if (!mover) { alert("Every friend is already driving. Add a friend first."); return; }
      const car = { id: uid(), name: "", driver: mover.id, ...NEW_CAR };
      state.cars.push(car); mover.car = car.id;
      tidyCars(); save(); renderFriends(); renderCars(); render();
    });

    const bindNum = (id, key, min, max) => {
      const el = $("#" + id);
      el.value = state[key];
      el.addEventListener("change", () => {
        const v = Number(el.value);
        if (Number.isFinite(v) && v >= min && v <= max) { state[key] = v; save(); renderDates(); render(); } else el.value = state[key];
      });
    };
    bindNum("days", "days", 1, 10);
    bindNum("maxDrive", "maxDrive", 1, 20);
    $("#start").addEventListener("change", e => { if (e.target.value) { state.start = e.target.value; save(); renderDates(); render(); } });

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
    // the map sits in a scrolling column: the wheel scrolls the page, Ctrl + wheel zooms the map
    map = L.map("map", { zoomControl: true, scrollWheelZoom: false }).setView([41.5, 0.5], 6);
    const el = $("#map"), hint = document.createElement("div");
    hint.className = "map-hint"; hint.textContent = "Hold Ctrl and scroll to zoom the map"; hint.hidden = true;
    el.append(hint);
    let hideHint;
    el.addEventListener("wheel", e => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        map.setZoomAround(map.mouseEventToContainerPoint(e), map.getZoom() + (e.deltaY < 0 ? 1 : -1));
        hint.hidden = true;
        return;
      }
      hint.hidden = false; clearTimeout(hideHint); hideHint = setTimeout(() => (hint.hidden = true), 1200);
    }, { passive: false });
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
      const car = state.cars.find(c => c.id === f.car);
      L.marker([f.place.lat, f.place.lon], { icon: L.divIcon({ className: "", html: '<div class="home-pin"></div>', iconSize: [12, 12] }), keyboard: false })
        .bindTooltip(`${esc(f.name || "Friend")} starts in ${esc(f.place.name)}${car ? `, in ${esc(SKI.carLabel(car, state.friends))}` : ""}`).addTo(homeLayer);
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
      m.bindTooltip(`<b>${esc(x.r.name)}</b><br>${dim ? (x.tooFar ? "Too far for one of the cars" : "Likely closed") : `Match ${x.score}/100`}${x.maxH != null ? `<br>Longest car journey ${fmtH(x.maxH)}` : ""}`);
      m.on("click", () => select(x.r.id, false));
      m.addTo(resortLayer);
    });
    SKI.RESORTS.filter(r => !shown.has(r.id)).forEach(r => {
      L.circleMarker([r.lat, r.lon], { radius: 4, color: css("--paper"), weight: 1, fillColor: css("--muted-mark"), fillOpacity: 0.6 })
        .bindTooltip(`${esc(r.name)} (region turned off)`).addTo(resortLayer);
    });
  }

  // ---------- results ----------
  const certaintyWord = x => x.certainty >= 0.8 ? "snow-sure" : x.certainty >= 0.6 ? "usually good snow" : "snow is a gamble";
  function rankRow(x, i) {
    const facts = [];
    if (x.maxH != null) facts.push(`longest drive ${fmtH(x.maxH)}`);
    else if (state.friends.some(f => f.place)) facts.push(status.routes === "error" ? "no route data" : "routing…");
    facts.push(x.cost.liftEstimated ? `about ${eur(x.cost.total)} per person (lift price not published)` : `${eur(x.cost.total)} per person`);
    if (x.fresh != null && x.fresh >= 1 && !rows.meta?.beyondForecast) facts.push(`${Math.round(x.fresh)} cm new snow`);
    facts.push(x.past ? `${certaintyWord(x)} (${x.past.good}/${x.past.n} winters)` : certaintyWord(x));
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
      `<li class="empty">No resort fits within ${state.maxDrive}h for every car. Raise "Longest drive for any car" or turn on more regions.</li>`;
    const det = $("#outOfRange");
    det.hidden = out.length === 0;
    det.querySelector("summary").textContent = `${out.length} more resort${out.length === 1 ? " is" : "s are"} over ${state.maxDrive}h for one of the cars`;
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

  /** Bar path with a rounded data end and a square baseline. */
  const barPath = (x, y, w, base) => {
    const r = Math.min(4, w / 2, base - y);
    return `M${x},${base} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${base} Z`;
  };

  function forecastChart(x) {
    const fc = data.forecast?.[x.r.id];
    if (!fc) return `<p class="source">${status.forecast === "error" ? "Snow forecast unavailable right now." : "Loading forecast…"}</p>`;
    const today = SKI.todayIso();
    const days = fc.days.filter(d => d.date >= SKI.addDays(today, -14)); // last 2 weeks + forecast
    const n = days.length;
    const W = 460, H = 120, top = 14, bottom = 22, gap = 2, base = H - bottom;
    const bw = (W - gap * (n - 1)) / n;
    const maxSnow = Math.max(10, ...days.map(d => d.snow));
    const y = v => base - (v / maxSnow) * (base - top);
    const trip = new Set(SKI.tripDates(state));
    const tripIdx = days.map((d, i) => trip.has(d.date) ? i : -1).filter(i => i >= 0);
    let svg = `<svg class="snow-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Daily snowfall at mid-mountain, past 14 days and next 16 days">`;
    if (tripIdx.length) {
      const x0 = tripIdx[0] * (bw + gap) - gap / 2, x1 = tripIdx[tripIdx.length - 1] * (bw + gap) + bw + gap / 2;
      svg += `<rect class="trip-band" x="${x0}" y="0" width="${x1 - x0}" height="${base}" rx="3"/><text x="${x0 + 4}" y="10">Your trip</text>`;
    }
    svg += `<line class="axis" x1="0" x2="${W}" y1="${base}" y2="${base}"/>`;
    days.forEach((d, i) => {
      const bx = i * (bw + gap);
      if (d.snow > 0.2) svg += `<path class="bar ${d.date < today ? "past" : ""}" d="${barPath(bx, y(d.snow), bw, base)}"/>`;
      if (d.rain > 3 && d.tmax > 2) svg += `<circle class="rain" cx="${bx + bw / 2}" cy="${base - 5}" r="2.5"/>`;
      const dt = new Date(d.date + "T12:00:00Z");
      if (dt.getUTCDay() === 1) svg += `<text x="${bx}" y="${H - 6}">${dt.getUTCDate()}/${dt.getUTCMonth() + 1}</text>`;
      if (d.date === today) svg += `<text x="${bx}" y="${base + 11}" font-weight="700">▲</text>`;
      const tip = `${dayLabel(d.date)}${d.date < today ? " (observed)" : ""}: ${d.snow.toFixed(0)} cm snow${d.rain > 0.5 ? `, ${d.rain.toFixed(0)} mm rain` : ""}, ${Math.round(d.tmin)}° to ${Math.round(d.tmax)}°C, wind up to ${Math.round(d.wind)} km/h, ${WMO(d.code)}`;
      svg += `<rect class="hit" x="${bx - gap / 2}" y="0" width="${bw + gap}" height="${H}" tabindex="0" data-tip="${esc(tip)}"/>`;
    });
    svg += `</svg>`;
    const table = days.map(d => `<tr><td>${dayLabel(d.date)}</td><td class="num">${d.snow.toFixed(1)}</td><td class="num">${d.rain.toFixed(1)}</td><td class="num">${Math.round(d.tmin)}…${Math.round(d.tmax)}</td></tr>`).join("");
    return `${svg}
      <div class="snow-legend"><span><i style="background:var(--seq-2)"></i>Past 14 days</span><span><i style="background:var(--blue)"></i>Forecast</span><span><i style="background:var(--ink-soft);border-radius:50%"></i>Rain likely</span><span>▲ today</span></div>
      <details><summary>Show as table</summary><table class="tbl"><thead><tr><th>Day</th><th class="num">Snow cm</th><th class="num">Rain mm</th><th class="num">°C</th></tr></thead><tbody>${table}</tbody></table></details>
      <p class="source">Open-Meteo forecast at ${Math.round((x.r.base + x.r.top) / 2)} m. Model snow depth now: ${x.depth != null ? x.depth + " cm" : "n/a"}. Snow in the last 60 days: ${x.last60 != null ? Math.round(x.last60) + " cm" : "n/a"}. Models don't count machine-made snow.</p>`;
  }

  function pastWintersChart(x) {
    if (!x.past) {
      return `<p class="source">${status.history === "error" ? "Past-winter data is unavailable right now. Certainty uses the typical snow for the month instead." :
        status.history === "loading" || !data.history ? "Loading the last 10 winters…" : "No past-winter data for these dates."}</p>`;
    }
    const { years, good, n, medianDepth, medianRecent } = x.past;
    const W = 460, H = 130, top = 12, bottom = 26, gap = 6, base = H - bottom;
    const bw = (W - gap * (n - 1)) / n;
    const max = Math.max(SKI.GOOD_DEPTH * 2, ...years.map(y => y.depth));
    const y = v => base - (v / max) * (base - top);
    const tallest = Math.max(...years.map(z => z.depth));
    let svg = `<svg class="snow-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Natural snow depth on these dates in each of the last ${n} winters">`;
    svg += `<line class="axis" x1="0" x2="${W}" y1="${base}" y2="${base}"/>`;
    svg += `<line class="threshold" x1="0" x2="${W}" y1="${y(SKI.GOOD_DEPTH)}" y2="${y(SKI.GOOD_DEPTH)}"/><text x="${W}" y="${y(SKI.GOOD_DEPTH) - 3}" text-anchor="end">${SKI.GOOD_DEPTH} cm, enough to ski</text>`;
    years.forEach((w, i) => {
      const bx = i * (bw + gap);
      if (w.depth > 0.5) svg += `<path class="bar ${w.good ? "" : "weak"}" d="${barPath(bx, y(w.depth), bw, base)}"/>`;
      svg += `<text x="${bx + bw / 2}" y="${H - 10}" text-anchor="middle">${w.winter}</text>`;
      if (i === years.length - 1 || w.depth === tallest || w === x.past.worst) {
        svg += `<text x="${bx + bw / 2}" y="${Math.max(9, y(w.depth) - 3)}" text-anchor="middle">${Math.round(w.depth)}</text>`;
      }
      const tip = `Winter ${w.winter}: about ${Math.round(w.depth)} cm of natural snow on these dates, and ${Math.round(w.recent)} cm of new snow in the 2 weeks before and during them. ${w.good ? "Enough to ski." : "Too thin without snowmaking."}`;
      svg += `<rect class="hit" x="${bx - gap / 2}" y="0" width="${bw + gap}" height="${H}" tabindex="0" data-tip="${esc(tip)}"/>`;
    });
    svg += `</svg>`;
    const table = years.map(w => `<tr><td>${w.winter}</td><td class="num">${Math.round(w.depth)}</td><td class="num">${Math.round(w.recent)}</td><td>${w.good ? "Enough to ski" : "Too thin"}</td></tr>`).join("");
    return `<p class="verdict"><b>${good} of ${n}</b> past winters had a skiable natural base (${SKI.GOOD_DEPTH} cm or more) on these dates. In a typical winter it was about ${Math.round(medianDepth)} cm, with ${Math.round(medianRecent)} cm of new snow in the 2 weeks before. Snowmaking here is ${x.r.snowmaking}, which can cover the bad years.</p>
      ${svg}
      <div class="snow-legend"><span><i style="background:var(--blue)"></i>Enough to ski</span><span><i style="background:var(--seq-2)"></i>Too thin</span><span>Bars show modelled natural snow depth, in cm</span></div>
      <details><summary>Show as table</summary><table class="tbl"><thead><tr><th>Winter</th><th class="num">Depth, cm</th><th class="num">New snow, cm</th><th>Verdict</th></tr></thead><tbody>${table}</tbody></table></details>
      <p class="source">Modelled from ERA5 reanalysis (Open-Meteo archive) at ${Math.round((x.r.base + x.r.top) / 2)} m: snow builds up from cold-day precipitation and melts on warm days. It's coarse, so use it to compare resorts and winters, not as exact depths.</p>`;
  }

  function renderTicket() {
    const x = rows.find(r => r.r.id === selectedId) || rows.find(r => !r.tooFar) || rows[0];
    const t = $("#ticket");
    if (!x) { t.innerHTML = ""; return; }
    selectedId = x.r.id;
    const r = x.r;
    const nights = Math.max(0, state.days - 1);
    const meta = rows.meta;

    const carRows = x.cars.map(c => `<tr><td>${esc(c.label)}</td><td>${esc(c.ready ? c.pickupOrder.join(", then ") : "–")}</td>
      <td class="num">${c.ready ? fmtH(c.hours) : "–"}</td><td class="num">${c.ready ? Math.round(c.km) + " km" : "–"}</td>
      <td class="num">${c.ready ? eur(c.cost) : "–"}</td></tr>`).join("");
    const personRows = x.drives.map(d => `<tr><td>${esc(d.name)}${d.driver ? " (driving)" : ""}</td><td>${esc(d.car)}</td>
      <td class="num">${d.hours != null ? fmtH(d.hours) : "–"}</td><td class="num">${d.fuel != null ? eur(d.fuel) : "–"}</td></tr>`).join("");
    const parts = WEIGHTS.map(([k, label]) => {
      const v = Math.round(x.parts[k] * 100), off = state.weights[k] === 0;
      return `<div class="part ${off ? "off" : ""}"><span>${label}</span><span class="track"><span class="fill" style="width:${v}%"></span></span><span class="val">${v}</span></div>`;
    }).join("");
    const warn = [];
    if (!x.open) warn.push("This resort is usually closed in that month.");
    if (x.tooFar) warn.push(`One car would drive more than your ${state.maxDrive}h limit.`);

    const forecastIntro = meta.beyondForecast
      ? `<p class="beyond">Your trip starts ${SKI.daysBetween(meta.forecastEnd, state.start)} days after the forecast ends, so this chart can't show your dates yet. It shows the latest forecast and recent snow, which is building the base you'll ski on. Live forecasts reach your first day on ${SKI.longDate(meta.forecastFrom)}.</p>`
      : "";

    const tabs = {
      overview: ["Overview", () => `
        ${slopesBlock(r)}
        <p class="notes">${esc(r.notes)}</p>
        ${warn.map(w => `<p class="warn-line">${esc(w)}</p>`).join("")}
        <h3>Why it scores ${x.score}</h3>
        <div class="parts">${parts}</div>
        <p class="source">${ratingSource(r)}</p>`],
      snow: ["Snow", () => `
        <h3>How reliable is the snow on these dates?</h3>
        ${pastWintersChart(x)}
        <h3>${meta.beyondForecast ? "Latest forecast" : "Snow around your dates"}</h3>
        ${forecastIntro}
        ${forecastChart(x)}`],
      crowds: ["Dates & crowds", () => `
        <h3>Busy days around your trip</h3>
        ${calendarHtml(x)}
        <h3>Your days</h3>
        ${busyBlock(x)}`],
      trip: ["Trip & cost", () => `
        <h3>Cost per person</h3>
        ${costTable(x)}
        <p class="source ${r.price.verified ? "" : "price-flag"}">${r.price.verified ? `Official ${esc(r.price.season)} price.` : r.pass == null ? "No published price found." : `Not confirmed by the resort: ${esc(r.price.season)} figure from another source.`} ${esc(r.price.note || "")} <a href="${esc(r.price.src)}" target="_blank" rel="noopener">Price source</a>. Tolls aren't included.</p>
        <h3>Where to stay</h3>
        ${offersBlock(x)}
        <h3>Getting there</h3>
        ${x.cars.length ? `<table class="tbl"><thead><tr><th>Car</th><th>Route</th><th class="num">At the wheel</th><th class="num">One way</th><th class="num">Car cost, return</th></tr></thead><tbody>${carRows}</tbody></table>
        <table class="tbl tbl-gap"><thead><tr><th>Who</th><th>Car</th><th class="num">Time in car</th><th class="num">Their share</th></tr></thead><tbody>${personRows}</tbody></table>
        <p class="source">Every leg is routed by OSRM on OpenStreetMap roads, from the driver's home through each pickup in the fastest order. Times assume no traffic and clear roads.${r.routeLat ? " Routes end at the train station in Queralbs." : ""}</p>` : `<p class="source">Add home towns to see real drive times.</p>`}`],
    };
    if (!tabs[cardTab]) cardTab = "overview";
    const keyFacts = [
      `<li><b>${eur(x.cost.total)}</b>per person</li>`,
      `<li><b>${x.past ? `${x.past.good}/${x.past.n}` : "–"}</b>winters with good snow</li>`,
      `<li><b>${x.routesReady ? fmtH(x.maxH) : "–"}</b>longest drive</li>`,
      `<li><b>${busyWord(Math.max(...x.crowdDays.map(d => d.level)))}</b>busiest day</li>`,
    ].join("");

    t.innerHTML = `
      <div class="stub"><span class="big">${x.score}</span><span class="of">of 100</span><span class="flag">${REGION_NAMES[SKI.regionGroup(r)]}</span></div>
      <div class="ticket-body">
        <header class="ticket-head">
          <h2>${esc(r.name)}</h2>
          <p class="where">${esc(r.area)}</p>
          <ul class="specs">
            <li><b>${r.km}</b>km of slopes</li><li><b>${r.lifts}</b>lifts</li>
            <li><b>${(r.elevation || [r.base, r.top]).join("–")}</b>m</li><li><b>${r.rating.toFixed(1)}</b>of 5, rating</li>
          </ul>
          <ul class="specs key-facts">${keyFacts}</ul>
          <div class="tabs" role="tablist" aria-label="About ${esc(r.name)}">
            ${Object.entries(tabs).map(([k, [label]]) => `<button type="button" role="tab" id="tab-${k}" aria-controls="tabpanel" aria-selected="${k === cardTab}" tabindex="${k === cardTab ? 0 : -1}" data-tab="${k}">${label}</button>`).join("")}
          </div>
        </header>
        <div class="tabpanel" id="tabpanel" role="tabpanel" aria-labelledby="tab-${cardTab}">${tabs[cardTab][1]()}</div>
      </div>`;
    const tabButtons = [...t.querySelectorAll('[role="tab"]')];
    tabButtons.forEach((btn, i) => {
      btn.addEventListener("click", () => { cardTab = btn.dataset.tab; renderTicket(); $(`#tab-${cardTab}`).focus(); $(".ticket-col").scrollTop = 0; });
      btn.addEventListener("keydown", e => {
        const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (!step) return;
        e.preventDefault();
        tabButtons[(i + step + tabButtons.length) % tabButtons.length].click();
      });
    });
    t.querySelectorAll(".cal .day").forEach(b => b.addEventListener("click", () => {
      state.start = b.dataset.date; save(); renderDates(); render();
    }));
    bindOffers(x);
  }

  function ratingSource(r) {
    return r.external
      ? `Rating blends Skiresort.info (${r.external.parts
          ? `rated by area and weighted by km of pistes: ${r.external.parts.map(p => `<a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.name)}</a> ${p.stars} (${p.km} km, ${p.kind === "test" ? "on-site test" : "facts only"})`).join(", ")}, so ${r.external.stars.toFixed(2)}`
          : `<a href="${esc(r.external.url)}" target="_blank" rel="noopener">${r.external.stars}</a> of 5, ${r.external.kind === "test" ? "from an on-site test" : "from facts only, no on-site test"}`}; same scale for every resort worldwide) with our own ${r.quality}, weighted ${Math.round(r.external.weight * 100)} to ${Math.round((1 - r.external.weight) * 100)}.${r.external.note ? " " + esc(r.external.note) : ""}`
      : `Our own rating; Skiresort.info has no score for this resort.`;
  }

  // ---------- slopes by difficulty ----------
  function slopesBlock(r) {
    const sl = r.slopes;
    if (!sl) return "";
    const total = sl.easy + sl.intermediate + sl.difficult;
    const split = sl.green != null;
    const pct = v => Math.round((100 * v) / total);
    const levels = split
      ? [["green", sl.green, "Green"], ["blue", sl.blue, "Blue"], ["red", sl.intermediate, "Red"], ["black", sl.difficult, "Black"]]
      : [["easy", sl.easy, "Easy (green and blue)"], ["red", sl.intermediate, "Red"], ["black", sl.difficult, "Black"]];
    const bar = levels.filter(([, v]) => v > 0).map(([k, v, label]) => `<span class="seg-${k}" style="flex:${v}" data-tip="${esc(`${label}: ${v} km`)}"></span>`).join("");
    const legend = levels.map(([k, v, label]) => `<span><i class="sw sw-${k}"></i>${label} ${v} km (${pct(v)}%)</span>`).join("");
    const cols = split ? ["green", "blue", "intermediate", "difficult"] : ["easy", "intermediate", "difficult"];
    const heads = split ? ["Green", "Blue", "Red", "Black"] : ["Green + blue", "Red", "Black"];
    const byArea = r.factParts && r.factParts.length > 1
      ? `<details><summary>By area</summary><table class="tbl"><thead><tr><th>Area</th>${heads.map(h => `<th class="num">${h}</th>`).join("")}</tr></thead><tbody>${r.factParts.map(p => `<tr><td><a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.name)}</a></td>${cols.map(c => `<td class="num">${p[c]} km</td>`).join("")}</tr>`).join("")}</tbody></table></details>` : "";
    return `<div class="slopes" role="img" aria-label="${esc(levels.map(([, v, label]) => `${label} ${v} km`).join(", "))}">
        <div class="slope-bar">${bar}</div>
        <div class="slope-legend">${legend}${sl.routes ? `<span>Plus ${sl.routes} km of ski routes (marked, not groomed)</span>` : ""}</div>
      </div>
      ${byArea}
      <details class="explain"><summary>How the colours are counted</summary><p class="source">Km, lifts and altitudes come from <a href="${esc(r.factParts?.[0]?.url || "https://www.skiresort.com")}" target="_blank" rel="noopener">Skiresort.info</a>, which only says "easy" for green and blue together. ${split ? `We split that into green and blue using the ratio of the runs mapped in <a href="https://openskimap.org" target="_blank" rel="noopener">OpenStreetMap</a> (via OpenSkiMap), so the green/blue split is approximate and only as complete as the map.` : ""} Red and black are Skiresort.info's intermediate and difficult. In Austria, Switzerland and Italy there are no green runs, so their blue covers both.</p></details>`;
  }

  // ---------- crowds ----------
  const busyWord = l => l >= 0.8 ? "Very busy" : l >= 0.55 ? "Busy" : l >= 0.3 ? "Some crowds" : "Quiet";
  function catchmentText(r) {
    return (SKI.CATCHMENT[r.id] || []).map(([c, w]) => `${SKI.REGION_NAMES[c] || c}${w >= 1 ? " (main)" : ""}`).join(", ");
  }
  function busyBlock(x) {
    const rowsHtml = x.crowdDays.map(d => `<tr><td>${dayLabel(d.date)}</td><td><span class="busy-dot lvl-${busyLevel(d.level)}"></span>${busyWord(d.level)}</td><td>${esc(d.reasons.map(r => r.label).join("; ") || "Normal weekday")}</td></tr>`).join("");
    return `<table class="tbl"><thead><tr><th>Day</th><th>Expect</th><th>Why</th></tr></thead><tbody>${rowsHtml}</tbody></table>
      <p class="source">Holiday dates are official: public holidays from OpenHolidays and the BOE, school holidays from OpenHolidays (France, Andorra) and each Spanish region's school calendar (Asturias and Cantabria haven't published theirs). How much each holiday fills ${esc(x.r.name)} is our estimate. We count holidays in: ${esc(catchmentText(x.r))}.</p>`;
  }
  const busyLevel = l => l >= 0.8 ? 3 : l >= 0.55 ? 2 : l >= 0.3 ? 1 : 0;

  function calendarHtml(x) {
    const r = x.r;
    let first = SKI.addDays(state.start, -7);
    while (new Date(first + "T12:00:00Z").getUTCDay() !== 1) first = SKI.addDays(first, -1);
    const trip = new Set(SKI.tripDates(state));
    const today = SKI.todayIso();
    let cells = "";
    for (let i = 0; i < 42; i++) {
      const d = SKI.addDays(first, i);
      const c = SKI.crowdDay(r, d);
      const dt = new Date(d + "T12:00:00Z");
      const tip = `${dayLabel(d)}: ${busyWord(c.level)}${c.reasons.length ? ". " + c.reasons.map(x => x.label).join("; ") : ""}`;
      cells += `<button type="button" class="day lvl-${busyLevel(c.level)} ${trip.has(d) ? "in-trip" : ""} ${d < today ? "past" : ""}" data-date="${d}" data-tip="${esc(tip)}" aria-label="${esc(tip)}">${dt.getUTCDate() === 1 || i === 0 ? dt.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" }) + " " : ""}${dt.getUTCDate()}</button>`;
    }
    return `<div class="busy-cal">
      <div class="cal-head" aria-hidden="true"><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span></div>
      <div class="cal">${cells}</div>
      <div class="cal-legend"><span><i class="lvl-0"></i>Quiet</span><span><i class="lvl-1"></i>Some crowds</span><span><i class="lvl-2"></i>Busy</span><span><i class="lvl-3"></i>Very busy</span><span><i class="in-trip-key"></i>Your trip</span></div>
      <p class="hint">Click a day to start your trip there. Hover for the holidays behind it.</p></div>`;
  }

  // ---------- where to stay ----------
  const offerText = o => {
    const where = o.town ? ` in ${o.town}` : "";
    const price = `€${o.price} ${o.basis === "whole" ? `for the whole place (sleeps ${o.sleeps})` : "per person"}`;
    return o.kind === "pack"
      ? `Pack${where}: ${o.nights} night${o.nights === 1 ? "" : "s"} + ${o.skiDays} day${o.skiDays === 1 ? "" : "s"} of lift pass, ${price}`
      : `Place to stay${where}: ${o.nights} night${o.nights === 1 ? "" : "s"}, ${price}`;
  };
  function offersBlock(x) {
    const priced = x.cost.offers;
    const groupSize = state.friends.length;
    const nights = Math.max(0, state.days - 1);
    const list = priced.length ? `<div class="offers" role="radiogroup" aria-label="Which stay to use for costs">
        ${priced.map(p => `<div class="offer">
          <label><input type="radio" name="use-${x.r.id}" value="${p.o.id}" ${x.cost.offer?.id === p.o.id ? "checked" : ""}>
            <span><b>${esc(offerText(p.o))}</b>${p.o.note ? `<br><span class="hint">${esc(p.o.note)}</span>` : ""}<br>
            <span class="hint">For your ${state.days}-day trip: about ${eur(p.total)} per person for lift and lodging${p.c.extraDays ? `, including ${p.c.extraDays} extra lift day${p.c.extraDays > 1 ? "s" : ""}` : ""}${p.c.extraNights ? `, and ${p.c.extraNights} extra night${p.c.extraNights > 1 ? "s" : ""} at our estimate` : ""}.</span></span></label>
          <span class="offer-actions">${p.o.url ? `<a href="${esc(p.o.url)}" target="_blank" rel="noopener">Open</a>` : ""}<button type="button" class="btn-remove" data-del="${p.o.id}">Delete</button></span>
        </div>`).join("")}
        <div class="offer"><label><input type="radio" name="use-${x.r.id}" value="none" ${!x.cost.offer ? "checked" : ""}> <span>Use our estimate instead (€${x.r.lodging} per person per night in a shared apartment)</span></label></div>
      </div>` : `<p class="hint">No places added yet. Costs use our estimate of €${x.r.lodging} per person per night in a shared apartment.</p>`;
    return `${list}
      <details class="add-offer"${priced.length ? "" : " open"}><summary>Add a place or pack you found</summary>
        <form class="offer-form">
          <div class="field-row">
            <label class="field">What is it<select name="kind"><option value="stay">Accommodation only</option><option value="pack">Accommodation + lift pass</option></select></label>
            <label class="field">Town<input name="town" placeholder="e.g. Vielha"></label>
          </div>
          <div class="field-row">
            <label class="field">Price, €<input name="price" type="number" min="0" step="1" required></label>
            <label class="field">The price is for<select name="basis"><option value="whole">The whole place</option><option value="person">One person</option></select></label>
          </div>
          <div class="field-row">
            <label class="field" data-show="whole">Sleeps<input name="sleeps" type="number" min="1" max="30" value="${groupSize}"></label>
            <label class="field">Nights<input name="nights" type="number" min="0" max="30" value="${nights}"></label>
          </div>
          <label class="field" data-show="pack" hidden>Lift-pass days included<input name="skiDays" type="number" min="0" max="30" value="${state.days}"></label>
          <label class="field">Link (optional)<input name="url" type="url" placeholder="https://"></label>
          <label class="field">Note (optional)<input name="note" placeholder="e.g. free cancellation until 10 Jan"></label>
          <button class="btn" type="submit">Add to ${esc(x.r.name)}</button>
        </form>
      </details>`;
  }
  function bindOffers(x) {
    const t = $("#ticket");
    t.querySelectorAll(`input[name="use-${x.r.id}"]`).forEach(rb => rb.addEventListener("change", () => {
      state.useOffer[x.r.id] = rb.value; save(); render();
    }));
    t.querySelectorAll("[data-del]").forEach(b => b.addEventListener("click", () => {
      state.offers = state.offers.filter(o => o.id !== b.dataset.del);
      if (state.useOffer[x.r.id] === b.dataset.del) delete state.useOffer[x.r.id];
      save(); render();
    }));
    const form = t.querySelector(".offer-form");
    if (!form) return;
    const sync = () => {
      form.querySelector('[data-show="whole"]').hidden = form.basis.value !== "whole";
      form.querySelector('[data-show="pack"]').hidden = form.kind.value !== "pack";
    };
    form.kind.addEventListener("change", sync); form.basis.addEventListener("change", sync); sync();
    form.addEventListener("submit", e => {
      e.preventDefault();
      const num = n => Number(form[n].value);
      const o = {
        id: uid(), resortId: x.r.id, kind: form.kind.value, town: form.town.value.trim(),
        price: num("price"), basis: form.basis.value, sleeps: Math.max(1, num("sleeps") || state.friends.length),
        nights: num("nights"), skiDays: form.kind.value === "pack" ? num("skiDays") : 0,
        url: /^https?:\/\//.test(form.url.value.trim()) ? form.url.value.trim() : "", note: form.note.value.trim(),
      };
      if (!(o.price > 0)) { form.price.focus(); return; }
      state.offers.push(o); state.useOffer[x.r.id] = o.id; save(); render();
    });
  }
  function costTable(x) {
    const r = x.r, c = x.cost, nights = Math.max(0, state.days - 1);
    const passLabel = c.liftEstimated ? `about ${eur(c.dayPass)} a day, a stand-in: this resort hasn't published a price`
      : `${(r.pass % 1 ? r.pass.toFixed(2).replace(".", ",") : r.pass) + " €"} a day${{ online: " online", window: " at the ticket office", from: " (from, varies by date)", high: " (high season)", train: " incl. rack railway" }[r.price.kind] || ""}`;
    const lines = [];
    if (c.offer?.kind === "pack") {
      lines.push([offerText(c.offer), c.pack]);
      if (c.extraDays) lines.push([`${c.extraDays} more lift day${c.extraDays > 1 ? "s" : ""} at ${passLabel}`, c.lift]);
      if (c.extraNights) lines.push([`${c.extraNights} more night${c.extraNights > 1 ? "s" : ""} at our estimate of ${eur(r.lodging)}`, c.lodging]);
    } else {
      lines.push([`Lift pass, ${state.days} day${state.days > 1 ? "s" : ""} at ${passLabel}`, c.lift]);
      lines.push([c.offer ? `Lodging: ${offerText(c.offer)}, so ${eur(c.perNight)} per person per night` : `Lodging, ${nights} night${nights === 1 ? "" : "s"} at our estimate of ${eur(r.lodging)} in a shared apartment`, c.lodging]);
    }
    lines.push(["Car, group average", x.routesReady ? c.travel : null]);
    return `<table class="tbl"><tbody>${lines.map(([l, v]) => `<tr><td>${esc(l)}</td><td class="num">${v == null ? "–" : eur(v)}</td></tr>`).join("")}</tbody>
      <tfoot><tr><td>Total, about</td><td class="num">${eur(c.total)}</td></tr></tfoot></table>`;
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
    if (window.innerWidth < 1200) $("#ticket").scrollIntoView({ behavior: "smooth", block: "start" });
    else $(".ticket-col").scrollTop = 0;
  }
  document.addEventListener("click", e => {
    const el = e.target.closest("[data-id]");
    if (el && (el.classList.contains("rank-row") || el.closest(".advisor"))) select(el.dataset.id);
  });
  document.addEventListener("keydown", e => {
    if ((e.key === "Enter" || e.key === " ") && e.target.classList?.contains("rank-row")) { e.preventDefault(); select(e.target.dataset.id); }
  });

  function renderTripLine() {
    const n = state.friends.length, c = state.cars.length;
    const end = SKI.addDays(state.start, state.days - 1);
    $("#tripLine").textContent = `${state.days} ski day${state.days > 1 ? "s" : ""}, ${dayLabel(state.start)}${state.days > 1 ? " to " + dayLabel(end) : ""}, ${n} ${n === 1 ? "person" : "people"} in ${c} car${c === 1 ? "" : "s"}`;
  }

  // one-line summaries shown next to each settings heading, useful when the section is folded
  function renderSummaries() {
    const n = state.friends.length, c = state.cars.length, located = state.friends.filter(f => f.place).length;
    $("#sumWho").textContent = `${n} ${n === 1 ? "person" : "people"}, ${c} car${c === 1 ? "" : "s"}${located < n ? `, ${n - located} without a town` : ""}`;
    $("#sumWhen").textContent = `${dayLabel(state.start)}, ${state.days} day${state.days > 1 ? "s" : ""}`;
    const top = WEIGHTS.filter(([k]) => state.weights[k] > 0).sort((a, b) => state.weights[b[0]] - state.weights[a[0]]);
    const best = top.filter(([k]) => state.weights[k] === state.weights[top[0]?.[0]]).map(([, l]) => l.toLowerCase());
    $("#sumPrefs").textContent = best.length ? `${best.slice(0, 2).join(" and ")}${best.length > 2 ? " and more" : ""} first, ${state.maxDrive}h max` : "nothing weighted";
  }
  const openPanels = JSON.parse(localStorage.getItem("ski:panels") || "{}");
  document.querySelectorAll("details[data-panel]").forEach(d => {
    if (d.dataset.panel in openPanels) d.open = openPanels[d.dataset.panel];
    d.addEventListener("toggle", () => { openPanels[d.dataset.panel] = d.open; localStorage.setItem("ski:panels", JSON.stringify(openPanels)); });
  });

  function render() {
    rows = SKI.evaluate(state, data);
    renderStatus(); renderTripLine(); renderAdvisor(); renderRanking(); renderTicket(); renderMap(); renderSummaries();
  }

  // ---------- boot ----------
  tidyCars();
  initControls();
  initMap();
  renderFriends();
  renderCars();
  renderDates();
  render();
  loadForecast();
  loadHistory();
  loadRoutes().then(fitMap);
  if (location.hash.startsWith("#plan=")) { save(); history.replaceState(null, "", location.pathname); }
})();
