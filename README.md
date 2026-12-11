# Morning Market Dashboard

A two-tab morning market dashboard (daily macro pulse; holdings & watchlist).

- Macro and market figures are an embedded snapshot from FRED, BLS, ISM (via PR Newswire), the Federal Reserve and Yahoo Finance, each labelled with its date and source.
- Live ETF quotes come from Finnhub when a viewer enters their own API key under **Live data settings**. The key is stored only in that viewer's browser and is never part of this repository.
- USD/SGD is fetched from the MAS API when it is reachable; otherwise the snapshot is shown.
- Watchlist and portfolio figures are sample data.

## Netlify (live quotes without exposing the key)

`netlify/functions/market.mjs` serves `/api/market`: it fetches Finnhub quotes using the `FINNHUB_API_KEY` environment variable and the MAS USD/SGD rate on the server. The page calls it first and falls back to a browser-saved key, then to the embedded snapshot.

Setup: Netlify → Add new site → Import an existing project → GitHub → this repo (no build command; publish directory `.`). Then Site configuration → Environment variables → add `FINNHUB_API_KEY`, and trigger a redeploy.
