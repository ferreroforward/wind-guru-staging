// Wind Guru — report relay Worker.
//
// Turns a same-origin POST from the report popup in index.html into a
// GitHub issue on ferreroforward/wind-guru, labeled "wind-report" so
// scripts/apply-feedback.mjs picks it up exactly like a manually-filed
// issue-form report. This exists because GitHub Pages is a static site
// with no server of its own — this Worker is the one small piece of
// always-on infrastructure that lets a visitor submit a report with two
// numbers and no GitHub account, instead of being redirected to GitHub's
// issue form. See README.md next to this file for how to deploy it.

const OWNER = "ferreroforward";
const REPORTS_PER_HOUR = 20;
const REPO = "wind-guru-staging"; // STAGING VALUE

// Keep this in sync with the `spot` dropdown in
// .github/ISSUE_TEMPLATE/wind-report.yml and the spot ids in
// assets/spots.js — update all three if you add or rename a spot.
const VALID_SPOTS = [
  "squamish-spit", "porteau-cove", "jericho-spanish-banks", "garry-point",
  "boundary-bay", "white-rock-east", "crescent-beach", "tsawwassen-south",
  "erwin-park", "dundarave-pier", "ambleside", "cates-park",
];

// The site's own addresses (Dec 12 2026: windlocal.ca), always allowed on
// top of ALLOWED_ORIGIN (which may be a comma separated list). Replies name
// the asking page's address when it's one of these.
const SITE_ORIGINS = ["https://ferreroforward.github.io", "https://windlocal.ca", "https://www.windlocal.ca", "https://staging.windlocal.ca"];
function originAllowed(env, origin) {
  if (!origin) return false;
  const list = String(env.ALLOWED_ORIGIN || "").split(",").map(x => x.trim()).filter(Boolean);
  return SITE_ORIGINS.includes(origin) || list.includes(origin);
}

function corsHeaders(env) {
  return {
    "Access-Control-Allow-Origin": String(env.ALLOWED_ORIGIN || "https://ferreroforward.github.io").split(",")[0].trim(),
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };
}

function jsonResponse(body, status, env) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...corsHeaders(env) },
  });
}

