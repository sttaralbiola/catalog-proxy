const express = require("express");
const app = express();
const PORT = process.env.PORT || 3000;

// Simple 5-minute cache para iwas 429 rate-limit sa Roblox
const cache = new Map();
const CACHE_TTL_MS = 5 * 60 * 1000;

app.get("/health", (_req, res) => res.json({ ok: true }));

app.get("/v1/search/items/details", async (req, res) => {
  const qs = new URLSearchParams(req.query).toString();
  const cacheKey = qs;
  const cached = cache.get(cacheKey);

  if (cached && Date.now() - cached.time < CACHE_TTL_MS) {
    return res.json(cached.data);
  }

  try {
    const target = `https://catalog.roblox.com/v1/search/items/details?${qs}`;
    const r = await fetch(target, {
      headers: {
        "Accept": "application/json",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"
      }
    });

    if (!r.ok) {
      return res.status(r.status).json({ error: `Roblox HTTP ${r.status}` });
    }

    const data = await r.json();
    cache.set(cacheKey, { data, time: Date.now() });
    res.json(data);
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

app.listen(PORT, () => console.log(`Proxy running on ${PORT}`));
