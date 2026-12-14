# Ski trip planner

A planner for a group of friends based in Spain to decide **when and where to go skiing**.
It ranks resorts in Spain, Andorra, the French Pyrenees and (optionally) the French Alps by:

- **Snow amount**: live 16-day forecast and the last 60 days of snowfall at mid-mountain (Open-Meteo).
  When your dates are beyond the forecast, it uses what fell on those dates in past winters plus this
  season's snow so far, and tells you the date live forecasts will reach your trip.
- **Drive times**: real road routing for every friend's home town to every resort, queried live from
  [OSRM](https://project-osrm.org/) using OpenStreetMap roads. Nothing is estimated from straight-line distance.
  If routing is unavailable, the app says so instead of guessing. Big areas have several ways in (`SKI.BASES` in
  js/data.js: Formigal's Sextas, Anayet and Portalet; Grandvalira from Encamp to Pas de la Casa; and so on),
  hand-picked from OpenStreetMap's ski car parks and base villages. Formigal and Panticosa share a ticket but are
  25 minutes apart by road, so they're two resorts with the same lift prices. Each way in is scored like a resort of its own
  (its drive, its travel cost and tolls); the resort's row uses the best one, unfolds to show the others, and a click
  on one, or on its chip in the resort's card, makes the cars go there instead. The "By way in" view ranks every way
  in as its own row, mixed in with the resorts that have one.
- **Cars**: assign friends to cars and pick drivers. Each car is costed per km or from fuel price (€/L) and
  consumption (L/100 km). Routes go from the driver's home through each pickup, in the fastest order, to the resort.
  Every leg is a real OSRM route. The longest drive is set for the trip, and a car can set its own (lower for friends who
  mind long drives, higher for those used to them): a resort is out when any car would go over its limit. The limit
  only rules resorts out; it doesn't change scores. A car can also set how much it cares about short drives (0–5, the
  trip's "Short drives" weight by default). Each car's drive is scored for its own people (their average time and the
  car's whole run), and the drive part blends the cars' scores, each counted by its people and how much it cares;
  "Short drives" then weighs as much as the people going care on average.
- **Lift passes**: adult day prices researched from each resort's own tariff page (December 2026), with the source
  and whether it's confirmed for 2026/27. Where a resort charges by date, each trip day gets its own price:
  official high/low-season calendars where published, weekends and holidays as high season where the calendar
  isn't readable, and for dynamic pricing (Aramón, Sierra Nevada, Chamonix) a price between the published low and
  high ends set by how busy the day is (marked as an estimate). Published multi-day prices become a discount.
- **Tolls**: which roads on each route are tolled comes from OpenStreetMap, routed by FOSSGIS's public
  [Valhalla](https://valhalla1.openstreetmap.de) server (no key, one request a second, cached 30 days), made to follow
  OSRM's route through points along it, so tolls are for the same roads as the drive time. Prices are ours
  (`SKI.TOLLS` in js/data.js): fixed prices for Catalonia's barriers and the Cadí, Vallvidrera, Envalira and
  Puymorens tunnels, € per km for roads we've priced (AP-68 by section, AP-15, A64, A61, A9, A7, A54 and A8 (ASF);
  A43, A430, A41, A48, A49 and A410 (AREA); A40 (ATMB); A51 (Escota)), and the country's average rate for any other
  toll road. Each stretch is one road, and each item names its operator so prices are easy to look up. Tolls are
  per car, there and back, split among its passengers.
- **Cost per person**: lift passes, lodging × nights (set on its own, one per ski day by default) and each person's share of their car. If you add an
  apartment or a lodging + lift pass pack you found (priced per person or for the whole place), costs use the
  cheapest one, or the one you pick, instead of our estimate. A stay's town is found on the map (Nominatim). Once it is, the cars drive from home
  to the stay rather than to the lifts, and from the stay to its way in every ski day (OSRM): the nearest one, or the
  one the group says the stay is for; that daily drive
  is added to the stay's cost, and each stay in the "With stays" ranking has its own drive and travel cost. A bed badge marks
  resorts where you've found a stay, and the "With stays" switch ranks the stays themselves.
- **Snow certainty**: how many of the last 10 winters had good natural snow on your exact dates (Open-Meteo
  archive), plus credit for snowmaking. This matters in Spain, where winters vary a lot.
- **Size and quality**: km of slopes by colour plus a rating. Totals and red/black km come from Skiresort.info. Its
  "easy" km are split into green and blue using the ratio of runs mapped in OpenStreetMap (via OpenSkiMap). The rating is Skiresort.info's score (one worldwide 5-star
  scale with the same criteria for every resort), blended with our own: 80/20 when Skiresort.info tested the
  resort on site, 60/40 when its score is computed from facts only.
- **Later seasons**: plan a trip any season ahead. Holidays that aren't published yet are estimated from the
  nearest season that has them (fixed dates keep their day, Easter holidays follow Easter, school breaks keep
  their weekdays) and marked "estimated"; lift prices and their calendars repeat the last published season's,
  and the cost table says so.
- **Quiet days**: weekends, puentes, and the official public and school holidays of the regions that fill each
  resort. The holiday dates are sourced. Which regions count for each resort, and how busy they make it, is our
  estimate. A busy-days calendar on each resort's card lets you pick a quieter start.

Weight each factor with the sliders. The **Our read** panel gives written recommendations: the top pick
and why, near-ties, powder alerts, rain warnings, the fairest drive and the budget pick.

On a wide screen the page has three columns that scroll on their own: settings (folding sections that
show a one-line summary when closed), the map and ranking, and the selected resort's card ("the ticket").
The card has tabs: Overview (slopes, notes, score breakdown), Snow (past winters and forecast),
Dates & crowds (a busy-days calendar; click a day to move the trip) and Trip & cost (cost, places to
stay, drives). Tablets stack the columns. Phones show one screen at a time, switched from a bottom bar: Trip
(settings), Ranking (map and list) and the selected resort's card. Tapping a resort opens its card,
the phone's back button goes to the previous screen, each screen keeps its scroll position, and one
finger scrolls the page instead of dragging the map (pinch still zooms). On phones the ticket's stub
becomes a band across the top.

The page is in English, Spanish and Catalan. It follows the browser's language, and the EN / ES / CA switch
in the header overrides it (remembered in this browser). Dates, euros and holiday names follow the language.
In the ranking, blue pills flag a good natural base right now (40 cm or more at mid-mountain in the
model; "deep" from 100 cm) and powder: 20 cm or more of new snow around your dates, or in the next 7 days
when your dates are beyond the forecast. Snow certainty is shown as a coloured badge that always carries its word (snow-sure, usually good snow, a
gamble), and resorts show their site icon and country flag.
Each car has its own colour (up to six, then grey), shown on its card, on its people's rows, on the map
pins and in the trip tables; a car keeps its colour when others are removed. Light and dark follow the
device, and the switch in the header can force either (remembered in this browser).

The faint contour lines are the real Pyrenees (the whole range in the header, the
Aneto–Posets massif in the settings rail and on the ticket stub), drawn from open elevation data,
smoothed into curves. Dark surfaces get white lines and pale ones navy lines, so both themes carry
contours in the same places.

## Run it

There's no build step. Everything the browser needs is in `src/`; serve that folder and open it:

```sh
python -m http.server 8000 -d src
# then open http://localhost:8000
```

Opening `src/index.html` directly also works in most browsers.

`src/` is the only folder meant to be published (the scripts and this README stay out of the site). On
GitHub Pages it is served as a submodule of the personal site, published under `/ski/`.

## Share with friends

**Copy share link** puts the whole plan (friends, cars, dates, weights, places you found, ways in you picked) in the URL,
along with the trip's name, an id and when it was last changed. When a friend opens it, it's added to their trips; nothing
of theirs is overwritten. If they already have that trip (they opened an earlier link, or it's their own trip coming back
edited), a newer link asks whether to update their copy, keep both, or keep theirs; an older or identical link just opens
their copy. A link is a snapshot, not a live document: edit, then send a new link.

Links are compressed (`#z=`: the plan's JSON, deflated with the browser's `CompressionStream` and base64url-encoded),
which makes a typical plan with a few stays about a third of the length, short enough for a QR code. Older `#plan=`
links (plain base64 JSON) still open, and a browser without `CompressionStream` makes those instead.

## Several trips

The planner keeps any number of trips in the browser (`localStorage`: the list in `ski:trips`, each plan in
`ski:trip:<id>`). The trip button beside the title switches between them, renames the open one (unnamed trips go by their
dates), starts a new one, duplicates the open one (to try other dates or another group), and deletes them, with a
few seconds to undo. Each tab remembers which trip it has open. Plans saved before trips existed become the first trip.

## Data sources and caveats

| What | Source | Cache |
|---|---|---|
| Drive time and distance | OSRM public demo server (`router.project-osrm.org`), table service, to every way into every resort and every stay found | 30 days per home town |
| Ways into big areas | Ski car parks and base villages from OpenStreetMap (Nominatim), hand-picked into `SKI.BASES` in `src/js/data.js`, each checked to sit on a road | n/a |
| Tolled roads | FOSSGIS's public Valhalla server (`valhalla1.openstreetmap.de`), made to follow OSRM's route; prices in `SKI.TOLLS` | 30 days per trip |
| Official piste maps | Each resort's own file (or its tourist office's), in `SKI.PISTE_MAPS` in js/data.js, checked December 2026: images open in a zoomable viewer (Leaflet, loaded only when opened, sent without a referrer since some resorts refuse other sites), PDFs in a frame (in a new tab where the server forbids framing, and always on phones). Only static maps, each checked to show the whole area (the Portes du Soleil has one per sector). 40 of 44 resorts; the rest link Skiresort.info's page of their map | Browser cache |
| Piste map (OpenStreetMap) | OpenStreetMap base tiles with OpenSnowMap's pistes-only overlay (`tiles.opensnowmap.org`, CC-BY-SA, used with their credit and no bulk download) | Browser cache |
| Town search | Nominatim (OpenStreetMap) | none |
| Snow and weather | Open-Meteo forecast API at mid-mountain elevation | 3 hours |
| Past 10 winters | Open-Meteo archive (ERA5), prebuilt into `src/js/history-data.js` by `node scripts/build-history.js` | rebuild once a year |
| Slopes by difficulty, lifts, altitude | Skiresort.info (`SKI.FACTS` in `src/js/data.js`) | n/a |
| Contour backgrounds | AWS Terrain Tiles (Mapzen; SRTM, EU-DEM), traced into `src/img/*.svg` by `node scripts/build-topo.js` | static |
| Green vs blue split | OpenStreetMap run tags via OpenSkiMap.org, prebuilt into `src/js/slopes-data.js` by `node scripts/build-slopes.js` | rebuild each season |
| Public and school holidays | OpenHolidays API (Spain, Andorra and France public holidays; French and Andorran school holidays), the BOE for Spain's 2027 public holidays, and each Spanish region's school calendar. Prebuilt into `src/js/holidays-data.js` by `node scripts/build-holidays.js 2026 2027`, one or more seasons, each recording which parts are real | rebuild each season |
| Resort notes, prices | `src/js/data.js`, hand-curated; Spanish and Catalan versions in `src/js/i18n-content.js` | n/a |
| Resort icons | Each resort's own site icon, fetched once by `node scripts/build-logos.js` into `src/img/logos/` | static |

- OSRM durations assume free-flowing traffic and open roads. Snow on passes such as Bonaigua, Envalira
  or Portalet can add a lot of time.
- Lift prices were researched in December 2026 and each has a source link (`SKI.PRICES` in `src/js/data.js`).
  Prices the resort hasn't confirmed for 2026/27 are flagged, and resorts with no published price use a
  same-country median for comparison only, labelled as such. Lodging is a rough per-person figure.
- Spanish school holidays aren't in any API. The 2026/27 dates in `scripts/build-holidays.js` come from regional
  calendars and press summaries; each has its source. Asturias and Cantabria are missing, and País Vasco schools
  set their own dates around a minimum range. Update them each season.
- Skiresort.info sorts slopes into easy, intermediate and difficult (green + blue, red, black here). The green/blue
  split uses OpenStreetMap's ratio for each area, so it's approximate and only as good as the map.
- The model's snow depth doesn't know about snowmaking, so treat it as a natural-snow indicator.
- The ways into big areas are hand-picked: the ones that change the drive are there, not every car park.
- The OSRM, Valhalla and Nominatim public servers are for light use. That's fine for a group of friends; don't
  point heavy traffic at them.

## Project layout

```
src/                  the published site
  index.html          page structure
  css/styles.css      styles (light and dark)
  img/                favicon, contour backgrounds, resort icons (img/logos/)
  js/i18n.js          language detection, the EN / ES / CA switch and all interface text
  js/i18n-content.js  Spanish and Catalan resort notes, guide, monthly tips and price notes
  js/data.js          resorts and their ways in, slopes, ratings, lift prices with sources, tolls, snowmaking, holiday catchments, advice text
  js/logos-data.js    generated: which resorts have an icon in img/logos/
  js/history-data.js  generated: daily snowfall for the last 10 winters
  js/holidays-data.js generated: public and school holidays for the seasons with published dates
  js/slopes-data.js   generated: run km by colour from OpenStreetMap, for the green/blue split
  js/services.js      OSRM routing, Valhalla tolls, Nominatim search, Open-Meteo forecast and caching
  js/scoring.js       component scores and the 0–100 match
  js/advisor.js       written recommendations
  js/app.js           UI, map, persistence and share links
scripts/              build scripts, not published; they write into src/
  build-history.js    rebuilds src/js/history-data.js (slow on purpose, to respect API limits)
  build-holidays.js   rebuilds src/js/holidays-data.js
  build-slopes.js     rebuilds src/js/slopes-data.js
  build-topo.js       rebuilds the contour backgrounds in src/img/
  build-logos.js      fetches resort icons into src/img/logos/
```
