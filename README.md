# Ski trip planner

A planner for a group of friends based in Spain to decide **when and where to go skiing**.
It ranks resorts in Spain, Andorra, the French Pyrenees and (optionally) the Alps by:

- **Snow amount**: live 16-day forecast and the last 60 days of snowfall at mid-mountain (Open-Meteo).
  When your dates are beyond the forecast, it uses what fell on those dates in past winters plus this
  season's snow so far, and tells you the date live forecasts will reach your trip.
- **Drive times**: real road routing for every friend's home town to every resort, queried live from
  [OSRM](https://project-osrm.org/) using OpenStreetMap roads. Nothing is estimated from straight-line distance.
  If routing is unavailable, the app says so instead of guessing.
- **Cars**: assign friends to cars and pick drivers. Each car is costed per km or from fuel price (€/L) and
  consumption (L/100 km). Routes go from the driver's home through each pickup, in the fastest order, to the resort.
  Every leg is a real OSRM route.
- **Cost per person**: lift pass × days, lodging × nights and each person's share of their car.
- **Snow certainty**: how many of the last 10 winters had good natural snow on your exact dates (Open-Meteo
  archive), plus credit for snowmaking. This matters in Spain, where winters vary a lot.
- **Size and quality**: km of pistes plus a rating. The rating is Skiresort.info's score (one worldwide 5-star
  scale with the same criteria for every resort), blended with our own: 80/20 when Skiresort.info tested the
  resort on site, 60/40 when its score is computed from facts only.
- **Crowds**: weekends, Spanish puentes, Christmas, Carnaval, Semana Santa and French school holidays.

Weight each factor with the sliders. The **Our read** panel gives written recommendations: the top pick
and why, near-ties, powder alerts, rain warnings, the fairest drive and the budget pick. Each resort's
card ("the ticket") shows the score breakdown, a snowfall chart, a drive table per friend and costs.

## Run it

There's no build step. Serve the folder and open it:

```sh
python -m http.server 8000
# then open http://localhost:8000
```

Opening `index.html` directly also works in most browsers.

## Share with friends

**Copy share link** puts the whole plan (friends, dates, weights) in the URL. When a friend opens it,
their planner loads your setup.

## Data sources and caveats

| What | Source | Cache |
|---|---|---|
| Drive time and distance | OSRM public demo server (`router.project-osrm.org`), table service | 30 days per home town |
| Town search | Nominatim (OpenStreetMap) | none |
| Snow and weather | Open-Meteo forecast API at mid-mountain elevation | 3 hours |
| Past 10 winters | Open-Meteo archive (ERA5), prebuilt into `js/history-data.js` by `node scripts/build-history.js` | rebuild once a year |
| Resort facts, prices, notes | `js/data.js`, hand-curated | n/a |

- OSRM durations assume free-flowing traffic and open roads. Snow on passes such as Bonaigua, Envalira
  or Portalet can add a lot of time.
- Lift prices were researched in December 2026 and each has a source link (`SKI.PRICES` in `js/data.js`).
  Prices the resort hasn't confirmed for 2026/27 are flagged, and resorts with no published price use a
  same-country median for comparison only, labelled as such. Lodging is a rough per-person figure.
- The model's snow depth doesn't know about snowmaking, so treat it as a natural-snow indicator.
- The OSRM and Nominatim public servers are for light use. That's fine for a group of friends; don't
  point heavy traffic at them.

## Project layout

```
index.html        page structure
css/styles.css    styles (light and dark)
js/data.js        resorts, lift prices with sources, snowmaking, crowd calendar, advice text
js/history-data.js  generated: daily snowfall for the last 10 winters
scripts/build-history.js  rebuilds history-data.js (slow on purpose, to respect API limits)
js/services.js    OSRM routing, Nominatim search, Open-Meteo forecast and caching
js/scoring.js     component scores and the 0–100 match
js/advisor.js     written recommendations
js/app.js         UI, map, persistence and share links
```
