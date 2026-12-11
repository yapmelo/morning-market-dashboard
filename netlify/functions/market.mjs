// Server-side fetch of live quotes for the dashboard.
// Finnhub key comes from the FINNHUB_API_KEY environment variable set in Netlify; it is never sent to the browser.
const SYMBOLS = ["SPY", "QQQ", "EWS", "HYG", "GLD", "USO"];
const MAS_FX_URL =
  "https://eservices.mas.gov.sg/api/action/datastore/search.json?resource_id=95932927-c8bc-4e7a-b484-68a66a24edfe&limit=2&sort=end_of_day%20desc";

async function getJSON(url, ms = 8000) {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), ms);
  try {
    const r = await fetch(url, { signal: c.signal, headers: { "User-Agent": "morning-market-dashboard" } });
    if (!r.ok) throw new Error("HTTP " + r.status);
    if (!(r.headers.get("content-type") || "").includes("json")) throw new Error("not JSON (site may be in maintenance)");
    return await r.json();
  } catch (e) {
    throw new Error(e.name === "AbortError" ? "timed out" : e.message || "failed");
  } finally {
    clearTimeout(t);
  }
}

export default async () => {
  const key = (globalThis.Netlify?.env?.get?.("FINNHUB_API_KEY") ?? process.env.FINNHUB_API_KEY ?? "").trim();
  const out = { at: new Date().toISOString(), via: "server", quotes: {}, fx: null, err: {} };

  const fx = getJSON(MAS_FX_URL)
    .then((j) => {
      const [a = {}, b = {}] = j?.result?.records || [];
      const v = parseFloat(a.usd_sgd), pv = parseFloat(b.usd_sgd);
      if (!(v > 0)) throw new Error("no usd_sgd field in MAS response");
      out.fx = { v, pv: pv > 0 ? pv : null, date: a.end_of_day || "" };
    })
    .catch((e) => { out.err.mas = e.message; });

  const quotes = key
    ? Promise.all(
        SYMBOLS.map((s) =>
          getJSON(`https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(s)}&token=${encodeURIComponent(key)}`)
            .then((d) => {
              if (!(d && d.c > 0)) throw new Error("empty quote");
              out.quotes[s] = { price: d.c, change: d.d, changePct: d.dp, prevClose: d.pc, t: d.t };
            })
            .catch((e) => { out.err.finnhub = e.message; })
        )
      )
    : Promise.resolve((out.err.finnhub = "FINNHUB_API_KEY is not set in Netlify"));

  await Promise.all([fx, quotes]);
  return new Response(JSON.stringify(out), {
    headers: { "content-type": "application/json", "cache-control": "public, max-age=30" },
  });
};

export const config = { path: "/api/market" };
