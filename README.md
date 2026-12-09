# Ski trip planner

A planner for a group of friends based in Spain to decide **when and where to go skiing**.
It ranks resorts in Spain, Andorra, the French Pyrenees and (optionally) the Alps by:

- **Snow**: live 16-day forecast and the last 7 days of snowfall at mid-mountain (Open-Meteo),
  plus each resort's typical snow for the month when your dates are beyond the forecast.
- **Drive times**: real road routing for every friend's home town to every resort, queried live from
  [OSRM](https://project-osrm.org/) using OpenStreetMap roads. Nothing is estimated from straight-line distance.
  If routing is unavailable, the app says so instead of guessing.
- **Cost per person**: lift pass × days, lodging × nights and a fuel/car share from the real route distance.
- **Size and quality**: km of pistes plus our own rating.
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
| Resort facts, prices, notes | `js/data.js`, hand-curated | n/a |

- OSRM durations assume free-flowing traffic and open roads. Snow on passes such as Bonaigua, Envalira
  or Portalet can add a lot of time.
- Lift and lodging prices are approximate 2025/26 window prices; buying online is usually cheaper. Edit
  `js/data.js` to update them.
- The model's snow depth doesn't know about snowmaking, so treat it as a natural-snow indicator.
- The OSRM and Nominatim public servers are for light use. That's fine for a group of friends; don't
  point heavy traffic at them.

## Project layout

```
index.html        page structure
css/styles.css    styles (light and dark)
js/data.js        resorts, month snow curves, crowd calendar, advice text
js/services.js    OSRM routing, Nominatim search, Open-Meteo forecast and caching
js/scoring.js     component scores and the 0–100 match
js/advisor.js     written recommendations
js/app.js         UI, map, persistence and share links
```
