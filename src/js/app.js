// UI: state, persistence, map, ranking, advisor and the resort "ticket".
var SKI = window.SKI = window.SKI || {};
// async only so a compressed share link can be unpacked before the plan is read
(async function () {
  const $ = sel => document.querySelector(sel);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmtH = SKI.fmtH, eur = SKI.eur, t = SKI.t;
  const eur2 = n => SKI.eurExact(Math.round(n * 100) / 100);
  const uid = () => Math.random().toString(36).slice(2, 8);

  const WEIGHTS = ["snow", "certainty", "drive", "cost", "terrain", "crowds"].map(k => [k, t("w_" + k)]);
  const groupName = g => t("g" + g);
  const dateFmt = (iso, opts) => new Date(iso + "T12:00:00Z").toLocaleDateString(SKI.LOCALE, { ...opts, timeZone: "UTC" });

  // ---------- small visual vocabulary: icons, flags, logos, status badges ----------
  const ICONS = {
    users: '<path d="M16 20v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 18.5V20"/><circle cx="10" cy="8" r="3.5"/><path d="M20 20v-1.5a3.5 3.5 0 0 0-2.5-3.3M15.5 4.7a3.5 3.5 0 0 1 0 6.6"/>',
    car: '<path d="M4 16.5V12l2-4.6A2 2 0 0 1 7.8 6h8.4a2 2 0 0 1 1.8 1.4L20 12v4.5M4 12h16"/><circle cx="7.5" cy="16.5" r="1.8"/><circle cx="16.5" cy="16.5" r="1.8"/>',
    calendar: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/>',
    sliders: '<path d="M5 20v-6M5 10V4M12 20v-8M12 8V4M19 20v-4M19 12V4M3 14h4M10 8h4M17 16h4"/>',
    book: '<path d="M5 19V5.5A1.5 1.5 0 0 1 6.5 4H19v13H6.5A1.5 1.5 0 0 0 5 18.5 1.5 1.5 0 0 0 6.5 20H19"/>',
    snow: '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.5 12 6l2.5-1.5M9.5 19.5 12 18l2.5 1.5"/>',
    ticket: '<path d="M3 8V6h18v2a2.5 2.5 0 0 0 0 5v5H3v-5a2.5 2.5 0 0 0 0-5Z"/><path d="M14 6v12" stroke-dasharray="2 2"/>',
    layers: '<path d="M12 3 3 8l9 5 9-5Z"/><path d="m3 12.5 9 5 9-5M3 17l9 5 9-5"/>',
    powder: '<path d="M7 15a4 4 0 0 1-.6-7.95A5.5 5.5 0 0 1 17 8.5a3.5 3.5 0 0 1 .5 6.5"/><path d="M9 19h.01M12 21h.01M15 19h.01M12 17h.01"/>',
    bed: '<path d="M3 19V6M3 15h18v4M21 15v-2.5A3.5 3.5 0 0 0 17.5 9H11v6"/><circle cx="7" cy="11.5" r="2"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
    tunnel: '<path d="M3 20V11a9 9 0 0 1 18 0v9M3 20h18"/><path d="M7.5 20v-8a4.5 4.5 0 0 1 9 0v8"/>',
    booth: '<path d="M4 20V7h6v13M3 20h8M5.5 10h3"/><path d="M10 12h11" stroke-width="2.4"/><path d="M13 12v.01M16.5 12v.01M20 12v.01"/>',
    road: '<path d="M8.5 3 5 21M15.5 3 19 21M12 4v2.5M12 10.5v3M12 17.5V20"/>',
    map: '<path d="M9 4 3 6.5v13.5l6-2.5 6 2.5 6-2.5V4l-6 2.5Z"/><path d="M9 4v13.5M15 6.5V20"/>',
    out: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    pin: '<path d="M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/>',
    walk: '<circle cx="13" cy="4.5" r="1.8"/><path d="m9 21 2.5-6.5L14 17v4M8 12l2.5-4.5 3.5 1 2.5 3.5M11.5 14.5 10.5 9"/>',
    people: '<circle cx="7" cy="8" r="2.5"/><circle cx="17" cy="8" r="2.5"/><circle cx="12" cy="7" r="2.5"/><path d="M3 19v-1a4 4 0 0 1 4-4M21 19v-1a4 4 0 0 0-4-4M7 19v-1.5a5 5 0 0 1 10 0V19"/>',
  };
  const icon = (name, label) => `<svg class="ico" viewBox="0 0 24 24" ${label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true"'}>${ICONS[name]}</svg>`;
  // simplified flags: stripes only (Andorra's coat of arms is suggested by a small shield)
  const FLAGS = {
    ES: '<rect width="18" height="12" fill="#c60b1e"/><rect y="3" width="18" height="6" fill="#ffc400"/>',
    FR: '<rect width="6" height="12" fill="#0055a4"/><rect x="6" width="6" height="12" fill="#fff"/><rect x="12" width="6" height="12" fill="#ef4135"/>',
    AD: '<rect width="6" height="12" fill="#10069f"/><rect x="6" width="6" height="12" fill="#fedd00"/><rect x="12" width="6" height="12" fill="#d50032"/><path d="M7.6 4h2.8v2.6c0 1-.7 1.6-1.4 1.9-.7-.3-1.4-.9-1.4-1.9Z" fill="#c7a336"/>',
  };
  const flag = c => FLAGS[c] ? `<svg class="flag" viewBox="0 0 18 12" role="img" aria-label="${esc(SKI.REGION_NAMES[c] || c)}">${FLAGS[c]}</svg>` : "";
  const logo = r => (SKI.LOGOS || []).includes(r.id) ? `<img class="logo" src="img/logos/${r.id}.png" alt="" width="20" height="20" loading="lazy">` : `<span class="logo logo-none" aria-hidden="true"></span>`;
  // status badges always carry their word, so colour is never the only signal
  const snowLevel = x => x.certainty >= 0.8 ? "good" : x.certainty >= 0.6 ? "fair" : "poor";
  const NEW_CAR = { mode: "fuel", perKm: 0.12, fuelPrice: 1.55, consumption: 6.5 };

  // ---------- state ----------
  function nextFriday() {
    const d = new Date(); d.setDate(d.getDate() + 7);
    while (d.getDay() !== 5) d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  }
  function defaults() {
    const car = { id: uid(), name: "", driver: null, ...NEW_CAR };
    const me = { id: uid(), name: t("me"), place: null, car: car.id };
    car.driver = me.id;
    return {
      friends: [me], cars: [car],
      start: nextFriday(), days: 3, nights: 3,
      weights: { snow: 2, certainty: 3, drive: 3, cost: 2, terrain: 2, crowds: 1 },
      maxDrive: 7,
      regions: { ES: true, AD: true, FR: true, alps: false },
      offers: [], useOffer: {}, useBase: {},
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
    // plans from before the nights field: one night per ski day
    if (!Number.isFinite(s.nights)) out.nights = out.days;
    out.offers = Array.isArray(s.offers) ? s.offers : [];
    out.useOffer = s.useOffer && typeof s.useOffer === "object" ? s.useOffer : {};
    out.useBase = s.useBase && typeof s.useBase === "object" ? s.useBase : {};
    // stays located before resorts had several ways in: find them again, to route them to the nearest one
    out.offers.forEach(o => { if (o.where && !o.where.bases) delete o.where; });
    out.friends.forEach(f => { if (!out.cars.some(c => c.id === f.car)) f.car = out.cars[0].id; });
    delete out.perCar; delete out.costPerKm;
    return out;
  }

  // ---------- trips: several plans kept in this browser ----------
  // ski:trips lists them ({ id, name, updated, start, days, n }); each plan sits under ski:trip:<id>. The open one
  // is remembered per tab (sessionStorage), and in localStorage as the one a new tab opens.
  const TRIPS = "ski:trips", CURRENT = "ski:currentTrip", UNDO = "ski:undoTrip", tripKey = id => "ski:trip:" + id;
  const tripId = () => Math.random().toString(36).slice(2, 12);
  const readJson = (store, k) => { try { return JSON.parse(store.getItem(k)); } catch { return null; } };
  const tripList = () => { const l = readJson(localStorage, TRIPS); return Array.isArray(l) ? l : []; };
  const writeTrips = list => localStorage.setItem(TRIPS, JSON.stringify(list));
  /** Save a plan under its id and refresh its entry in the list (added if missing). */
  function storeTrip(id, plan, meta = {}) {
    localStorage.setItem(tripKey(id), JSON.stringify(plan));
    const list = tripList(), i = list.findIndex(x => x.id === id);
    const entry = { id, name: "", ...list[i], ...meta, start: plan.start, days: plan.days, n: plan.friends?.length || 0 };
    if (!entry.updated) entry.updated = Date.now();
    if (i < 0) list.push(entry); else list[i] = entry;
    writeTrips(list);
    return entry;
  }
  const openTrip = id => { sessionStorage.setItem(CURRENT, id); localStorage.setItem(CURRENT, id); };
  const shortDay = iso => dateFmt(iso, { day: "numeric", month: "short" });
  /** A trip's name, or its dates when it has none. */
  const tripLabel = m => m.name || (m.start ? (m.days > 1 ? t("range", { a: shortDay(m.start), b: shortDay(SKI.addDays(m.start, m.days - 1)) }) : shortDay(m.start)) : t("untitledTrip"));

  // before there were several trips: the one saved plan becomes the first
  if (!localStorage.getItem(TRIPS)) {
    const old = readJson(localStorage, "ski:state");
    writeTrips([]);
    if (old) { const id = tripId(); storeTrip(id, old); localStorage.setItem(CURRENT, id); }
    localStorage.removeItem("ski:state");
  }

  // ---------- share links ----------
  // #z=<deflate-raw, base64url> since links were compressed (a plan with stays is a third of the size or less);
  // #plan=<base64 JSON> before that, still read. Both carry the plan plus _trip (none on links from before trips).
  const isLink = h => /^#(z|plan)=/.test(h);
  const squeeze = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
  const toB64url = bytes => {
    let bin = "";
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  };
  const fromB64url = str => Uint8Array.from(atob(str.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
  async function encodeLink(obj) {
    const json = JSON.stringify(obj);
    if (typeof CompressionStream === "function") {
      try { return "#z=" + toB64url(await squeeze(new TextEncoder().encode(json), new CompressionStream("deflate-raw"))); }
      catch { /* fall back to the plain form */ }
    }
    return "#plan=" + btoa(unescape(encodeURIComponent(json)));
  }
  async function decodeLink(hash) {
    if (hash.startsWith("#z=")) return JSON.parse(new TextDecoder().decode(await squeeze(fromB64url(hash.slice(3)), new DecompressionStream("deflate-raw"))));
    if (hash.startsWith("#plan=")) return JSON.parse(decodeURIComponent(escape(atob(hash.slice(6)))));
    return null;
  }
  // the plan and which trip it is (links from before trips carry no _trip, so they're always new)
  let linkIn = null;
  try { linkIn = await decodeLink(location.hash); } catch { /* bad link: ignore */ }
  let currentId = null;
  let linkNote = null; // what to say about the link once the page is up
  let blankAt = 0; // set when nothing was left to open, so a fresh trip was made

  function loadState() {
    if (linkIn && typeof linkIn === "object") {
      const { _trip: meta = {}, ...plan } = linkIn;
      const mine = meta.id && tripList().find(x => x.id === meta.id);
      if (!mine) {
        const id = meta.id || tripId();
        const entry = storeTrip(id, migrate(plan), { name: meta.name || "", updated: meta.updated || Date.now() });
        openTrip(id);
        linkNote = { kind: "added", entry };
      } else {
        openTrip(mine.id);
        const age = (meta.updated || 0) - mine.updated;
        linkNote = { kind: age > 0 ? "newer" : age < 0 ? "older" : "same", mine, plan, meta };
      }
    }
    const list = tripList();
    let id = sessionStorage.getItem(CURRENT) || localStorage.getItem(CURRENT);
    if (!list.some(x => x.id === id)) id = [...list].sort((a, b) => b.updated - a.updated)[0]?.id || tripId();
    let plan = readJson(localStorage, tripKey(id));
    if (!plan || typeof plan !== "object") { plan = defaults(); blankAt = storeTrip(id, plan).updated; }
    openTrip(id);
    currentId = id;
    return migrate(plan);
  }
  const state = loadState();
  // currentId is cleared while a deleted trip's page reloads, so nothing late writes it back
  const save = () => { if (currentId) storeTrip(currentId, state, { updated: Date.now() }); };

  const data = { drive: null, legs: null, forecast: null, history: null, tolls: SKI.cachedTolls };
  let selectedId = null, rows = [], cardTab = "overview";
  const status = { routes: "idle", forecast: "idle", history: "idle", tolls: "idle" };
  const tollProgress = { done: 0, of: 0 };
  let tollRun = 0;

  // ---------- network ----------
  function homeOrigins() {
    const origins = [];
    const seen = new Set();
    for (const f of state.friends) {
      if (!f.place) continue;
      const key = SKI.originKey(f.place);
      if (!seen.has(key)) { seen.add(key); origins.push({ key, lat: f.place.lat, lon: f.place.lon }); }
    }
    return origins;
  }
  // everywhere the cars might drive to: every way into every resort, and every stay found on the map
  const destinations = () => [...SKI.RESORTS.flatMap(r => r.bases), ...state.offers.map(SKI.stayDest).filter(Boolean)];
  async function loadRoutes() {
    const origins = homeOrigins();
    if (!origins.length) { data.drive = {}; data.legs = {}; render(); return; }
    status.routes = "loading"; renderStatus();
    try {
      const [drive, legs] = await Promise.all([SKI.getDriveMatrix(origins, destinations()), SKI.getLegMatrix(origins)]);
      data.drive = drive; data.legs = legs;
      status.routes = "ok";
    } catch (e) {
      console.error(e);
      status.routes = "error";
    }
    render();
  }
  /**
   * Tolled stretches from every home town to where each resort's cars go (its chosen way in, or the stay
   * in use), to every stay found, and between home towns (for pickups). One request a second, so they load
   * in the background: best-ranked resorts first, redrawing as they come.
   */
  const tollQueued = new Set(), tollFailed = new Set();
  const pairKey = p => `${p.fromKey}>${p.toKey}`;
  function tollPairs() {
    const origins = homeOrigins();
    if (!origins.length || status.routes !== "ok") return [];
    const dests = new Map();
    rows.forEach(x => {
      const b = x.dest.kind === "base" ? x.dest.base : SKI.stayDest(x.dest.offer);
      dests.set(x.dest.key, { lat: b.lat, lon: b.lon });
    });
    rows.forEach(x => x.cost.offers.forEach(p => { const d = SKI.stayDest(p.o); if (d) dests.set(d.key, d); }));
    // then every other way in, so they can be compared with tolls too
    rows.forEach(x => x.r.bases.forEach(b => { if (!dests.has(b.key)) dests.set(b.key, b); }));
    return [
      ...origins.flatMap(a => origins.filter(b => b !== a).map(b => ({ fromKey: a.key, toKey: b.key, a, b }))),
      ...[...dests].flatMap(([key, d]) => origins.map(o => ({ fromKey: o.key, toKey: key, a: o, b: d }))),
    ].filter(p => !SKI.cachedTolls(p.fromKey, p.toKey) && !tollFailed.has(pairKey(p)));
  }
  // after a redraw: start fetching if the cars now go somewhere whose tolls aren't known or on their way
  function ensureTolls() {
    if (tollPairs().some(p => !tollQueued.has(pairKey(p)))) loadTolls();
  }
  async function loadTolls() {
    const run = ++tollRun;
    const pairs = tollPairs();
    tollQueued.clear(); pairs.forEach(p => tollQueued.add(pairKey(p)));
    if (!pairs.length) return;
    Object.assign(tollProgress, { done: 0, of: pairs.length });
    status.tolls = "loading"; renderStatus();
    let pending = 0;
    await SKI.fetchTolls(pairs, () => {
      tollProgress.done++;
      // redraw every few answers, not every one
      if (++pending >= 4) { pending = 0; render(); } else renderStatus();
    }, () => run !== tollRun);
    if (run !== tollRun) return;
    // don't ask again for pairs the server couldn't answer, or every redraw would start over
    pairs.filter(p => !SKI.cachedTolls(p.fromKey, p.toKey)).forEach(p => tollFailed.add(pairKey(p)));
    tollQueued.clear();
    status.tolls = "ok"; render();
  }
  async function load(kind, fn) {
    status[kind] = "loading"; renderStatus();
    try { data[kind] = await fn(SKI.RESORTS); status[kind] = "ok"; }
    catch (e) { console.error(e); status[kind] = "error"; }
    render();
  }
  /**
   * Put each stay with a town on the map and route it to the lifts, one at a time (Nominatim allows one
   * request a second). The answer is kept on the stay, so it travels with saved plans and share links.
   */
  const locating = new Set();
  let locatingBusy = false;
  async function locateStays() {
    if (locatingBusy) return; // the running loop picks up stays added meanwhile
    locatingBusy = true;
    try {
      for (;;) {
        const o = state.offers.find(o => o.town && o.where === undefined && !locating.has(o.id));
        if (!o) break;
        const r = SKI.RESORTS.find(r => r.id === o.resortId);
        locating.add(o.id); render();
        try { o.where = r ? await SKI.locateStay(o.town, r) : null; }
        catch (e) { console.warn("stay", o.town, e); o.where = null; }
        locating.delete(o.id); save(); render();
        if (o.where) loadRoutes(); // the drive from home to it
        await new Promise(res => setTimeout(res, 1100));
      }
    } finally { locatingBusy = false; }
  }
  const loadForecast = () => load("forecast", SKI.getForecasts);
  const loadHistory = () => load("history", SKI.getHistory);

  function renderStatus() {
    const el = $("#status");
    const names = { routes: t("st_routes"), forecast: t("st_forecast"), history: t("st_history"), tolls: t("st_tolls", tollProgress) };
    const loading = Object.keys(names).filter(k => status[k] === "loading").map(k => names[k]);
    const errs = Object.keys(names).filter(k => status[k] === "error").map(k => names[k]);
    el.innerHTML = loading.length ? esc(t("getting", { what: loading.join(", ") })) :
      errs.length ? `${esc(t("couldntLoad", { what: errs.join(", ") }))}<button class="btn btn-quiet" id="retry" type="button">${t("retry")}</button>` : "";
    $("#retry")?.addEventListener("click", () => {
      if (status.routes === "error") loadRoutes();
      if (status.forecast === "error") loadForecast();
      if (status.history === "error") loadHistory();
    });
  }

  // ---------- car colours ----------
  // Each car keeps a colour slot for life, so removing one car never repaints the others.
  // Six slots; a seventh car and beyond share a neutral grey (the name always sits beside the colour).
  const CAR_SLOTS = 6;
  function assignCarColors() {
    state.cars.forEach(c => {
      if (Number.isInteger(c.color) && c.color >= 0 && !state.cars.some(o => o !== c && o.color === c.color && state.cars.indexOf(o) < state.cars.indexOf(c))) return;
      const used = new Set(state.cars.filter(o => o !== c && Number.isInteger(o.color)).map(o => o.color));
      const free = [...Array(CAR_SLOTS).keys()].find(k => !used.has(k));
      c.color = free ?? -1;
    });
  }
  const carVar = c => (c && c.color >= 0 && c.color < CAR_SLOTS ? `var(--car-${c.color})` : "var(--car-x)");
  const carDot = c => `<span class="car-dot" style="--car:${carVar(c)}" aria-hidden="true"></span>`;

  // ---------- friends ----------
  function carOptions(selected) {
    return state.cars.map(c => `<option value="${c.id}" ${c.id === selected ? "selected" : ""}>${esc(SKI.carLabel(c, state.friends))}</option>`).join("")
      + `<option value="__new">${t("newCar")}</option>`;
  }
  function renderFriends() {
    const ul = $("#friends");
    ul.innerHTML = "";
    assignCarColors();
    state.friends.forEach((f, i) => {
      const li = document.createElement("li");
      li.className = "friend";
      li.style.setProperty("--car", carVar(state.cars.find(c => c.id === f.car)));
      li.innerHTML = `
        <input aria-label="${esc(t("nameAria"))}" value="${esc(f.name)}" placeholder="${esc(t("namePh"))}">
        <div class="place-wrap">
          <input aria-label="${esc(t("townAria", { name: f.name || t("someone") }))}" list="quickCities" value="${esc(f.place?.name ?? "")}" placeholder="${esc(t("townPh"))}">
          <div class="place-state ${f.place ? "ok" : "warn"}">${f.place ? t("located") : t("typeTown")}</div>
        </div>
        <button class="btn-remove" type="button" aria-label="${esc(t("removeAria", { name: f.name || t("someone") }))}" ${state.friends.length === 1 ? `disabled title="${esc(t("addSomeoneFirst"))}"` : ""}>${t("remove")}</button>
        <label class="friend-car">${t("car")} <select aria-label="${esc(t("carFor", { name: f.name || t("someone") }))}">${carOptions(f.car)}</select></label>`;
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
        stateEl.className = "place-state"; stateEl.textContent = t("searching");
        try {
          const results = await SKI.searchPlace(q);
          if (!results.length) { stateEl.className = "place-state warn"; stateEl.textContent = t("noTown", { q }); return; }
          if (results.length === 1) return pick(results[0]);
          stateEl.className = "place-state"; stateEl.textContent = t("pickOne");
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
          stateEl.className = "place-state warn"; stateEl.textContent = t("searchDown");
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
    assignCarColors();
    state.cars.forEach(c => {
      const members = state.friends.filter(f => f.car === c.id);
      const el = document.createElement("div");
      el.className = "car";
      el.style.setProperty("--car", carVar(c));
      const rate = SKI.carRate(c);
      el.innerHTML = `
        <div class="car-head">
          <h3>${carDot(c)}${esc(SKI.carLabel(c, state.friends))}</h3>
          <span class="seats ${members.length > 5 ? "over" : ""}">${t("people", { n: members.length })}</span>
        </div>
        <label class="field">${t("driver")}<select data-f="driver">${members.map(f => `<option value="${f.id}" ${f.id === c.driver ? "selected" : ""}>${esc(f.name || t("unnamed"))}</option>`).join("")}</select></label>
        <p class="car-members">${members.length > 1 ? esc(t("passengers")) + members.filter(f => f.id !== c.driver).map(f => esc(f.name || t("unnamed")) + (f.place ? ` (${esc(f.place.name)})` : "")).join(", ") : esc(t("noPassengers"))}</p>
        <div class="seg" role="radiogroup" aria-label="${esc(t("costHow"))}">
          <label><input type="radio" name="mode-${c.id}" value="fuel" ${c.mode === "fuel" ? "checked" : ""}> ${t("fuelPrice")}</label>
          <label><input type="radio" name="mode-${c.id}" value="km" ${c.mode === "km" ? "checked" : ""}> ${t("perKm")}</label>
        </div>
        ${c.mode === "fuel" ? `
          <div class="field-row">
            <label class="field">${t("fuelL")}<input type="number" data-f="fuelPrice" min="0" max="5" step="0.01" value="${c.fuelPrice}"></label>
            <label class="field">${t("uses")}<input type="number" data-f="consumption" min="1" max="30" step="0.1" value="${c.consumption}"></label>
          </div>
          <p class="hint">${esc(t("worksOut", { rate: SKI.eurExact(Math.round(rate * 1000) / 1000) }))}</p>` : `
          <label class="field">${t("perKmField")}<input type="number" data-f="perKm" min="0" max="2" step="0.01" value="${c.perKm}"></label>`}
        <label class="field">${t("carDriveWeight")}<select data-wdrive>
          <option value="">${esc(t("carDriveWeightTrip", { w: state.weights.drive }))}</option>
          ${[0, 1, 2, 3, 4, 5].map(w => `<option value="${w}"${c.driveWeight === w ? " selected" : ""}>${esc(t("carDriveWeightN", { w }))}</option>`).join("")}</select></label>
        <label class="field">${t("carMaxDrive")}<input type="number" data-limit min="1" max="20" step="0.5" value="${Number.isFinite(c.maxDrive) ? c.maxDrive : ""}" placeholder="${state.maxDrive}"></label>
        <p class="hint">${esc(t("carMaxDriveHint", { h: state.maxDrive }))}</p>
        <p class="hint">${esc(t("pickupHint"))}</p>`;
      el.querySelector('[data-f="driver"]').addEventListener("change", e => { c.driver = e.target.value; save(); renderCars(); renderFriends(); render(); });
      el.querySelectorAll('input[type="radio"]').forEach(r => r.addEventListener("change", () => { c.mode = r.value; save(); renderCars(); render(); }));
      // how much this car cares about short drives; empty goes back to the trip's weight
      el.querySelector("[data-wdrive]").addEventListener("change", e => {
        if (e.target.value === "") delete c.driveWeight; else c.driveWeight = Number(e.target.value);
        save(); render();
      });
      // this car's own drive limit; empty goes back to the trip's
      el.querySelector("[data-limit]").addEventListener("change", e => {
        const raw = e.target.value.trim(), v = Number(raw);
        if (raw === "") delete c.maxDrive;
        else if (Number.isFinite(v) && v >= 1 && v <= 20) c.maxDrive = v;
        else { e.target.value = Number.isFinite(c.maxDrive) ? c.maxDrive : ""; return; }
        save(); renderCars(); render();
      });
      el.querySelectorAll('input[type="number"][data-f]').forEach(inp => inp.addEventListener("change", () => {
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
    $("#nights").value = state.nights;
    const forecastEnd = SKI.addDays(SKI.todayIso(), SKI.FORECAST_DAYS - 1);
    const end = SKI.addDays(state.start, state.days - 1);
    const hint = $("#forecastHint");
    const range = (state.days > 1 ? t("range", { a: SKI.longDate(state.start), b: SKI.longDate(end) }) : SKI.longDate(state.start)) + ". ";
    const tripSeason = SKI.seasonOf(state.start), nowSeason = SKI.seasonOf(SKI.todayIso());
    if (tripSeason > nowSeason) {
      hint.textContent = range + t("fcLaterSeason", { season: tripSeason, now: nowSeason });
    } else if (state.start > forecastEnd) {
      const from = SKI.addDays(state.start, -(SKI.FORECAST_DAYS - 1));
      hint.textContent = range + t("fcBeyond", { end: SKI.longDate(forecastEnd), from: SKI.longDate(from) });
    } else if (end > forecastEnd) {
      hint.textContent = range + t("fcPartial", { n: SKI.daysBetween(state.start, forecastEnd) + 1 });
    } else if (state.start < SKI.todayIso()) {
      hint.textContent = range + t("fcPast");
    } else {
      hint.textContent = range + t("fcInside");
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
      if (!mover) { alert(t("everyoneDriving")); return; }
      const car = { id: uid(), name: "", driver: mover.id, ...NEW_CAR };
      state.cars.push(car); mover.car = car.id;
      tidyCars(); save(); renderFriends(); renderCars(); render();
    });

    const bindNum = (id, key, min, max, before) => {
      const el = $("#" + id);
      el.value = state[key];
      el.addEventListener("change", () => {
        const v = Number(el.value);
        if (Number.isFinite(v) && v >= min && v <= max) { before?.(v); state[key] = v; save(); renderDates(); render(); } else el.value = state[key];
      });
    };
    // nights follow the ski days until someone sets them to something else
    bindNum("days", "days", 1, 10, v => { if (state.nights === state.days) state.nights = v; });
    bindNum("nights", "nights", 0, 14);
    bindNum("maxDrive", "maxDrive", 1, 20);
    $("#maxDrive").addEventListener("change", () => renderCars()); // cars without a limit of their own show the trip's
    $("#start").addEventListener("change", e => { if (e.target.value) { state.start = e.target.value; save(); renderDates(); render(); } });

    $("#weights").innerHTML = WEIGHTS.map(([k, label]) => `
      <label class="weight"><span>${label}${k === "snow" ? `<span class="w-tag" id="snowTag" hidden></span>` : ""}</span>
        <input type="range" min="0" max="5" step="1" data-k="${k}" value="${state.weights[k]}">
        <output>${state.weights[k]}</output></label>`).join("");
    $("#weights").addEventListener("input", e => {
      const k = e.target.dataset.k; if (!k) return;
      state.weights[k] = Number(e.target.value);
      e.target.nextElementSibling.textContent = e.target.value;
      save(); render();
      if (k === "drive") renderCars(); // cars without a weight of their own show the trip's
    });

    document.querySelectorAll(".regions input").forEach(cb => {
      cb.checked = !!state.regions[cb.value];
      cb.addEventListener("change", () => { state.regions[cb.value] = cb.checked; save(); render(); });
    });

    $("#guide").innerHTML = SKI.GUIDE.map(g => `<h3>${esc(g.title)}</h3><p>${esc(g.body)}</p>`).join("");

    $("#shareBtn").addEventListener("click", async () => {
      const meta = tripList().find(x => x.id === currentId) || {};
      const payload = { ...state, _trip: { id: currentId, name: meta.name || "", updated: meta.updated || Date.now() } };
      const link = encodeLink(payload).then(h => location.href.split("#")[0] + h);
      try {
        // handing the clipboard a promise keeps the click's permission while the link is compressed (Safari)
        if (window.ClipboardItem) await navigator.clipboard.write([new ClipboardItem({ "text/plain": link.then(l => new Blob([l], { type: "text/plain" })) })]);
        else await navigator.clipboard.writeText(await link);
        $("#shareBtn").textContent = t("linkCopied");
      } catch { prompt(t("copyPrompt"), await link); }
      setTimeout(() => ($("#shareBtn").textContent = t("share")), 2000);
    });

    // flags beside the region checkboxes
    document.querySelectorAll(".region-flag").forEach(el => { el.outerHTML = flag(el.dataset.flag).replace(/role="img" aria-label="[^"]*"/, 'aria-hidden="true"'); });

    // light/dark switch: "auto" follows the device; applied at once, no reload
    const themeButtons = document.querySelectorAll("#themeSwitch button");
    const showTheme = () => {
      const cur = document.documentElement.dataset.theme || "auto";
      themeButtons.forEach(b => b.setAttribute("aria-pressed", b.dataset.themeSet === cur));
    };
    themeButtons.forEach(b => b.addEventListener("click", () => {
      const v = b.dataset.themeSet;
      if (v === "auto") { delete document.documentElement.dataset.theme; localStorage.removeItem("ski:theme"); }
      else { document.documentElement.dataset.theme = v; localStorage.setItem("ski:theme", v); }
      showTheme();
    }));
    showTheme();

    // language switch
    document.querySelectorAll("#langSwitch button").forEach(b => {
      b.setAttribute("aria-pressed", b.dataset.lang === SKI.LANG);
      b.addEventListener("click", () => { if (b.dataset.lang !== SKI.LANG) { keepPlace(); SKI.setLang(b.dataset.lang); } });
    });
  }

  // ---------- map ----------
  let map, resortLayer, homeLayer;
  const phoneQuery = matchMedia("(max-width: 760px)");
  const isPhone = () => phoneQuery.matches;
  const scrollMemo = {};
  let view = null;
  function initMap() {
    // the map sits in a scrolling column: the wheel scrolls the page, Ctrl + wheel zooms the map
    // on touch phones one finger scrolls the page rather than dragging the map; pinch still zooms
    map = L.map("map", { zoomControl: true, scrollWheelZoom: false, dragging: !(L.Browser.mobile && isPhone()) }).setView([41.5, 0.5], 6);
    const el = $("#map"), hint = document.createElement("div");
    hint.className = "map-hint"; hint.textContent = t("ctrlZoom"); hint.hidden = true;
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
      L.marker([f.place.lat, f.place.lon], { icon: L.divIcon({ className: "", html: `<div class="home-pin" style="--car:${carVar(car)}"></div>`, iconSize: [14, 14] }), keyboard: false })
        .bindTooltip(`${esc(t("startsIn", { name: f.name || t("someone"), place: f.place.name }))}${car ? ` (${esc(SKI.carLabel(car, state.friends))})` : ""}`).addTo(homeLayer);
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
      m.bindTooltip(`<b>${esc(x.r.name)}</b><br>${dim ? (x.tooFar ? t("tooFarCar") : t("likelyClosed")) : t("matchOf", { s: x.score })}${x.maxH != null ? `<br>${t("longestJourney", { h: fmtH(x.maxH) })}` : ""}`);
      m.on("click", () => select(x.r.id, false));
      m.addTo(resortLayer);
    });
    SKI.RESORTS.filter(r => !shown.has(r.id)).forEach(r => {
      L.circleMarker([r.lat, r.lon], { radius: 4, color: css("--paper"), weight: 1, fillColor: css("--muted-mark"), fillOpacity: 0.6 })
        .bindTooltip(`${esc(r.name)} ${t("regionOff")}`).addTo(resortLayer);
    });
  }

  // ---------- results ----------
  const certaintyWord = x => t(x.certainty >= 0.8 ? "sure" : x.certainty >= 0.6 ? "usual" : "gamble");
  const snowBadge = x => `<span class="badge b-${snowLevel(x)}">${icon("snow")}${esc(certaintyWord(x))}${x.past ? ` <span class="badge-n">${esc(t("wintersOf", { g: x.past.good, n: x.past.n }))}</span>` : ""}</span>`;
  // highlight pills: only shown when they apply, each with an icon, a word and a tooltip saying where it comes from
  function highlightPills(x, powderTrip) {
    const pills = [];
    if (x.depth != null && x.depth >= SKI.GOOD_DEPTH)
      pills.push(`<span class="badge b-deep" data-tip="${esc(t("deepTip", { cm: x.depth }))}">${icon("layers")}${esc(t(x.depth >= SKI.DEEP_DEPTH ? "deepBase" : "goodBase", { cm: x.depth }))}</span>`);
    if (powderTrip)
      pills.push(`<span class="badge b-powder" data-tip="${esc(t("powderTripTip", { cm: Math.round(x.fresh) }))}">${icon("powder")}${esc(t("powderTrip", { cm: Math.round(x.fresh) }))}</span>`);
    else if (rows.meta?.beyondForecast && x.next7 != null && x.next7 >= SKI.POWDER_CM)
      pills.push(`<span class="badge b-powder" data-tip="${esc(t("powderSoonTip", { cm: Math.round(x.next7) }))}">${icon("powder")}${esc(t("powderSoon", { cm: Math.round(x.next7) }))}</span>`);
    return pills.join("");
  }
  // ---------- road signs ----------
  // A road number drawn as its sign, colours read from the sign files on Wikimedia Commons: in Spain every
  // motorway is white on blue, whoever owns it (AP-68, A-2, and the motorway stretches of Catalonia's C-16 and
  // C-32), while national roads and the ordinary stretches of Catalan C- roads are white on red. France's A and
  // N roads are white on red, Andorra's CG roads too. French numbers have a space (A 64), Spanish a hyphen.
  // Toll stretches are motorway unless the data says otherwise (the Cadí and Envalira tunnels aren't).
  function roadShield(ref, motorway = true) {
    const cls = /^E ?\d/.test(ref) ? "sh-e"
      : /^CG-/.test(ref) ? "sh-ad"
      : /^(AP|A|R)-\d/.test(ref) ? "sh-es-a"
      : /^N-/.test(ref) ? "sh-es-n"
      : /^C-\d/.test(ref) ? (motorway ? "sh-es-a" : "sh-es-n")
      : /^[AN] \d/.test(ref) ? "sh-fr"
      : "sh-x";
    return `<span class="shield ${cls}">${esc(ref)}</span>`;
  }
  // who runs the toll, so its prices are easy to look up
  const opChip = it => it.operator ? `<span class="toll-op" data-tip="${esc(t("tollOperator", { op: it.operator }))}">${esc(it.operator)}</span>` : "";
  function tollItem(it) {
    const price = `<span class="toll-price">${eur2(it.eur)}</span>`;
    if (it.how === "barrier") {
      const note = it.note ? `<span class="toll-detail">${esc(it.note)}</span>` : "";
      return `<li class="toll-item toll-${it.kind}">
        <span class="toll-ico">${icon(it.kind === "tunnel" ? "tunnel" : "booth")}</span>
        <span class="toll-what"><span class="toll-name">${roadShield(it.road, it.motorway)}<b>${esc(it.name)}</b>${opChip(it)}</span>${note}</span>${price}</li>`;
    }
    const signs = it.shields?.length ? it.shields.map(roadShield).join("") : `<b>${esc(it.name)}</b>`;
    const km = Math.round(it.km);
    const detail = it.how === "average" ? t("tollAvg", { km }) : it.estimate ? t("tollKmEst", { km }) : t("tollKm", { km });
    return `<li class="toll-item toll-road">
      <span class="toll-ico">${icon("road")}</span>
      <span class="toll-what"><span class="toll-name">${signs}${opChip(it)}</span><span class="toll-detail${it.how === "average" || it.estimate ? " is-est" : ""}">${esc(detail)}</span></span>${price}</li>`;
  }

  // how far a stay is from the lifts: a short line with a car icon, or why we can't say yet
  const baseOf = (r, id) => r.bases.find(b => b.id === id);
  function commuteText(o) {
    if (!o.town) return t("commuteNoTown");
    if (locating.has(o.id) || o.where === undefined) return t("commuteFinding");
    if (!o.where) return t("commuteNotFound", { town: o.town });
    const leg = SKI.stayCommute(o), r = SKI.RESORTS.find(z => z.id === o.resortId);
    const base = r && r.bases.length > 1 ? baseOf(r, SKI.stayBase(o)) : null;
    if (leg.km <= SKI.WALK_KM) return base ? t("commuteWalkAt", { base: base.name }) : t("commuteWalk");
    const v = { km: leg.km < 10 ? leg.km.toFixed(1) : Math.round(leg.km), min: Math.max(1, Math.round(leg.hours * 60)) };
    return base ? t("commuteDriveTo", { ...v, base: base.name }) : t("commuteDrive", v);
  }
  const isWalk = o => { const leg = SKI.stayCommute(o); return leg && leg.km <= SKI.WALK_KM; };
  const commuteBadge = o => `<span class="badge b-stay" data-tip="${esc(o.where ? t("commuteTip", { name: o.where.name }) : "")}">${icon(isWalk(o) ? "walk" : "car")}${esc(commuteText(o))}</span>`;
  // "we found somewhere to stay here": shown once the group has added an offer for the resort
  const staysFor = id => (state.offers || []).filter(o => o.resortId === id);
  function staysBadge(x) {
    const offers = staysFor(x.r.id);
    if (!offers.length) return "";
    const tip = t(x.cost.offer ? "staysTipUsed" : "staysTip", { list: offers.map(offerText).join(" · ") });
    return `<span class="badge b-stay" data-tip="${esc(tip)}">${icon("bed")}${esc(t("staysN", { n: offers.length }))}</span>`;
  }
  // where the cars go: a stay the group found, or which way into a resort that has several
  function destText(x) {
    if (!x.routesReady) return "";
    if (x.dest.kind === "stay") return t("toStay", { name: x.dest.name });
    return x.r.bases.length > 1 ? t("viaBase", { name: x.dest.name, n: x.r.bases.length }) : "";
  }
  // ways into a big area, shown under its row when unfolded (kept unfolded across redraws)
  const openEntries = new Set();
  function entriesToggle(x) {
    if (x.r.bases.length < 2) return "";
    const open = openEntries.has(x.r.id);
    return `<button type="button" class="entries-toggle" data-entries="${x.r.id}" aria-expanded="${open}">${icon("pin")}${esc(t("entriesN", { n: x.r.bases.length }))}</button>`;
  }
  function entryRow(x, e) {
    const current = x.dest.kind === "base" && e.base === x.dest.base;
    const tag = x.pickedBase === e.base ? t("entryPicked") : e === x.bestEntry && !x.pickedBase ? t("entryBest") : "";
    const facts = [e.trip.routesReady ? esc(t("longestDrive", { h: fmtH(e.trip.maxH) })) : "–", esc(t("perPerson", { e: eur(e.total) }))];
    if (e.tollsPending) facts.push(esc(t("entryTollsPending")));
    if (e.tooFar) facts.push(`<span class="closed-tag">${esc(t("entryTooFar"))}</span>`);
    return `<li class="rank-row entry-row${e.tooFar ? " is-far" : ""}" tabindex="0" data-id="${x.r.id}" data-base="${e.base.id}" aria-current="${current && x.r.id === selectedId}">
      <span class="pos" aria-hidden="true">↳</span>
      <div><div class="name">${icon("pin")}<span>${esc(e.base.name)}</span>${tag ? `<span class="entry-tag">${esc(tag)}</span>` : ""}${e.stays ? `<span class="badge b-stay">${icon("bed")}${esc(t("staysN", { n: e.stays }))}</span>` : ""}</div>
        <div class="facts">${facts.map(f => `<span>${f}</span>`).join("")}</div></div>
      <span class="score" aria-label="${esc(t("scoreAria", { s: e.score }))}">${e.score}</span></li>`;
  }
  const withEntries = (x, html) => html + (openEntries.has(x.r.id) && x.r.bases.length > 1 ? x.entries.map(e => entryRow(x, e)).join("") : "");
  function rankRow(x, i) {
    const facts = [];
    if (x.maxH != null) facts.push(esc(t("longestDrive", { h: fmtH(x.maxH) })) + (destText(x) ? ` ${esc(destText(x))}` : ""));
    else if (state.friends.some(f => f.place)) facts.push(esc(t(status.routes === "error" ? "noRoute" : "routing")));
    facts.push(esc(x.cost.liftEstimated ? t("aboutPP", { e: eur(x.cost.total) }) : t("perPerson", { e: eur(x.cost.total) })));
    const powderTrip = x.fresh != null && !rows.meta?.beyondForecast && x.fresh >= SKI.POWDER_CM;
    if (x.fresh != null && x.fresh >= 1 && !rows.meta?.beyondForecast && !powderTrip) facts.push(esc(t("newSnow", { cm: Math.round(x.fresh) })));
    if (!x.open) facts.push(`<span class="closed-tag">${esc(t("closed"))}</span>`);
    return `<li class="rank-row" tabindex="0" data-id="${x.r.id}" aria-current="${x.r.id === selectedId}">
      <span class="pos">${i + 1}</span>
      <div><div class="name">${logo(x.r)}<span>${esc(x.r.name)}</span>${flag(x.r.country)}</div>
        <div class="facts">${facts.map(f => `<span>${f}</span>`).join("")}</div>
        <div class="badges">${snowBadge(x)}${staysBadge(x)}${highlightPills(x, powderTrip)}${entriesToggle(x)}</div>
        <div class="bar" style="width:${x.score}%" aria-hidden="true"></div></div>
      <span class="score" aria-label="${esc(t("scoreAria", { s: x.score }))}">${x.score}</span></li>`;
  }
  // ranking view: every resort; every way in, each ranked on its own; or only the stays the group found
  let rankFilter = ["stays", "entries"].includes(localStorage.getItem("ski:rankFilter")) ? localStorage.getItem("ski:rankFilter") : "all";
  function renderRankFilter(nStays, nMulti) {
    const box = $("#rankFilter");
    box.hidden = nStays === 0 && nMulti === 0;
    if (box.hidden) return;
    box.setAttribute("aria-label", t("filterLabel"));
    const opt = (k, ic, label) => `<button type="button" role="radio" aria-checked="${rankFilter === k}" data-filter="${k}">${icon(ic)}<span>${esc(label)}</span></button>`;
    box.innerHTML = opt("all", "list", t("filterAll")) + (nMulti ? opt("entries", "pin", t("filterEntries")) : "") + (nStays ? opt("stays", "bed", t("filterStays", { n: nStays })) : "");
  }
  // "by way in": one row per way in, numbered and sorted with the resorts that have just one
  function flatEntryRow({ x, e }, i) {
    const current = x.dest.kind === "base" && e.base === x.dest.base;
    const facts = [e.trip.routesReady ? esc(t("longestDrive", { h: fmtH(e.trip.maxH) })) : esc(t(status.routes === "error" ? "noRoute" : "routing")), esc(t("perPerson", { e: eur(e.total) }))];
    if (e.tollsPending) facts.push(esc(t("entryTollsPending")));
    if (!x.open) facts.push(`<span class="closed-tag">${esc(t("closed"))}</span>`);
    const tag = x.pickedBase === e.base ? t("entryPicked") : "";
    return `<li class="rank-row" tabindex="0" data-id="${x.r.id}" data-base="${e.base.id}" aria-current="${current && x.r.id === selectedId}">
      <span class="pos">${i + 1}</span>
      <div><div class="name">${logo(x.r)}<span>${esc(x.r.name)}</span>${flag(x.r.country)}<span class="stay-at">${icon("pin")}${esc(e.base.name)}</span>${tag ? `<span class="entry-tag">${esc(tag)}</span>` : ""}</div>
        <div class="facts">${facts.map(f => `<span>${f}</span>`).join("")}</div>
        <div class="badges">${snowBadge(x)}${e.stays ? `<span class="badge b-stay">${icon("bed")}${esc(t("staysN", { n: e.stays }))}</span>` : ""}</div>
        <div class="bar" style="width:${e.score}%" aria-hidden="true"></div></div>
      <span class="score" aria-label="${esc(t("scoreAria", { s: e.score }))}">${e.score}</span></li>`;
  }
  function stayRow({ o, x, trip, total, score }, i) {
    const facts = [esc(t("perPerson", { e: eur(total) }))];
    if (trip.maxH != null) facts.push(esc(t("longestDrive", { h: fmtH(trip.maxH) })));
    if (!x.open) facts.push(`<span class="closed-tag">${esc(t("closed"))}</span>`);
    const chosen = x.cost.offer?.id === o.id;
    const kind = o.kind === "pack"
      ? `<span class="badge b-stay">${icon("ticket")}${esc(t("kindPack"))}</span>`
      : `<span class="badge b-stay">${icon("bed")}${esc(t("kindStay"))}</span>`;
    return `<li class="rank-row stay-row" tabindex="0" data-id="${x.r.id}" data-offer="${o.id}" aria-current="${chosen && x.r.id === selectedId}">
      <span class="pos">${i + 1}</span>
      <div><div class="name">${icon("bed")}<span>${esc(o.label || o.town || t(o.kind === "pack" ? "kindPack" : "kindStay"))}</span>
          ${o.label && o.town ? `<span class="stay-at">${icon("pin")}${esc(o.town)}</span>` : ""}
          <span class="stay-at">${logo(x.r)}${esc(x.r.name)}${flag(x.r.country)}</span>${x.r.bases.length > 1 && o.where ? `<span class="stay-at">${icon("pin")}${esc(baseOf(x.r, SKI.stayBase(o))?.name || "")}</span>` : ""}</div>
        <div class="facts">${facts.map(f => `<span>${f}</span>`).join("")}</div>
        <div class="badges">${kind}${fitBadge(x.cost.offers.find(p => p.o.id === o.id)?.c.fit)}${commuteBadge(o)}${snowBadge(x)}</div>
        <div class="bar" style="width:${score}%" aria-hidden="true"></div></div>
      <span class="score" aria-label="${esc(t("scoreAria", { s: score }))}">${score}</span></li>`;
  }
  function renderRanking() {
    const nStays = rows.filter(x => staysFor(x.r.id).length).length;
    const nMulti = rows.filter(x => x.r.bases.length > 1).length;
    const onlyStays = rankFilter === "stays" && nStays > 0;
    const byEntry = rankFilter === "entries" && nMulti > 0;
    renderRankFilter(nStays, nMulti);
    const head = $("#rankHead");
    head.dataset.i18n = onlyStays ? "rankingStays" : byEntry ? "rankingEntries" : "ranking"; // so a language switch keeps the right heading
    head.textContent = t(head.dataset.i18n);
    if (byEntry) {
      // a resort with one way in is one row; a big area is one row per way in, each in its own place
      // (a resort with one way in keeps its own row's numbers: with a stay in use, those are the stay's trip)
      const flat = rows.flatMap(x => x.entries.map(e => x.r.bases.length > 1 ? { x, e, tooFar: e.tooFar, score: e.score, load: e.trip.load }
        : { x, e, tooFar: x.tooFar, score: x.score, load: e.trip.load }))
        .sort((a, b) => (a.tooFar - b.tooFar) || (b.score - a.score) || (a.load - b.load));
      const inRange = flat.filter(f => !f.tooFar), out = flat.filter(f => f.tooFar);
      $("#ranking").innerHTML = inRange.length ? inRange.map((f, i) => f.x.r.bases.length > 1 ? flatEntryRow(f, i) : rankRow(f.x, i)).join("")
        : `<li class="empty">${esc(t("noneFit", { h: SKI.limitText(state) }))}</li>`;
      const det = $("#outOfRange");
      det.hidden = out.length === 0;
      det.querySelector("summary").textContent = t("moreEntriesOut", { n: out.length, h: SKI.limitText(state) });
      det.querySelector("ol").innerHTML = out.map((f, i) => f.x.r.bases.length > 1 ? flatEntryRow(f, inRange.length + i) : rankRow(f.x, inRange.length + i)).join("");
      return;
    }
    if (onlyStays) {
      // the stays themselves are ranked, each with its own costs; out-of-range ones go below
      const stays = SKI.rankStays(state, rows);
      const inRange = stays.filter(s => !s.tooFar), out = stays.filter(s => s.tooFar);
      $("#ranking").innerHTML = inRange.length ? inRange.map(stayRow).join("")
        : `<li class="empty">${esc(t("noStaysInRange", { h: SKI.limitText(state) }))}</li>`;
      const det = $("#outOfRange");
      det.hidden = out.length === 0;
      det.querySelector("summary").textContent = t("moreStaysOut", { n: out.length, h: SKI.limitText(state) });
      det.querySelector("ol").innerHTML = out.map((s, i) => stayRow(s, inRange.length + i)).join("");
      return;
    }
    // rank numbers stay those of the full list, so a filtered list still says where each resort stands
    const numbered = rows.map((x, i) => ({ x, i }));
    const keep = ({ x }) => !onlyStays || staysFor(x.r.id).length;
    const inRange = numbered.filter(({ x }) => !x.tooFar).filter(keep);
    const out = numbered.filter(({ x }) => x.tooFar).filter(keep);
    $("#ranking").innerHTML = inRange.length ? inRange.map(({ x, i }) => withEntries(x, rankRow(x, i))).join("") :
      `<li class="empty">${esc(onlyStays ? t("noStaysInRange", { h: SKI.limitText(state) }) : t("noneFit", { h: SKI.limitText(state) }))}</li>`;
    const det = $("#outOfRange");
    det.hidden = out.length === 0;
    det.querySelector("summary").textContent = t("moreOut", { n: out.length, h: SKI.limitText(state) });
    det.querySelector("ol").innerHTML = out.map(({ x, i }) => withEntries(x, rankRow(x, i))).join("");
  }
  $("#rankFilter").addEventListener("click", e => {
    const b = e.target.closest("[data-filter]"); if (!b) return;
    rankFilter = b.dataset.filter;
    localStorage.setItem("ski:rankFilter", rankFilter);
    renderRanking();
  });
  function renderAdvisor() {
    const notes = SKI.advise(state, rows, status);
    $("#advisor").innerHTML = `<h2>${t("ourRead")}</h2><ul>${notes.map(n => `<li>${n.id
      ? esc(n.text).replace(esc(SKI.RESORTS.find(r => r.id === n.id).name), m => `<button type="button" data-id="${n.id}">${m}</button>`)
      : esc(n.text)}</li>`).join("")}</ul>`;
  }

  // ---------- ticket ----------
  const WMO = c => t(c >= 95 ? "wx_storm" : c >= 85 ? "wx_snowsh" : c >= 80 ? "wx_rainsh" : c >= 71 ? "wx_snow" : c >= 61 ? "wx_rain" : c >= 51 ? "wx_drizzle" : c >= 45 ? "wx_fog" : c >= 2 ? "wx_cloudy" : "wx_clear");
  const dayLabel = iso => dateFmt(iso, { weekday: "short", day: "numeric", month: "short" });

  /** Bar path with a rounded data end and a square baseline. */
  const barPath = (x, y, w, base) => {
    const r = Math.min(4, w / 2, base - y);
    return `M${x},${base} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${base} Z`;
  };

  function forecastChart(x) {
    const fc = data.forecast?.[x.r.id];
    if (!fc) return `<p class="source">${t(status.forecast === "error" ? "fcUnavailable" : "fcLoading")}</p>`;
    const today = SKI.todayIso();
    const days = fc.days.filter(d => d.date >= SKI.addDays(today, -14)); // last 2 weeks + forecast
    const n = days.length;
    const W = 460, H = 120, top = 14, bottom = 22, gap = 2, base = H - bottom;
    const bw = (W - gap * (n - 1)) / n;
    const maxSnow = Math.max(10, ...days.map(d => d.snow));
    const y = v => base - (v / maxSnow) * (base - top);
    const trip = new Set(SKI.tripDates(state));
    const tripIdx = days.map((d, i) => trip.has(d.date) ? i : -1).filter(i => i >= 0);
    let svg = `<svg class="snow-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(t("fcAria"))}">`;
    if (tripIdx.length) {
      const x0 = tripIdx[0] * (bw + gap) - gap / 2, x1 = tripIdx[tripIdx.length - 1] * (bw + gap) + bw + gap / 2;
      svg += `<rect class="trip-band" x="${x0}" y="0" width="${x1 - x0}" height="${base}" rx="3"/><text x="${x0 + 4}" y="10">${esc(t("tripBand"))}</text>`;
    }
    svg += `<line class="axis" x1="0" x2="${W}" y1="${base}" y2="${base}"/>`;
    days.forEach((d, i) => {
      const bx = i * (bw + gap);
      if (d.snow > 0.2) svg += `<path class="bar ${d.date < today ? "past" : ""}" d="${barPath(bx, y(d.snow), bw, base)}"/>`;
      if (d.rain > 3 && d.tmax > 2) svg += `<circle class="rain" cx="${bx + bw / 2}" cy="${base - 5}" r="2.5"/>`;
      const dt = new Date(d.date + "T12:00:00Z");
      if (dt.getUTCDay() === 1) svg += `<text x="${bx}" y="${H - 6}">${dt.getUTCDate()}/${dt.getUTCMonth() + 1}</text>`;
      if (d.date === today) svg += `<text x="${bx}" y="${base + 11}" font-weight="700">▲</text>`;
      const tip = t("dayTip", { day: dayLabel(d.date), obs: d.date < today ? t("observed") : "", snow: d.snow.toFixed(0), rain: d.rain > 0.5 ? t("rainPart", { mm: d.rain.toFixed(0) }) : "", tmin: Math.round(d.tmin), tmax: Math.round(d.tmax), wind: Math.round(d.wind), wx: WMO(d.code) });
      svg += `<rect class="hit" x="${bx - gap / 2}" y="0" width="${bw + gap}" height="${H}" tabindex="0" data-tip="${esc(tip)}"/>`;
    });
    svg += `</svg>`;
    const table = days.map(d => `<tr><td>${dayLabel(d.date)}</td><td class="num">${d.snow.toFixed(1)}</td><td class="num">${d.rain.toFixed(1)}</td><td class="num">${Math.round(d.tmin)}…${Math.round(d.tmax)}</td></tr>`).join("");
    return `${svg}
      <div class="snow-legend"><span><i style="background:var(--seq-2)"></i>${t("past14")}</span><span><i style="background:var(--blue)"></i>${t("forecast")}</span><span><i style="background:var(--ink-soft);border-radius:50%"></i>${t("rainLikely")}</span><span>▲ ${t("today")}</span></div>
      <details><summary>${t("showTable")}</summary><table class="tbl"><thead><tr><th>${t("day")}</th><th class="num">${t("snowCm")}</th><th class="num">${t("rainMm")}</th><th class="num">°C</th></tr></thead><tbody>${table}</tbody></table></details>
      <p class="source">${esc(t("fcSource", { m: Math.round((x.r.base + x.r.top) / 2), depth: x.depth != null ? x.depth + " cm" : t("na"), last60: x.last60 != null ? Math.round(x.last60) + " cm" : t("na") }))}</p>`;
  }

  function pastWintersChart(x) {
    if (!x.past) {
      return `<p class="source">${t(status.history === "error" ? "histUnavailable" : status.history === "loading" || !data.history ? "histLoading" : "histNone")}</p>`;
    }
    const { years, good, n, medianDepth, medianRecent } = x.past;
    const W = 460, H = 130, top = 12, bottom = 26, gap = 6, base = H - bottom;
    const bw = (W - gap * (n - 1)) / n;
    const max = Math.max(SKI.GOOD_DEPTH * 2, ...years.map(y => y.depth));
    const y = v => base - (v / max) * (base - top);
    const tallest = Math.max(...years.map(z => z.depth));
    let svg = `<svg class="snow-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(t("histAria", { n }))}">`;
    svg += `<line class="axis" x1="0" x2="${W}" y1="${base}" y2="${base}"/>`;
    svg += `<line class="threshold" x1="0" x2="${W}" y1="${y(SKI.GOOD_DEPTH)}" y2="${y(SKI.GOOD_DEPTH)}"/><text x="${W}" y="${y(SKI.GOOD_DEPTH) - 3}" text-anchor="end">${esc(t("enoughLine", { cm: SKI.GOOD_DEPTH }))}</text>`;
    years.forEach((w, i) => {
      const bx = i * (bw + gap);
      if (w.depth > 0.5) svg += `<path class="bar ${w.good ? "" : "weak"}" d="${barPath(bx, y(w.depth), bw, base)}"/>`;
      svg += `<text x="${bx + bw / 2}" y="${H - 10}" text-anchor="middle">${w.winter}</text>`;
      if (i === years.length - 1 || w.depth === tallest || w === x.past.worst) {
        svg += `<text x="${bx + bw / 2}" y="${Math.max(9, y(w.depth) - 3)}" text-anchor="middle">${Math.round(w.depth)}</text>`;
      }
      const tip = t("winterTip", { w: w.winter, d: Math.round(w.depth), r: Math.round(w.recent), verdict: t(w.good ? "enoughSki" : "tooThinSM") });
      svg += `<rect class="hit" x="${bx - gap / 2}" y="0" width="${bw + gap}" height="${H}" tabindex="0" data-tip="${esc(tip)}"/>`;
    });
    svg += `</svg>`;
    const table = years.map(w => `<tr><td>${w.winter}</td><td class="num">${Math.round(w.depth)}</td><td class="num">${Math.round(w.recent)}</td><td>${t(w.good ? "enough" : "tooThin")}</td></tr>`).join("");
    return `<p class="verdict"><span class="badge b-${snowLevel(x)}">${icon("snow")}<b>${esc(t("goodOf", { good, n }))}</b></span>${esc(t("verdictRest", { cm: SKI.GOOD_DEPTH, med: Math.round(medianDepth), rec: Math.round(medianRecent), sm: t("sm_" + x.r.snowmaking) }))}</p>
      ${svg}
      <div class="snow-legend"><span><i style="background:var(--blue)"></i>${t("enough")}</span><span><i style="background:var(--seq-2)"></i>${t("tooThin")}</span><span>${t("barsShow")}</span></div>
      <details><summary>${t("showTable")}</summary><table class="tbl"><thead><tr><th>${t("winter")}</th><th class="num">${t("depthCm")}</th><th class="num">${t("newSnowCm")}</th><th>${t("verdictCol")}</th></tr></thead><tbody>${table}</tbody></table></details>
      <p class="source">${esc(t("histSource", { m: Math.round((x.r.base + x.r.top) / 2) }))}</p>`;
  }

  // ---------- piste map: OpenStreetMap's runs and lifts, drawn by OpenSnowMap, in a dialog of its own ----------
  let pisteMap = null, pisteMarks = null, planMap = null, planLayer = null, planRun = 0;
  /** Open the map dialog on one of its panes, with a title, a note and (for official maps) a link to the file. */
  function mapDialog(pane, title, note, original) {
    const dlg = $("#pisteDialog");
    ["pisteMap", "planImage", "planFrame"].forEach(id => ($("#" + id).hidden = id !== pane));
    $("#pisteTitle").textContent = title;
    $("#pisteNote").textContent = note;
    const a = $("#pisteOriginal");
    a.hidden = !original; if (original) { a.href = original; a.innerHTML = `${esc(t("openOriginal"))}${icon("out")}`; }
    $("#planStatus").hidden = true;
    if (!dlg.open) dlg.showModal();
    if (!dlg.dataset.wired) {
      dlg.dataset.wired = "1";
      // stop a big PDF or interactive map once the dialog is closed
      dlg.addEventListener("close", () => { planRun++; const f = $("#planFrame"); if (f.src) f.removeAttribute("src"); });
    }
  }
  const planNote = (m, r) => [m.name ? t("officialMapOfArea", { name: m.name }) : t("officialMapNote"), m.season ? t("planSeason", { season: m.season }) : "",
    t("planFrom", { host: new URL(m.url).hostname.replace(/^www\./, "") })].filter(Boolean).join(" · ");
  /** An official piste map: images in a zoomable viewer, PDFs and interactive maps in a frame. */
  function openOfficialMap(r, m) {
    const title = m.name ? `${r.name}: ${m.name}` : r.name;
    if (m.kind !== "image") {
      mapDialog("planFrame", title, planNote(m, r), m.url);
      const f = $("#planFrame");
      f.title = title;
      // PDFs open fitted to the frame; the Andorran resorts' interactive maps take the page's language
      f.src = m.kind === "pdf" ? m.url + "#view=Fit" : m.url.includes("2dmap.grandvaliraresorts.com") ? `${m.url}?lang=${SKI.LANG}` : m.url;
      if (m.mb > 5) { $("#planStatus").textContent = t("planLoading", { mb: m.mb }); $("#planStatus").hidden = false; f.onload = () => ($("#planStatus").hidden = true); }
      return;
    }
    mapDialog("planImage", title, planNote(m, r), m.url);
    const run = ++planRun, status = $("#planStatus");
    status.textContent = m.mb ? t("planLoading", { mb: m.mb }) : t("planLoadingSmall"); status.hidden = false;
    if (planLayer) { planLayer.remove(); planLayer = null; }
    const img = new Image();
    img.referrerPolicy = "no-referrer"; // some resorts refuse their images to other sites' pages
    img.alt = title;
    img.onload = () => {
      if (run !== planRun) return;
      status.hidden = true;
      if (!planMap) planMap = L.map("planImage", { crs: L.CRS.Simple, minZoom: -6, maxZoom: 3, zoomSnap: 0.25, zoomDelta: 0.5, attributionControl: false });
      const bounds = [[0, 0], [img.naturalHeight, img.naturalWidth]];
      planMap.setMinZoom(-6);
      planMap.invalidateSize();
      planLayer = L.imageOverlay(img, bounds).addTo(planMap);
      planMap.fitBounds(bounds);
      planMap.setMinZoom(planMap.getZoom() - 1);
      planMap.setMaxBounds(L.latLngBounds(bounds).pad(0.25));
    };
    img.onerror = () => { if (run === planRun) status.textContent = t("planFailed"); };
    img.src = m.url;
  }

  function openPisteMap(r) {
    mapDialog("pisteMap", t("osmMapOf", { name: r.name }), t("pisteMapNote"), null);
    if (!pisteMap) {
      pisteMap = L.map("pisteMap", { zoomControl: true });
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 18, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors (ODbL)',
      }).addTo(pisteMap);
      // pistes-only tiles: OpenSnowMap allows them on other sites with this credit (no bulk download)
      L.tileLayer("https://tiles.opensnowmap.org/pistes/{z}/{x}/{y}.png", {
        maxZoom: 18, attribution: 'Pistes &copy; <a href="https://www.opensnowmap.org">OpenSnowMap</a> (CC-BY-SA)',
      }).addTo(pisteMap);
      pisteMarks = L.layerGroup().addTo(pisteMap);
    }
    pisteMarks.clearLayers();
    r.bases.forEach(b => L.circleMarker([b.lat, b.lon], { radius: 7, color: "#13233a", weight: 2, fillColor: "#fff", fillOpacity: 1 })
      .bindTooltip(b.name, { permanent: r.bases.length <= 6, direction: "top", offset: [0, -6] }).addTo(pisteMarks));
    pisteMap.invalidateSize();
    const pts = [[r.lat, r.lon], ...r.bases.map(b => [b.lat, b.lon])];
    pisteMap.fitBounds(L.latLngBounds(pts).pad(0.15), { maxZoom: 15 });
  }

  /** Buttons for a resort's official piste maps (a PDF that can't be framed, or any PDF on a phone, opens in a new
   *  tab); with none, a link to Skiresort.info's page of the map. */
  function officialMaps(r) {
    const maps = SKI.PISTE_MAPS[r.id];
    if (!maps) return (SKI.FACTS[r.id] || []).map((p, i, all) => `<a href="${esc(p.url)}trail-map/" target="_blank" rel="noopener">${esc(all.length > 1 ? t("pisteMapOf", { name: p.name }) : t("pisteMapImage"))}${icon("out")}</a>`).join("");
    return maps.map((m, i) => {
      const label = m.name ? t("officialMapOf", { name: m.name }) : t("officialMap");
      if (m.kind === "pdf" && (m.embed === false || isPhone()))
        return `<a class="btn btn-small" href="${esc(m.url)}" target="_blank" rel="noopener noreferrer">${icon("map")}${esc(label)} <span class="kind">PDF</span>${icon("out")}</a>`;
      return `<button type="button" class="btn btn-small" data-plan="${i}">${icon("map")}${esc(label)}</button>`;
    }).join("");
  }

  function renderTicket() {
    const x = rows.find(r => r.r.id === selectedId) || rows.find(r => !r.tooFar) || rows[0];
    const tk = $("#ticket");
    if (!x) { tk.innerHTML = ""; return; }
    selectedId = x.r.id;
    const r = x.r;
    const nights = state.nights;
    const meta = rows.meta;

    const carRows = x.cars.map(c => `<tr><td>${carDot(c.car)}${esc(c.label)}</td><td>${esc(c.ready ? c.pickupOrder.join(t("then")) : "–")}</td>
      <td class="num">${c.ready ? fmtH(c.hours) : "–"}</td><td class="num">${c.ready ? Math.round(c.km) + " km" : "–"}</td>
      <td class="num">${c.ready && c.toll ? eur(c.toll.eur) : "–"}</td><td class="num">${c.ready ? eur(c.cost) : "–"}</td></tr>`).join("");
    // what each car pays in tolls, one way: road signs, tunnels and barriers, each with its price
    const tollCars = x.cars.filter(c => c.ready && c.toll?.items.length).map(c => {
      const merged = [];
      c.toll.items.forEach(it => {
        const m = merged.find(y => y.name === it.name && y.how === it.how);
        if (m) { m.eur += it.eur; m.km = (m.km || 0) + (it.km || 0); } else merged.push({ ...it });
      });
      const oneWay = merged.reduce((sum, it) => sum + it.eur, 0);
      return `<div class="toll-car">
        <div class="toll-car-head">${carDot(c.car)}<b>${esc(c.label)}</b><span class="toll-sum">${esc(t("tollEachWay", { e: eur2(oneWay) }))}</span></div>
        <ul class="toll-items">${merged.map(tollItem).join("")}</ul></div>`;
    }).join("");
    const tollsBlock = !x.routesReady ? "" : x.cost.tollsReady
      ? (tollCars ? `<h3 class="with-ico">${icon("booth")}${t("tollsOneWay")}</h3><div class="toll-list">${tollCars}</div>` : `<p class="source">${t("noTollsOnRoute")}</p>`)
      : `<p class="source">${t("tollsLoading")}</p>`;
    const personRows = x.drives.map(d => `<tr><td>${esc(d.name)}${d.driver ? t("driving") : ""}</td><td>${d.carRef ? carDot(d.carRef) : ""}${esc(d.car)}</td>
      <td class="num">${d.hours != null ? fmtH(d.hours) : "–"}</td><td class="num">${d.share != null ? eur(d.share) : "–"}</td></tr>`).join("");
    const parts = WEIGHTS.map(([k, label]) => {
      const v = Math.round(x.parts[k] * 100), off = (rows.meta.weights || state.weights)[k] === 0;
      return `<div class="part ${off ? "off" : ""}"><span>${label}</span><span class="track"><span class="fill" style="width:${v}%"></span></span><span class="val">${v}</span></div>`;
    }).join("");
    const warn = [];
    if (x.closedSeason) warn.push(t("closedSeason", { season: SKI.seasonOf(state.start) }));
    else if (!x.open) warn.push(t("closedMonth"));
    (x.over || []).forEach(c => warn.push(t("overLimit", { car: c.label, h: fmtH(c.hours), lim: SKI.carLimit(c.car, state) })));

    const forecastIntro = meta.beyondForecast
      ? `<p class="beyond">${esc(t("beyondChart", { d: SKI.daysBetween(meta.forecastEnd, state.start), from: SKI.longDate(meta.forecastFrom) }))}</p>`
      : "";

    const tabs = {
      overview: [t("tabOverview"), () => `
        ${slopesBlock(r)}
        <p class="notes">${esc(r.notes)}</p>
        ${warn.map(w => `<p class="warn-line">${esc(w)}</p>`).join("")}
        <h3>${t("whyScores", { s: x.score })}</h3>
        <div class="parts">${parts}</div>
        <p class="source">${ratingSource(r)}</p>`],
      snow: [t("tabSnow"), () => `
        <h3>${t("howReliable")}</h3>
        ${pastWintersChart(x)}
        ${meta.laterSeason ? `<p class="beyond">${esc(t("snowLaterSeason", { season: meta.laterSeason.season }))}</p>` : `
        <h3>${t(meta.beyondForecast ? "latestFc" : "snowAround")}</h3>
        ${forecastIntro}
        ${forecastChart(x)}`}`],
      crowds: [t("tabCrowds"), () => `
        <h3>${t("busyAround")}</h3>
        ${calendarHtml(x)}
        <h3>${t("yourDays")}</h3>
        ${busyBlock(x)}`],
      trip: [t("tabTrip"), () => `
        <h3>${t("costPP")}</h3>
        ${costTable(x)}
        <p class="source ${r.price.verified ? "" : "price-flag"}">${esc(r.price.verified ? t("officialPrice", { season: r.price.season }) : r.pass == null ? t("noPrice") : t("notConfirmed", { season: r.price.season }))} ${esc(r.price.note || "")} ${r.price.src ? `<a href="${esc(r.price.src)}" target="_blank" rel="noopener">${t("priceSource")}</a>.` : ""}</p>
        <h3 class="with-ico">${icon("bed")}${t("whereStay")}${staysFor(r.id).length ? ` <span class="badge b-stay">${esc(t("staysN", { n: staysFor(r.id).length }))}</span>` : ""}</h3>
        ${offersBlock(x)}
        <h3>${t("gettingThere")}</h3>
        ${waysBlock(x)}
        ${x.cars.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>${t("hCar")}</th><th>${t("hRoute")}</th><th class="num">${t("hWheel")}</th><th class="num">${t("hOneWay")}</th><th class="num">${t("hTolls")}</th><th class="num">${t("hCarCost")}</th></tr></thead><tbody>${carRows}</tbody></table></div>
        <div class="tbl-wrap"><table class="tbl tbl-gap"><thead><tr><th>${t("hWho")}</th><th>${t("hCar")}</th><th class="num">${t("hTimeInCar")}</th><th class="num">${t("hShare")}</th></tr></thead><tbody>${personRows}</tbody></table></div>
        ${tollsBlock}
        <p class="source">${esc(t("osrmSource"))}${r.id === "nuria" ? esc(t("queralbs")) : ""} ${esc(t("tollSource"))}</p>` : `<p class="source">${t("addTowns")}</p>`}`],
    };
    if (!tabs[cardTab]) cardTab = "overview";
    const peak = Math.max(...x.crowdDays.map(d => d.level));
    const keyFacts = [
      `<li>${icon("ticket")}<b>${eur(x.cost.total)}</b>${t("kfPerPerson")}</li>`,
      `<li class="kf-${x.past ? snowLevel(x) : "none"}">${icon("snow")}<b>${x.past ? `${x.past.good}/${x.past.n}` : "–"}</b>${t("kfWinters")}</li>`,
      `<li>${icon("car")}<b>${x.routesReady ? fmtH(x.maxH) : "–"}</b>${t("kfDrive")}</li>`,
      `<li>${icon("people")}<span class="busy-dot lvl-${busyLevel(peak)}"></span><b>${busyWord(peak)}</b>${t("kfBusiest")}</li>`,
    ].join("");

    const draft = offerDraft(tk, r.id);
    tk.innerHTML = `
      <div class="stub"><span class="big">${x.score}</span><span class="of">${t("of100")}</span><span class="flag-text">${groupName(SKI.regionGroup(r))}</span></div>
      <div class="ticket-body">
        <header class="ticket-head">
          <h2>${logo(r)}<span>${esc(r.name)}</span>${flag(r.country)}</h2>
          <p class="where">${esc(r.area)}</p>
          <p class="resort-links">
            ${officialMaps(r)}
            <button type="button" class="btn btn-quiet btn-small" data-piste-map>${icon("map")}${t("osmMap")}</button>
            <a href="${esc(r.url)}" target="_blank" rel="noopener">${t("officialSite")}${icon("out")}</a>
          </p>
          <ul class="specs">
            <li><b>${r.km}</b>${t("kmSlopes")}</li><li><b>${r.lifts}</b>${t("lifts")}</li>
            <li><b>${(r.elevation || [r.base, r.top]).join("–")}</b>m</li><li><b>${r.rating.toFixed(1)}</b>${t("ratingOf5")}</li>
          </ul>
          <ul class="specs key-facts">${keyFacts}</ul>
          <div class="tabs" role="tablist" aria-label="${esc(t("aboutResort", { name: r.name }))}">
            ${Object.entries(tabs).map(([k, [label]]) => `<button type="button" role="tab" id="tab-${k}" aria-controls="tabpanel" aria-selected="${k === cardTab}" tabindex="${k === cardTab ? 0 : -1}" data-tab="${k}">${label}</button>`).join("")}
          </div>
        </header>
        <div class="tabpanel" id="tabpanel" role="tabpanel" aria-labelledby="tab-${cardTab}">${tabs[cardTab][1]()}</div>
      </div>`;
    const tabButtons = [...tk.querySelectorAll('[role="tab"]')];
    tabButtons.forEach((btn, i) => {
      btn.addEventListener("click", () => { cardTab = btn.dataset.tab; renderTicket(); $(`#tab-${cardTab}`).focus(); $(".ticket-col").scrollTop = 0; });
      btn.addEventListener("keydown", e => {
        const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (!step) return;
        e.preventDefault();
        tabButtons[(i + step + tabButtons.length) % tabButtons.length].click();
      });
    });
    tk.querySelector("[data-piste-map]").addEventListener("click", () => openPisteMap(r));
    tk.querySelectorAll("[data-plan]").forEach(b => b.addEventListener("click", () => openOfficialMap(r, SKI.PISTE_MAPS[r.id][b.dataset.plan])));
    tk.querySelectorAll("[data-base-chip]").forEach(b => b.addEventListener("click", () => pickBase(r.id, b.dataset.baseChip)));
    tk.querySelectorAll(".cal .day").forEach(b => b.addEventListener("click", () => {
      state.start = b.dataset.date; save(); renderDates(); render();
    }));
    bindOffers(x);
    restoreOfferDraft(tk, draft);
  }

  // Every way into the resort, with the longest drive to each, to pick one; and where the cars go when
  // the group has a stay. Shown when there's a choice to make or something to say.
  function waysBlock(x) {
    const r = x.r;
    const stay = x.dest.kind === "stay"
      ? `<p class="hint">${icon("bed")} ${esc(t("drivingToStay", { name: x.dest.name, base: x.dest.base?.name || r.name }))}</p>` : "";
    if (r.bases.length < 2) return stay;
    // quickest first, each with how much longer it is than the quickest
    const ready = x.entries.filter(e => e.trip.routesReady);
    const byTime = [...x.entries].sort((a, b) => a.trip.load - b.trip.load);
    const fastest = ready.length ? Math.min(...ready.map(e => e.trip.maxH)) : null;
    const chip = e => {
      const on = e.base === x.dest.base;
      const time = !e.trip.routesReady ? "" : e.trip.maxH - fastest < 1 / 60 ? fmtH(e.trip.maxH) : t("plusMin", { m: Math.round((e.trip.maxH - fastest) * 60) });
      const tag = e === x.bestEntry && !x.pickedBase ? ` <span class="chip-tag">${esc(t("entryBest"))}</span>` : "";
      return `<button type="button" class="chip" data-base-chip="${e.base.id}" aria-pressed="${on}"${e.tooFar ? ` data-tip="${esc(t("entryTooFar"))}"` : ""}>
        <span class="chip-name">${esc(e.base.name)}</span>${time ? `<span class="chip-time">${esc(time)}</span>` : ""}${tag}${e.stays ? icon("bed") : ""}</button>`;
    };
    return `${stay}<div class="ways" role="group" aria-label="${esc(t("waysInAria", { name: r.name }))}">
      <p class="ways-head">${icon("pin")}${esc(t("waysHead", { n: r.bases.length }))}${x.pickedBase ? ` <button type="button" class="btn-link" data-base-chip="">${esc(t("backToBest"))}</button>` : ""}</p>
      <div class="chips">${byTime.map(chip).join("")}</div>
      <p class="source">${esc(t("waysSource"))}</p></div>`;
  }

  // The card is rebuilt on every redraw, and routes, tolls and stays load in the background, so a
  // half-typed "add a place" form would be wiped. Keep what was typed, whether it's open, and the caret.
  function offerDraft(tk, resortId) {
    const form = tk.querySelector(".offer-form");
    if (!form || form.dataset.resort !== resortId) return null;
    const changed = [...form.elements].filter(e => e.name && (e.tagName === "SELECT"
      ? !e.options[e.selectedIndex]?.defaultSelected : e.value !== e.defaultValue)).map(e => [e.name, e.value]);
    const a = document.activeElement;
    const focus = a && form.contains(a) && a.name ? { name: a.name, start: a.selectionStart, end: a.selectionEnd } : null;
    return { open: form.closest("details")?.open, changed, focus, editing: form.dataset.editing };
  }
  function restoreOfferDraft(tk, draft) {
    const form = tk.querySelector(".offer-form");
    if (!draft || !form || draft.editing !== form.dataset.editing) return;
    const det = form.closest("details");
    if (det && draft.open != null) det.open = draft.open;
    draft.changed.forEach(([name, v]) => { if (form[name]) form[name].value = v; });
    ["kind", "basis"].forEach(n => form[n]?.dispatchEvent(new Event("change"))); // show the fields that fit
    if (draft.focus) {
      const el = form[draft.focus.name];
      el?.focus({ preventScroll: true });
      try { if (draft.focus.start != null) el.setSelectionRange(draft.focus.start, draft.focus.end); } catch { /* not a text field */ }
    }
  }

  function ratingSource(r) {
    const ext = r.external;
    if (!ext) return esc(t("ownOnly"));
    const a = l => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.name ?? l.stars)}</a>`;
    const inner = ext.parts
      ? t("ratedByArea", { list: ext.parts.map(p => `${a(p)} ${p.stars} (${p.km} km, ${t(p.kind === "test" ? "onSite" : "factsOnly")})`).join(", "), stars: ext.stars.toFixed(2) })
      : t(ext.kind === "test" ? "starsTest" : "starsFacts", { stars: a({ url: ext.url, name: ext.stars }) });
    return t("ratingBlend", { inner, q: r.quality, a: Math.round(ext.weight * 100), b: Math.round((1 - ext.weight) * 100) }) + (ext.note ? " " + esc(ext.note) : "");
  }

  // ---------- slopes by difficulty ----------
  function slopesBlock(r) {
    const sl = r.slopes;
    if (!sl) return "";
    const total = sl.easy + sl.intermediate + sl.difficult;
    const split = sl.green != null;
    const pct = v => Math.round((100 * v) / total);
    const levels = split
      ? [["green", sl.green, t("green")], ["blue", sl.blue, t("blue")], ["red", sl.intermediate, t("red")], ["black", sl.difficult, t("black")]]
      : [["easy", sl.easy, t("easyBoth")], ["red", sl.intermediate, t("red")], ["black", sl.difficult, t("black")]];
    const bar = levels.filter(([, v]) => v > 0).map(([k, v, label]) => `<span class="seg-${k}" style="flex:${v}" data-tip="${esc(`${label}: ${v} km`)}"></span>`).join("");
    const legend = levels.map(([k, v, label]) => `<span><i class="sw sw-${k}"></i>${label} ${v} km (${pct(v)}%)</span>`).join("");
    const cols = split ? ["green", "blue", "intermediate", "difficult"] : ["easy", "intermediate", "difficult"];
    const heads = split ? [t("green"), t("blue"), t("red"), t("black")] : [t("greenBlue"), t("red"), t("black")];
    const byArea = r.factParts && r.factParts.length > 1
      ? `<details><summary>${t("byArea")}</summary><table class="tbl"><thead><tr><th>${t("area")}</th>${heads.map(h => `<th class="num">${h}</th>`).join("")}</tr></thead><tbody>${r.factParts.map(p => `<tr><td><a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.name)}</a></td>${cols.map(c => `<td class="num">${p[c]} km</td>`).join("")}</tr>`).join("")}</tbody></table></details>` : "";
    return `<div class="slopes" role="img" aria-label="${esc(levels.map(([, v, label]) => `${label} ${v} km`).join(", "))}">
        <div class="slope-bar">${bar}</div>
        <div class="slope-legend">${legend}${sl.routes ? `<span>${esc(t("skiRoutes", { km: sl.routes }))}</span>` : ""}</div>
      </div>
      ${byArea}
      <details class="explain"><summary>${t("coloursCounted")}</summary><p class="source">${t("coloursText", {
        sr: `<a href="${esc(r.factParts?.[0]?.url || "https://www.skiresort.com")}" target="_blank" rel="noopener">Skiresort.info</a>`,
        split: split ? t("coloursSplit", { osm: `<a href="https://openskimap.org" target="_blank" rel="noopener">OpenStreetMap</a>` }) : "",
      })}</p></details>`;
  }

  // ---------- crowds ----------
  const busyWord = l => t(l >= 0.8 ? "veryBusy" : l >= 0.55 ? "busy" : l >= 0.3 ? "someCrowds" : "quiet");
  function catchmentText(r) {
    return (SKI.CATCHMENT[r.id] || []).map(([c, w]) => `${SKI.REGION_NAMES[c] || c}${w >= 1 ? t("mainMarket") : ""}`).join(", ");
  }
  function busyBlock(x) {
    const rowsHtml = x.crowdDays.map(d => `<tr><td>${dayLabel(d.date)}</td><td><span class="busy-dot lvl-${busyLevel(d.level)}"></span>${busyWord(d.level)}</td><td>${esc(d.reasons.map(r => r.label).join("; ") || t("normalWeekday"))}</td></tr>`).join("");
    return `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>${t("day")}</th><th>${t("hExpect")}</th><th>${t("hWhy")}</th></tr></thead><tbody>${rowsHtml}</tbody></table></div>
      <p class="source">${esc(t("crowdSource", { name: x.r.name, list: catchmentText(x.r) }))}</p>`;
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
      cells += `<button type="button" class="day lvl-${busyLevel(c.level)} ${trip.has(d) ? "in-trip" : ""} ${d < today ? "past" : ""}" data-date="${d}" data-tip="${esc(tip)}" aria-label="${esc(tip)}">${dt.getUTCDate() === 1 || i === 0 ? dateFmt(d, { month: "short" }) + " " : ""}${dt.getUTCDate()}</button>`;
    }
    return `<div class="busy-cal">
      <div class="cal-head" aria-hidden="true">${[...Array(7)].map((_, k) => `<span>${dateFmt(SKI.addDays(first, k), { weekday: "short" })}</span>`).join("")}</div>
      <div class="cal">${cells}</div>
      <div class="cal-legend"><span><i class="lvl-0"></i>${t("quiet")}</span><span><i class="lvl-1"></i>${t("someCrowds")}</span><span><i class="lvl-2"></i>${t("busy")}</span><span><i class="lvl-3"></i>${t("veryBusy")}</span><span><i class="in-trip-key"></i>${t("yourTrip")}</span></div>
      <p class="hint">${t("calHint")}</p>${(() => { const season = SKI.seasonOf(state.start), h = SKI.holidayNote(season); return h.estimated ? `<p class="hint">${esc(t("holidaysEstimated", { season, from: h.from }))}</p>` : ""; })()}</div>`;
  }

  // ---------- where to stay ----------
  // how a whole place's price is shared: spare places, or too small and booked more than once
  const fitNote = f => !f ? "" : f.tooSmall ? t("fitTooSmall", { s: f.sleeps, n: f.people, u: f.units })
    : f.spare > 0 ? t("fitSpare", { s: f.sleeps, n: f.people }) : "";
  const fitBadge = f => f?.tooSmall
    ? `<span class="badge b-poor" data-tip="${esc(fitNote(f))}">${icon("users")}${esc(t("fitBadge", { s: f.sleeps, n: f.people }))}</span>` : "";
  const offerText = o => {
    const where = o.town ? t("inTown", { town: o.town }) : "";
    const price = o.basis === "whole" ? t("priceWhole", { e: eur(o.price), n: o.sleeps }) : t("pricePerson", { e: eur(o.price) });
    const text = o.kind === "pack" ? t("offerPack", { where, n: o.nights, d: o.skiDays, price }) : t("offerStay", { where, n: o.nights, price });
    return o.label ? `${o.label} · ${text}` : text; // the group's own name for it, to tell apart places in one town
  };
  // the stay being edited in the form, if any (one at a time)
  let editingOffer = null;
  function offersBlock(x) {
    const priced = x.cost.offers;
    const ed = priced.find(p => p.o.id === editingOffer)?.o || null;
    const v = (key, dflt = "") => esc(String(ed ? ed[key] ?? dflt : dflt));
    const sel = (key, value) => (ed && ed[key] === value ? " selected" : "");
    const groupSize = state.friends.length;
    const nights = state.nights;
    const list = priced.length ? `<div class="offers" role="radiogroup" aria-label="${esc(t("whichStay"))}">
        ${priced.map(p => `<div class="offer">
          <label><input type="radio" name="use-${x.r.id}" value="${p.o.id}" ${x.cost.offer?.id === p.o.id ? "checked" : ""}>
            <span><b>${esc(offerText(p.o))}</b>${p.c.fit?.tooSmall ? ` ${fitBadge(p.c.fit)}` : ""}${fitNote(p.c.fit) ? `<br><span class="hint">${esc(fitNote(p.c.fit))}</span>` : ""}${p.o.note ? `<br><span class="hint">${esc(p.o.note)}</span>` : ""}<br>
            <span class="offer-commute">${icon(isWalk(p.o) ? "walk" : "car")}${esc(commuteText(p.o))}${p.c.commute ? esc(t("commuteCost", { e: eur(p.c.commute), n: state.days })) : ""}</span><br>
            <span class="hint">${esc(t("forTrip", { days: state.days, total: eur(p.total), extra: (p.c.extraDays ? t("extraDays", { n: p.c.extraDays }) : "") + (p.c.extraNights ? t("extraNights", { n: p.c.extraNights }) : "") }))}</span></span></label>
          <span class="offer-actions">${p.o.url ? `<a href="${esc(p.o.url)}" target="_blank" rel="noopener">${t("open")}</a>` : ""}<button type="button" class="btn-edit" data-edit="${p.o.id}"${p.o.id === editingOffer ? " disabled" : ""}>${t("edit")}</button><button type="button" class="btn-remove" data-del="${p.o.id}">${t("del")}</button></span>
        </div>`).join("")}
        <div class="offer"><label><input type="radio" name="use-${x.r.id}" value="none" ${!x.cost.offer ? "checked" : ""}> <span>${esc(t("useEstimate", { e: eur(x.r.lodging) }))}</span></label></div>
      </div>` : `<p class="hint">${esc(t("noPlaces", { e: eur(x.r.lodging) }))}</p>`;
    return `${list}
      <details class="add-offer"${priced.length && !ed ? "" : " open"}><summary>${ed ? t("editPlace", { name: ed.label || ed.town || t(ed.kind === "pack" ? "kindPack" : "kindStay") }) : t("addPlace")}</summary>
        <form class="offer-form" data-resort="${x.r.id}" data-editing="${ed ? ed.id : ""}">
          <div class="field-row">
            <label class="field">${t("whatIs")}<select name="kind"><option value="stay">${t("accOnly")}</option><option value="pack"${sel("kind", "pack")}>${t("accPass")}</option></select></label>
            <label class="field">${t("town")}<input name="town" value="${v("town")}" placeholder="${esc(t("townEg"))}"></label>
          </div>
          <label class="field">${t("stayName")}<input name="label" maxlength="60" value="${v("label")}" placeholder="${esc(t("stayNameEg"))}"></label>
          ${x.r.bases.length > 1 ? `<label class="field">${t("stayEntry")}<select name="base"><option value="">${esc(t("stayEntryNearest"))}</option>${x.r.bases.map(b => `<option value="${b.id}"${sel("base", b.id)}>${esc(b.name)}</option>`).join("")}</select></label>` : ""}
          <div class="field-row">
            <label class="field">${t("priceEur")}<input name="price" type="number" min="0" step="1" value="${v("price")}" required></label>
            <label class="field">${t("priceFor")}<select name="basis"><option value="whole">${t("wholePlace")}</option><option value="person"${sel("basis", "person")}>${t("onePerson")}</option></select></label>
          </div>
          <div class="field-row">
            <label class="field" data-show="whole">${t("sleeps")}<input name="sleeps" type="number" min="1" max="30" value="${v("sleeps", groupSize)}"></label>
            <label class="field">${t("nights")}<input name="nights" type="number" min="0" max="30" value="${v("nights", nights)}"></label>
          </div>
          <label class="field" data-show="pack" hidden>${t("passDays")}<input name="skiDays" type="number" min="0" max="30" value="${v("skiDays", state.days)}"></label>
          <label class="field">${t("linkOpt")}<input name="url" type="url" value="${v("url")}" placeholder="https://"></label>
          <label class="field">${t("noteOpt")}<input name="note" value="${v("note")}" placeholder="${esc(t("noteEg"))}"></label>
          <div class="form-actions">
            <button class="btn" type="submit">${esc(ed ? t("saveChanges") : t("addTo", { name: x.r.name }))}</button>
            ${ed ? `<button class="btn btn-ghost" type="button" data-cancel-edit>${t("cancel")}</button>` : ""}
          </div>
        </form>
      </details>`;
  }
  function bindOffers(x) {
    const tk = $("#ticket");
    tk.querySelectorAll(`input[name="use-${x.r.id}"]`).forEach(rb => rb.addEventListener("change", () => {
      state.useOffer[x.r.id] = rb.value; save(); render();
    }));
    tk.querySelectorAll("[data-del]").forEach(b => b.addEventListener("click", () => {
      state.offers = state.offers.filter(o => o.id !== b.dataset.del);
      if (state.useOffer[x.r.id] === b.dataset.del) delete state.useOffer[x.r.id];
      save(); render();
    }));
    tk.querySelectorAll("[data-edit]").forEach(b => b.addEventListener("click", () => {
      editingOffer = b.dataset.edit; render();
      const f = $("#ticket .offer-form");
      f?.scrollIntoView({ block: "nearest", behavior: "smooth" });
      f?.price.focus({ preventScroll: true });
    }));
    const form = tk.querySelector(".offer-form");
    if (!form) return;
    form.querySelector("[data-cancel-edit]")?.addEventListener("click", () => { editingOffer = null; render(); });
    const sync = () => {
      form.querySelector('[data-show="whole"]').hidden = form.basis.value !== "whole";
      form.querySelector('[data-show="pack"]').hidden = form.kind.value !== "pack";
    };
    form.kind.addEventListener("change", sync); form.basis.addEventListener("change", sync); sync();
    form.addEventListener("submit", e => {
      e.preventDefault();
      const num = n => Number(form[n].value);
      const o = {
        id: uid(), resortId: x.r.id, kind: form.kind.value, town: form.town.value.trim(), label: form.label.value.trim(),
        price: num("price"), basis: form.basis.value, sleeps: Math.max(1, num("sleeps") || state.friends.length),
        nights: num("nights"), skiDays: form.kind.value === "pack" ? num("skiDays") : 0,
        url: /^https?:\/\//.test(form.url.value.trim()) ? form.url.value.trim() : "", note: form.note.value.trim(),
        base: form.base?.value || "",
      };
      if (!(o.price > 0)) { form.price.focus(); return; }
      const old = state.offers.find(y => y.id === form.dataset.editing);
      if (old) {
        // keep its id (it may be the chosen stay) and where it is, unless the town changed
        const where = old.town === o.town ? old.where : undefined;
        Object.assign(old, o, { id: old.id, where });
        if (where === undefined) delete old.where;
        editingOffer = null; save(); render();
        if (old.town && old.where === undefined) locateStays();
        return;
      }
      form.reset(); // added: start the next one empty, so the redraw doesn't bring these values back
      state.offers.push(o); state.useOffer[x.r.id] = o.id; save(); render();
      if (o.town) locateStays();
    });
  }
  function costTable(x) {
    const r = x.r, c = x.cost, nights = state.nights;
    const L = c.liftInfo;
    // days grouped by price, e.g. 2 high-season days and 1 low-season day
    const groups = [];
    L.days.forEach(d => {
      const g = groups.find(x => Math.abs(x.price - d.price) < 0.005);
      g ? g.n++ : groups.push({ price: d.price, tier: d.tier, n: 1 });
    });
    const tierText = g => (g.tier === "high" || g.tier === "low" ? t("tier_" + g.tier) : "");
    const varies = !c.liftEstimated && (groups.length > 1 || L.days.some(d => d.tier !== "std"));
    const passLabel = c.liftEstimated ? t("passEst", { e: eur(c.dayPass) })
      : varies ? t("passAvg", { e: SKI.eurExact(Math.round(c.dayPass * 100) / 100) })
      : t("passDay", { p: SKI.eurExact(r.pass), kind: r.price.kind ? t("k_" + r.price.kind) : "" });
    let liftLine = t("liftPass", { n: state.days, p: passLabel });
    if (varies) {
      const list = groups.map(g => t("dayGroup", { n: g.n, p: SKI.eurExact(g.price), tier: tierText(g) })).join(", ");
      liftLine = t("liftMix", { n: state.days, list });
      if (L.guessed) liftLine += t(r.price.dynamic ? "liftDynNote" : "liftBusyNote");
    }
    if (L.factor < 0.995) liftLine += t("multiOff", { pct: Math.round((1 - L.factor) * 100) });
    if (L.oldSeason) liftLine += t("liftOldSeason", { from: L.oldSeason, to: L.tripSeason });
    const lines = [];
    if (c.offer?.kind === "pack") {
      lines.push([offerText(c.offer) + (fitNote(c.fit) ? ". " + fitNote(c.fit) : ""), c.pack]);
      if (c.extraDays) lines.push([t("moreDays", { n: c.extraDays, p: passLabel }), c.lift]);
      if (c.extraNights) lines.push([t("moreNights", { n: c.extraNights, e: eur(r.lodging) }), c.lodging]);
    } else {
      lines.push([liftLine, c.lift]);
      lines.push([c.offer ? t("lodgingOffer", { o: offerText(c.offer), e: eur(c.perNight) }) + (fitNote(c.fit) ? ". " + fitNote(c.fit) : "") : t("lodgingEst", { n: nights, e: eur(r.lodging) }), c.lodging]);
    }
    if (c.commute) lines.push([t("commuteLine", { n: state.days, km: c.offer.where.km < 10 ? c.offer.where.km.toFixed(1) : Math.round(c.offer.where.km) }), c.commute]);
    lines.push([t("carAvg"), x.routesReady ? c.travel - c.tolls : null]);
    lines.push([c.tollsReady || !x.routesReady ? t("tollsAvg") : t("tollsAvgLoading"), x.routesReady && c.tollsReady ? c.tolls : null]);
    return `<table class="tbl"><tbody>${lines.map(([l, v]) => `<tr><td>${esc(l)}</td><td class="num">${v == null ? "–" : eur(v)}</td></tr>`).join("")}</tbody>
      <tfoot><tr><td>${t("totalAbout")}</td><td class="num">${eur(c.total)}</td></tr></tfoot></table>`;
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
    if (isPhone()) { scrollMemo.card = 0; setView("card"); }
    else if (window.innerWidth < 1200) $("#ticket").scrollIntoView({ behavior: "smooth", block: "start" });
    else $(".ticket-col").scrollTop = 0;
  }

  // ---------- phones: one screen at a time, switched from the bottom bar ----------
  function setView(v, push = true) {
    if (view === v) return;
    if (view) scrollMemo[view] = window.scrollY;
    view = v;
    $(".layout").dataset.view = v;
    document.querySelectorAll("#phoneNav button").forEach(b => {
      if (b.dataset.go === v) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
    });
    if (push && isPhone()) history.pushState({ view: v }, "");
    window.scrollTo(0, scrollMemo[v] || 0);
    if (v === "resorts" && map) setTimeout(() => map.invalidateSize(), 0);
  }
  document.addEventListener("click", e => {
    const go = e.target.closest("[data-go]");
    if (go) setView(go.dataset.go);
  });
  window.addEventListener("popstate", e => { if (e.state?.view) setView(e.state.view, false); });
  phoneQuery.addEventListener("change", () => map && setTimeout(() => map.invalidateSize(), 0));
  document.addEventListener("click", e => {
    const tog = e.target.closest("[data-entries]");
    if (tog) {
      const id = tog.dataset.entries;
      openEntries.has(id) ? openEntries.delete(id) : openEntries.add(id);
      renderRanking();
      return;
    }
    const el = e.target.closest("[data-id]");
    if (el && (el.classList.contains("rank-row") || el.closest(".advisor"))) openRow(el);
  });
  document.addEventListener("keydown", e => {
    if ((e.key === "Enter" || e.key === " ") && e.target.classList?.contains("rank-row")) { e.preventDefault(); openRow(e.target); }
  });
  // a stay row opens its resort with that stay chosen, so the card's costs are that stay's
  function openRow(el) {
    if (el.dataset.offer && state.useOffer[el.dataset.id] !== el.dataset.offer) {
      state.useOffer[el.dataset.id] = el.dataset.offer; save(); render();
    }
    if (el.dataset.base != null) pickBase(el.dataset.id, el.dataset.base);
    select(el.dataset.id);
  }
  // drive to this way in; picking the one that already scores best just goes back to "best"
  function pickBase(id, baseId) {
    const x = rows.find(z => z.r.id === id);
    const auto = !baseId || (x?.bestEntry && x.bestEntry.base.id === baseId && !x.pickedBase);
    if (auto) delete state.useBase[id]; else state.useBase[id] = baseId;
    save(); render();
  }

  function renderTripLine() {
    const n = state.friends.length, c = state.cars.length;
    const end = SKI.addDays(state.start, state.days - 1);
    const range = state.days > 1 ? t("range", { a: dayLabel(state.start), b: dayLabel(end) }) : dayLabel(state.start);
    $("#tripLine").textContent = t("tripLine", { days: state.days, range, n, c });
    if (currentId) renderTripButton(); // an unnamed trip is called by its dates
    // planning a later season: say so where it's always in view
    const later = rows.meta?.laterSeason, pill = $("#seasonPill");
    pill.hidden = !later;
    if (later) {
      pill.innerHTML = `${icon("calendar")}${esc(t("seasonPill", { season: later.season }))}`;
      pill.dataset.tip = t("seasonPillTip", { season: later.season, now: later.now });
    }
  }

  // one-line summaries shown next to each settings heading, useful when the section is folded
  function renderSummaries() {
    const n = state.friends.length, c = state.cars.length, located = state.friends.filter(f => f.place).length;
    $("#sumWho").textContent = t("sumWho", { n, c, k: n - located });
    $("#sumWhen").textContent = t("sumWhen", { day: dayLabel(state.start), n: state.days, k: state.nights });
    const top = WEIGHTS.filter(([k]) => state.weights[k] > 0).sort((a, b) => state.weights[b[0]] - state.weights[a[0]]);
    const best = top.filter(([k]) => state.weights[k] === state.weights[top[0]?.[0]]).map(([, l]) => l.toLowerCase());
    $("#sumPrefs").textContent = best.length ? t("sumPrefs", { list: best.slice(0, 2).join(t("and")) + (best.length > 2 ? t("andMore") : ""), h: SKI.limitText(state) }) : t("nothingWeighted");
  }
  const openPanels = JSON.parse(localStorage.getItem("ski:panels") || "{}");
  document.querySelectorAll("details[data-panel]").forEach(d => {
    if (d.dataset.panel in openPanels) d.open = openPanels[d.dataset.panel];
    d.addEventListener("toggle", () => { openPanels[d.dataset.panel] = d.open; localStorage.setItem("ski:panels", JSON.stringify(openPanels)); });
  });

  function render() {
    rows = SKI.evaluate(state, data);
    const later = rows.meta?.laterSeason, tag = $("#snowTag");
    if (tag) { tag.hidden = !later; tag.textContent = t("snowPastOnly"); tag.dataset.tip = later ? t("snowPastOnlyTip", { season: later.season }) : ""; }
    renderStatus(); renderTripLine(); renderAdvisor(); renderRanking(); renderTicket(); renderMap(); renderSummaries();
    ensureTolls();
    const sel = SKI.RESORTS.find(r => r.id === selectedId);
    $("#navCardLabel").textContent = sel ? sel.name : t("navCard");
  }

  // ---------- trips menu, link prompts and undo ----------
  let toastTimer = null;
  /** A short message at the bottom of the screen, with optional buttons; it goes away by itself. */
  function toast(text, actions = [], ms = 8000) {
    const el = $("#toast");
    el.innerHTML = `<span>${esc(text)}</span>${actions.map((a, i) => `<button type="button" class="toast-btn" data-i="${i}">${esc(a.label)}</button>`).join("")}
      <button type="button" class="toast-close" aria-label="${esc(t("close"))}">×</button>`;
    el.hidden = false;
    const done = () => { clearTimeout(toastTimer); el.hidden = true; actions.forEach(a => a.onClose?.()); };
    el.querySelectorAll(".toast-btn").forEach(b => b.addEventListener("click", () => { const a = actions[b.dataset.i]; done(); a.run(); }));
    el.querySelector(".toast-close").addEventListener("click", done);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(done, ms);
  }
  // every change is saved as it happens, so switching just opens the other trip
  const switchTo = id => { openTrip(id); currentId = null; location.reload(); };
  const stamp = ms => new Date(ms).toLocaleString(SKI.LOCALE, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const currentMeta = () => tripList().find(x => x.id === currentId) || { id: currentId, start: state.start, days: state.days, name: "" };

  function renderTripButton() {
    const label = tripLabel(currentMeta());
    $("#tripBtnName").textContent = label;
    document.title = `${label} · ${t("appTitle")}`;
  }
  function renderTripMenu() {
    const meta = currentMeta(), name = $("#tripName");
    if (document.activeElement !== name) name.value = meta.name || "";
    name.placeholder = tripLabel({ ...meta, name: "" });
    const list = tripList().sort((a, b) => b.updated - a.updated);
    $("#tripList").innerHTML = list.map(m => {
      const here = m.id === currentId, label = tripLabel(m);
      return `<li class="trip-item${here ? " here" : ""}">
        <button type="button" class="trip-open" data-open="${esc(m.id)}"${here ? ' aria-current="true"' : ""}>
          <b>${esc(label)}</b><span>${esc(t("tripMeta", { days: m.days || 1, n: m.n || 0 }))}${here ? ` · ${esc(t("openNow"))}` : ""}</span></button>
        <button type="button" class="btn-remove" data-del="${esc(m.id)}" aria-label="${esc(t("delTripAria", { name: label }))}">${t("del")}</button></li>`;
    }).join("");
  }
  function deleteTrip(id) {
    const list = tripList(), meta = list.find(x => x.id === id);
    if (!meta) return;
    const wasOpen = id === currentId;
    sessionStorage.setItem(UNDO, JSON.stringify({ meta, plan: localStorage.getItem(tripKey(id)), wasOpen, at: Date.now() }));
    localStorage.removeItem(tripKey(id));
    writeTrips(list.filter(x => x.id !== id));
    if (wasOpen) {
      // open the most recently changed trip instead (a fresh one if this was the last)
      sessionStorage.removeItem(CURRENT); localStorage.removeItem(CURRENT);
      currentId = null; location.reload();
      return;
    }
    renderTripMenu();
    offerUndo();
  }
  /** After a delete (before or after the reload it may need): say so, with a way back. */
  function offerUndo() {
    const u = readJson(sessionStorage, UNDO);
    if (!u || Date.now() - u.at > 15000) { sessionStorage.removeItem(UNDO); return; }
    toast(t("tripDeleted", { name: tripLabel(u.meta) }), [{
      label: t("undo"),
      run: () => {
        localStorage.setItem(tripKey(u.meta.id), u.plan);
        writeTrips([...tripList().filter(x => x.id !== u.meta.id), u.meta]);
        if (!u.wasOpen) return renderTripMenu();
        // the blank trip made to stand in for the deleted one goes again, unless it was used meanwhile
        if (blankAt && currentMeta().updated === blankAt) {
          localStorage.removeItem(tripKey(currentId));
          writeTrips(tripList().filter(x => x.id !== currentId));
        }
        switchTo(u.meta.id);
      },
      onClose: () => sessionStorage.removeItem(UNDO),
    }]);
  }
  /** Save a link's plan as a trip of its own, next to the copy you already had, and open it. */
  function keepLinkAsCopy(n) {
    const id = tripId();
    storeTrip(id, migrate(n.plan), { name: t("fromLink", { name: tripLabel(n.mine) }), updated: n.meta.updated || Date.now() });
    switchTo(id);
  }
  function tellAboutLink(n) {
    if (n.kind === "added") return toast(t("tripAdded", { name: tripLabel(n.entry) }));
    const name = tripLabel(n.mine);
    if (n.kind === "same") return toast(t("tripSame", { name }));
    if (n.kind === "older") return toast(t("tripOlder", { name }), [{ label: t("openLinkCopy"), run: () => keepLinkAsCopy(n) }], 12000);
    // the link is newer than the copy here: ask
    const dlg = $("#tripDialog");
    dlg.innerHTML = `<h2>${esc(t("newerTitle", { name }))}</h2>
      <p>${esc(t("newerBody", { link: stamp(n.meta.updated), mine: stamp(n.mine.updated) }))}</p>
      <div class="form-actions"><button type="button" class="btn" data-act="update">${t("updateMine")}</button>
        <button type="button" class="btn btn-quiet" data-act="both">${t("keepBoth")}</button>
        <button type="button" class="btn btn-quiet" data-act="mine">${t("keepMine")}</button></div>`;
    dlg.querySelector('[data-act="update"]').addEventListener("click", () => {
      storeTrip(n.mine.id, migrate(n.plan), { name: n.meta.name || n.mine.name, updated: n.meta.updated });
      switchTo(n.mine.id);
    });
    dlg.querySelector('[data-act="both"]').addEventListener("click", () => keepLinkAsCopy(n));
    dlg.querySelector('[data-act="mine"]').addEventListener("click", () => dlg.close());
    dlg.showModal();
  }

  function initTrips() {
    const btn = $("#tripBtn"), menu = $("#tripMenu");
    const show = open => {
      menu.hidden = !open; btn.setAttribute("aria-expanded", String(open));
      if (open) renderTripMenu();
    };
    btn.addEventListener("click", () => show(menu.hidden));
    document.addEventListener("click", e => { if (!menu.hidden && !e.target.closest("#tripPicker")) show(false); });
    menu.addEventListener("keydown", e => { if (e.key === "Escape") { show(false); btn.focus(); } });
    $("#tripName").addEventListener("input", e => {
      storeTrip(currentId, state, { name: e.target.value.trim(), updated: Date.now() });
      renderTripButton(); renderTripMenu();
    });
    $("#tripList").addEventListener("click", e => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.del) deleteTrip(b.dataset.del);
      else if (b.dataset.open === currentId) show(false);
      else if (b.dataset.open) switchTo(b.dataset.open);
    });
    $("#newTrip").addEventListener("click", () => { const id = tripId(); storeTrip(id, defaults()); switchTo(id); });
    $("#dupTrip").addEventListener("click", () => {
      const id = tripId();
      storeTrip(id, JSON.parse(JSON.stringify(state)), { name: t("copyOf", { name: tripLabel(currentMeta()) }), updated: Date.now() });
      switchTo(id);
    });
    // another tab renamed, added or deleted a trip
    addEventListener("storage", e => { if (e.key === TRIPS) { renderTripButton(); if (!menu.hidden) renderTripMenu(); } });
    // a share link pasted into this tab only changes the hash: load it properly
    addEventListener("hashchange", () => { if (isLink(location.hash)) location.reload(); });
    renderTripButton();
    if (linkNote) tellAboutLink(linkNote);
    else offerUndo();
  }

  // ---------- keep your place across the reload a language change needs ----------
  const SCROLLERS = [".controls", ".main", ".ticket-col"];
  function keepPlace() {
    if (view) scrollMemo[view] = window.scrollY;
    sessionStorage.setItem("ski:ui", JSON.stringify({
      view, selectedId, cardTab, memo: scrollMemo, win: window.scrollY,
      cols: SCROLLERS.map(q => $(q)?.scrollTop || 0),
      panels: [...document.querySelectorAll("#ticket details")].map(d => d.open),
    }));
  }
  const place = JSON.parse(sessionStorage.getItem("ski:ui") || "null");
  sessionStorage.removeItem("ski:ui");
  if (place) { selectedId = place.selectedId; cardTab = place.cardTab || cardTab; Object.assign(scrollMemo, place.memo); }

  // ---------- boot ----------
  SKI.translatePage();
  tidyCars();
  initControls();
  initMap();
  renderFriends();
  renderCars();
  renderDates();
  render();
  setView(place?.view || (state.friends.some(f => f.place) ? "resorts" : "trip"), false);
  history.replaceState({ ...history.state, view }, "");
  if (place) {
    document.querySelectorAll("#ticket details").forEach((d, i) => { if (place.panels?.[i]) d.open = true; });
    // restore scroll now and again once late-loading content (forecast, routes) has settled the heights
    let touched = false;
    ["wheel", "touchstart", "keydown", "mousedown"].forEach(ev => addEventListener(ev, () => (touched = true), { once: true, passive: true }));
    const restore = () => {
      if (touched) return;
      SCROLLERS.forEach((q, i) => { const el = $(q); if (el) el.scrollTop = place.cols[i]; });
      window.scrollTo(0, place.win);
    };
    restore(); setTimeout(restore, 400); setTimeout(restore, 1500);
  }
  loadForecast();
  loadHistory();
  loadRoutes().then(fitMap);
  locateStays();
  if (isLink(location.hash)) history.replaceState(history.state, "", location.pathname);
  initTrips();
})();
