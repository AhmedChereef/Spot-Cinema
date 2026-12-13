# spotCinema — Cloudflare Workers v0.8.0

النسخة دي تنشر واجهة spotCinema على Cloudflare Workers. كل يوم GitHub Actions يشغّل كود Node.js علشان يجمع مواعيد السينمات وأسعارها من elCinema، وبعدين ينشر الواجهة مع ملف البيانات الجديد. تقدر تشتغل على المشروع باستخدام Claude Code. ابدأ من [دليل التشغيل والنشر](DEPLOY-CLOUDFLARE.md).

> Spot the right movie, time, place, and price.

A small Node.js wrapper around public elCinema pages. It converts current movies, cinema showtimes, locations, and ticket prices into JSON. The daily static snapshot lets the Arabic website show every collected cinema and price immediately without contacting elCinema during the user's visit. Arabic films use their Arabic elCinema titles while preserving `titleAr` and `titleEn`. The interface supports selecting several areas, displays the movie poster, ranks nearby cinemas, and finds the next available showing from the current time.

> This is an independent prototype. It is not affiliated with or endorsed by elCinema. Review elCinema's terms and obtain permission before commercial or high-volume use.

## Run it

Requirements: Node.js 24 LTS, as specified in `.nvmrc`.

```bash
npm ci
cp .env.example .env
npm start
```

Open <http://localhost:3000> to try the Arabic playground.

For responsible requests, edit `.env` and replace the default user agent with a real contact email:

```env
ELCINEMA_USER_AGENT=SpotCinemaPrototype/0.8.0 (+you@example.com)
```

## Build the fast daily snapshot

Run this once before opening the static website:

```bash
npm run snapshot
npm start
```

The generator stores up to seven available days in `public/data/snapshot.json`. Change the range if needed:

```bash
SNAPSHOT_DAYS=3 npm run snapshot
```

The write is atomic. The website displays the snapshot's last-update time and warns when the snapshot is over 36 hours old. The browser's refresh button checks for a newer deployed file.

Transient elCinema `502`, `503`, and `504` responses, connection errors, and timeouts are retried automatically up to five times. The default backoff is 1.5, 3, 6, then 12 seconds and can be adjusted with `REQUEST_MAX_ATTEMPTS` and `REQUEST_RETRY_BASE_MS`.

## Run daily without keeping CMD open

The included `.github/workflows/daily-snapshot.yml` workflow:

1. Runs automatically every day at 03:17 UTC.
2. Generates a fresh seven-day snapshot.
3. Publishes `public/` to Cloudflare Workers if the generated snapshot contains upcoming showtimes.
4. Can also be started manually from the Actions tab.

See [deployment instructions](DEPLOY-CLOUDFLARE.md) for the required Cloudflare secrets and the first workflow run. After a failed refresh, the previous deployment continues serving the last successful snapshot.

## Local Node API

These optional endpoints are available when you run `npm start`. The Cloudflare website reads the generated file at `/data/snapshot.json`.

### Health

```http
GET /api/health
```

### Movies currently playing in Egypt

```http
GET /api/movies
GET /api/movies?query=obsession
```

### Showtimes for a movie

```http
GET /api/movies/2097700/showtimes
GET /api/movies/2097700/showtimes?date=2026-07-18
```

### Showtimes with prices

```http
GET /api/movies/2097700/showtimes?date=2026-07-18&includePrices=true
```

The bulk endpoint can collect prices for multiple cinemas. The website reads the previously collected prices from the deployed snapshot.

### One cinema: prices and location

```http
GET /api/movies/2097700/theaters/3101119?date=2026-07-18
```

### Egypt cities and areas

```http
GET /api/locations
GET /api/locations/1/areas
```

Location names are returned in Arabic and English from elCinema's own cinema directory. No external map API or API key is needed for these dropdowns.

The **Use my location** button calculates distances inside the browser and filters cinemas within a 5, 10, 25, 50, or 100 km radius. The visitor's coordinates are not stored in the snapshot or sent to this application. Browser geolocation requires HTTPS or localhost; Cloudflare serves the production site over HTTPS.

The **Next showtime from now** button checks the current time in Cairo and searches every cached day for the selected movie. It respects the active city, area, or nearby-radius filter, then shows the cinema, ticket price, experience, distance, and the two next alternatives.

The v0.6.0 mobile-first interface adds a searchable poster gallery, date chips, a clearer location card, a highlighted best-showing recommendation, and compact cinema cards while preserving every collected showtime and ticket price. Starting with v0.6.2, the governorate and area filters are built from the cinemas that actually show the selected movie, with the separately collected location list used only for Arabic labels. This keeps the filters available even when the general locations request is incomplete.

Each cinema returns a `pricesStatus` value:

- `not_requested`: basic showtimes only.
- `available`: price and experience data were found.
- `not_listed`: the cinema did not list a price for that film/day.
- `unavailable`: the price request failed.
- `skipped_by_limit`: only returned when an optional `maxCinemas` limit is explicitly provided.

## Important behavior

- Schedule entries before 6:00 AM are treated as after-midnight sessions belonging to the previous cinema schedule day.
- The wrapper only accepts fixed elCinema routes; it does not proxy arbitrary URLs.
- The live API cache is in memory. The daily snapshot is a persistent static JSON file and does not require Redis.
- If one movie fails during a daily run, the snapshot records that failure and can publish the other successful movies. Publishing requires upcoming sessions.
- HTML structures can change. Parser tests catch expected structure, but a live health check is still useful.

## v0.8.0 notes

- Direct booking links are collected per movie and cinema from each theater page (`/en/booking/<movie>/<theater>/`); cinemas without one link to their elCinema page.
- `/theater/EG/` routes (Arabic and `/en/`) are verified against the live site; the legacy `/theater/1/` form is still accepted.
- The workflow reuses the last published snapshot for code deploys when collection fails (set the `SITE_URL` repository variable), and never republishes old data on the daily schedule.
- No preview snapshot is bundled. Real data is generated by the first workflow run or by `npm run snapshot`.

## Tests

```bash
npm test
npm run test:live
```

The regular tests use local HTML samples. The live test makes real requests to elCinema and should not be run repeatedly.