// GET /reports (Nov 12 2026, the Now page's "latest on site report" and
// "view all"): the newest rider reports as plain fields, read with this
// Worker's token so riders on a shared phone network never hit GitHub's
// anonymous limit. Only checked fields are passed on (spot ids, numbers,
// known words): never names, notes or anything else from an issue.
// Cached for 2 minutes at the edge.
const REPORT_FIELDS = {
  "Spot": "spot", "Date": "date", "Time (approx, local)": "time",
  "Actual speed (kt)": "speed", "Actual gust (kt)": "gust", "Waves": "waves",
  "Weeds": "weeds", "Actual direction (optional)": "dir",
};
function parseReport(body) {
  const out = {};
  for (const m of String(body || "").matchAll(/###\s*([^\n]+?)\s*\n+([\s\S]*?)(?=\n###|$)/g)) {
    const key = REPORT_FIELDS[m[1].trim()];
    const val = m[2].trim();
    if (key && val && !/^_no response_$/i.test(val)) out[key] = val;
  }
  const num = (v, max) => { const x = Number(v); return isFinite(x) && x >= 0 && x <= max ? x : null; };
  const DIRS = ["N","NNE","NE","ENE","E","ESE","SE","SSE","S","SSW","SW","WSW","W","WNW","NW","NNW"];
  if (!VALID_SPOTS.includes(out.spot) || !/^\d{4}-\d{2}-\d{2}$/.test(out.date || "")) return null;
  const speed = num(out.speed, 80);
  if (speed == null) return null;
  return {
    spot: out.spot, date: out.date,
    time: /^\d{2}:\d{2}$/.test(out.time || "") ? out.time : null,
    speed, gust: num(out.gust, 90),
    dir: DIRS.includes(out.dir) ? out.dir : null,
    waves: ["flat", "chop", "waves", "good swell"].includes(out.waves) ? out.waves : null,
    weeds: ["none", "some", "lots"].includes(out.weeds) ? out.weeds : null,
  };
}
async function listReports(request, env, ctx) {
  const cache = caches.default;
  const key = new Request(new URL("/reports", request.url).toString());
  const hit = await cache.match(key);
  if (hit) return new Response(hit.body, { headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=60", ...corsHeaders(env) } });
  // Open reports only, never ones labelled "test" (Dec 13 2026 review):
  // closing an issue retires a report, the same as for calibration.
  const res = await fetch(`https://api.github.com/repos/${OWNER}/${REPO}/issues?labels=wind-report&state=open&sort=created&direction=desc&per_page=30`, {
    headers: { "Authorization": `Bearer ${env.GITHUB_TOKEN}`, "Accept": "application/vnd.github+json", "User-Agent": "wind-guru-report-worker" },
  });
  if (!res.ok) return jsonResponse({ error: "Could not load reports" }, 502, env);
  const issues = await res.json();
  const isTest = (i) => (i.labels || []).some((l) => /^test$/i.test(typeof l === "string" ? l : l?.name || ""));
  const reports = (Array.isArray(issues) ? issues : []).filter((i) => !i.pull_request && !isTest(i)).map((i) => {
    const r = parseReport(i.body);
    return r ? { ...r, posted_at: i.created_at } : null;
  }).filter(Boolean).slice(0, 25);
  const body = JSON.stringify({ updated_at: new Date().toISOString(), reports });
  const out = new Response(body, { headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=120" } });
  ctx?.waitUntil?.(cache.put(key, out.clone()));
  return new Response(body, { headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=60", ...corsHeaders(env) } });
}

function isNum(v, min, max) {
  return typeof v === "number" && isFinite(v) && v >= min && v <= max;
}

export default {
  _test: { parseReport },
  async fetch(request, env, ctx) {
    const res = await handleFetch(request, env, ctx);
    const origin = request.headers.get("Origin");
    if (!originAllowed(env, origin) || res.headers.get("Access-Control-Allow-Origin") === origin) return res;
    const h = new Headers(res.headers);
    h.set("Access-Control-Allow-Origin", origin);
    h.append("Vary", "Origin");
    return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
  },
};

async function handleFetch(request, env, ctx) {
  {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(env) });
    }
    if (request.method === "GET" && new URL(request.url).pathname.replace(/\/+$/, "") === "/reports") {
      return listReports(request, env, ctx);
    }
    if (request.method !== "POST") {
      return jsonResponse({ error: "POST only" }, 405, env);
    }

    // Only the site's own pages may file reports (Dec 13 2026 review: any
    // POST from anywhere used to become a public issue).
    if (!originAllowed(env, request.headers.get("Origin"))) {
      return jsonResponse({ error: "Not allowed" }, 403, env);
    }

    let data;
    try {
      data = await request.json();
    } catch {
      return jsonResponse({ error: "Invalid JSON" }, 400, env);
    }

    const { spot, date, time, forecast_speed, actual_speed, actual_gust, wave_size, wind_dir, forecast_dir, weeds } = data || {};

    // --- Validation. Every field here is untrusted, public-internet input
    // — this is the one place standing between an anonymous POST and a
    // real issue getting filed on the repo, so it's deliberately strict
    // rather than trying to be forgiving. ---
    if (!VALID_SPOTS.includes(spot)) {
      return jsonResponse({ error: "Unknown spot" }, 400, env);
    }
    if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return jsonResponse({ error: "Invalid date" }, 400, env);
    }
    if (time != null && time !== "" && !/^\d{2}:\d{2}$/.test(time)) {
      return jsonResponse({ error: "Invalid time" }, 400, env);
    }
    if (!isNum(actual_speed, 0, 80)) {
      return jsonResponse({ error: "actual_speed must be a number 0-80" }, 400, env);
    }
    if (actual_gust != null && !isNum(actual_gust, 0, 90)) {
      return jsonResponse({ error: "actual_gust must be a number 0-90" }, 400, env);
    }
    // Optional, for tuning the swell index (added Sep 2026).
    const WAVE_SIZES = ["flat", "chop", "waves", "good swell"];
    if (wave_size != null && wave_size !== "" && !WAVE_SIZES.includes(wave_size)) {
      return jsonResponse({ error: "Unknown wave_size" }, 400, env);
    }
    // Optional wind direction (added Oct 2026): where the rider says it blew
    // from, and the forecast's direction for that hour, both one of the 16
    // compass points.
    const DIRECTIONS = ["N","NNE","NE","ENE","E","ESE","SE","SSE","S","SSW","SW","WSW","W","WNW","NW","NNW"];
    if (wind_dir != null && wind_dir !== "" && !DIRECTIONS.includes(wind_dir)) {
      return jsonResponse({ error: "Unknown wind_dir" }, 400, env);
    }
    const forecastDir = DIRECTIONS.includes(forecast_dir) ? forecast_dir : null;
    // Optional weeds in the water (added Oct 2026, Guillermo after a weedy
    // easterly session at Boundary Bay).
    const WEEDS = ["none", "some", "lots"];
    if (weeds != null && weeds !== "" && !WEEDS.includes(weeds)) {
      return jsonResponse({ error: "Unknown weeds" }, 400, env);
    }
    // Loose sanity window (30 days back, 1 day forward) so this can't be
    // used to backdate/postdate junk far outside anything the calibration
    // pipeline (scripts/apply-feedback.mjs) would treat as a real report.
    const reportDate = new Date(`${date}T00:00:00Z`);
    const now = Date.now();
    const THIRTY_DAYS_MS = 30 * 24 * 3600 * 1000;
    const ONE_DAY_MS = 24 * 3600 * 1000;
    if (!isFinite(reportDate.getTime()) || reportDate.getTime() < now - THIRTY_DAYS_MS || reportDate.getTime() > now + ONE_DAY_MS) {
      return jsonResponse({ error: "Date out of range" }, 400, env);
    }

    const forecastText = forecast_speed !== "" && forecast_speed != null && isFinite(Number(forecast_speed))
      ? String(Number(forecast_speed))
      : "_No response_";

    // Body format mirrors exactly what GitHub renders from
    // .github/ISSUE_TEMPLATE/wind-report.yml ("### Label\n\nvalue\n\n") so
    // scripts/apply-feedback.mjs's extractField() parses issues from this
    // Worker and issues filed by hand through the GitHub form identically.
    const body = [
      "### Spot", "", spot, "",
      "### Date", "", date, "",
      "### Time (approx, local)", "", time || "_No response_", "",
      "### Forecasted speed (kt)", "", forecastText, "",
      "### Actual speed (kt)", "", String(actual_speed), "",
      "### Actual gust (kt)", "", actual_gust != null ? String(actual_gust) : "_No response_", "",
      "### Waves", "", wave_size ? wave_size : "_No response_", "",
      "### Weeds", "", weeds ? weeds : "_No response_", "",
      "### Actual direction (optional)", "", wind_dir ? wind_dir : "_No response_", "",
      "### Forecasted direction (optional)", "", forecastDir ? forecastDir : "_No response_", "",
      "### Notes — any idea why it differed?", "", "Submitted via the in-page report popup.", "",
    ].join("\n");

    const title = `Wind report: ${spot} ${date}${time ? " " + time : ""}`;

    // A hidden "website" field people never see: a bot that fills it gets a
    // quiet ok and nothing is filed (Dec 13 2026 review).
    if (typeof data?.website === "string" && data.website.trim()) {
      return jsonResponse({ ok: true }, 200, env);
    }
    // At most REPORTS_PER_HOUR new reports an hour in all, so nobody can
    // flood the site (each report also starts a forecast run).
    try {
      const since = new Date(Date.now() - 3600000).toISOString();
      const recent = await fetch(`https://api.github.com/repos/${OWNER}/${REPO}/issues?labels=wind-report&state=all&since=${since}&per_page=100`, {
        headers: { "Authorization": `Bearer ${env.GITHUB_TOKEN}`, "Accept": "application/vnd.github+json", "User-Agent": "wind-guru-report-worker" },
      });
      if (recent.ok) {
        const list = await recent.json();
        const n = (Array.isArray(list) ? list : []).filter((i) => !i.pull_request && Date.parse(i.created_at) >= Date.now() - 3600000).length;
        if (n >= REPORTS_PER_HOUR) return jsonResponse({ error: "Lots of reports this hour. Please try again a bit later." }, 429, env);
      }
    } catch { /* can't check: let it through */ }

    const ghRes = await fetch(`https://api.github.com/repos/${OWNER}/${REPO}/issues`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${env.GITHUB_TOKEN}`,
        "Accept": "application/vnd.github+json",
        "Content-Type": "application/json",
        // GitHub's API requires a User-Agent on every request.
        "User-Agent": "wind-guru-report-worker",
      },
      body: JSON.stringify({ title, body, labels: ["wind-report"] }),
    });

    if (!ghRes.ok) {
      const errText = await ghRes.text().catch(() => "");
      console.log("GitHub issue creation failed:", ghRes.status, errText);
      return jsonResponse({ error: "Could not file report" }, 502, env);
    }

    const issue = await ghRes.json();
    return jsonResponse({ ok: true, issue_number: issue.number }, 200, env);
  }
}
