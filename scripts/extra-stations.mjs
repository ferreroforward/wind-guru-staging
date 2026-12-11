// Two local stations added Oct 20 2026 at Guillermo's request, and the
// Crescent Beach Ocean station in Boundary Bay (Dec 9 2026, history only).
//
// 1. Jericho Sailing Centre's own Davis Vantage Pro2 on the beach
//    (jsca.bc.ca/services/weather). Its WeatherLink export
//    jsca.bc.ca/main/downld02.txt holds about the last 34 hours, one row
//    per 30 minutes: average wind and the highest gust in that half hour
//    (knots, steps of 0.87 because the sensor counts whole mph), direction,
//    temperature (°C) and pressure (hPa). The time on a row is the END of
//    its half hour, Pacific time. The English Bay buoy is open water well
//    off the beach: on Oct 20 at 7am to 8am it read W 12 to 14 while the
//    beach was under 1kt.
//
// 2. The "Shipping Terminal Sensor" at the head of Howe Sound, as published
//    by Kiteloop (kiteloop.vercel.app, a Squamish forecasting tool) at
//    /api/spit-wind-nowcast: 5 minute lull, average and gust in km/h with a
//    direction, about the last 24 hours. The Spit meter is off from mid
//    September to April, so this is the live Squamish reading until then.
//
// Both files only keep a day or so, so every forecast run also appends the
// readings to our own history (data/jsca-history.json,
// data/squamish-terminal-history.json) for scoring and learning later.
// Nothing here is used to change a forecast number yet.

import { readFile, writeFile } from "node:fs/promises";
import { DEG_LABELS } from "../assets/spots.js";

export const JSCA_URL = "https://jsca.bc.ca/main/downld02.txt";
export const JSCA_PAGE = "https://jsca.bc.ca/services/weather/";
export const KITELOOP_URL = "https://kiteloop.vercel.app/api/spit-wind-nowcast";
export const KITELOOP_PAGE = "https://kiteloop.vercel.app/";
const KMH_TO_KT = 0.539957;
const HISTORY_DAYS = 180;
const HALF_HOUR_MS = 30 * 60 * 1000;
const UA = { "User-Agent": "wind-guru-agent/1.0 (ferreroforward.github.io/wind-guru)" };

const r1 = (x) => Math.round(x * 10) / 10;

// Pacific wall clock -> UTC epoch ms, DST aware.
function pacificParts(ms) {
  const f = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Vancouver", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const p = Object.fromEntries(f.formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
  return { y: +p.year, mo: +p.month, d: +p.day, h: +p.hour, mi: +p.minute };
}
export function pacificToUtcMs(y, mo, d, h, mi) {
  let guess = Date.UTC(y, mo - 1, d, h + 8, mi);
  for (let i = 0; i < 3; i++) {
    const p = pacificParts(guess);
    const diff = Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi) - Date.UTC(y, mo - 1, d, h, mi);
    if (!diff) break;
    guess -= diff;
  }
  return guess;
}
// Clock label shown on the site: BC time (fixed UTC-7 since Nov 2026), like
// every other station. The JSCA page's own times still parse with
// America/Vancouver above, because its clock follows the old rules
// (UTC-8 in winter); checked Nov 3 2026: reading age 8 min, label was an hour early.
const BC_HM = new Intl.DateTimeFormat("en-CA", { timeZone: "Etc/GMT+7", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
export function pacificHm(ms) {
  const p = Object.fromEntries(BC_HM.formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
  return `${p.hour}:${p.minute}`;
}
const labelToDeg = (l) => { const i = DEG_LABELS.indexOf(l); return i >= 0 ? i * 22.5 : null; };
const degToLabel = (deg) => (deg == null ? null : DEG_LABELS[Math.round(((deg % 360) + 360) % 360 / 22.5) % 16]);

// ---- Jericho Sailing Centre ----
export function parseJsca(text) {
  const rows = [];
  for (const line of text.split(/\r?\n/)) {
    const c = line.trim().split(/\s+/);
    if (c.length < 16 || !/^\d{1,2}\/\d{1,2}\/\d{2}$/.test(c[0])) continue;
    const tm = c[1].match(/^(\d{1,2}):(\d{2})([ap])$/);
    if (!tm) continue;
    const [mo, d, yy] = c[0].split("/").map(Number);
    let h = Number(tm[1]) % 12;
    if (tm[3] === "p") h += 12;
    const avg = parseFloat(c[7]), gust = parseFloat(c[10]);
    const dir = DEG_LABELS.includes(c[8]) ? c[8] : null; // "---" when calm
    const temp = parseFloat(c[2]), bar = parseFloat(c[15]);
    if (!isFinite(avg)) continue;
    rows.push({
      // BC time, fixed UTC-7 (Dec 11 2026). The console followed the old
      // rules (UTC-8 in winter) until about 2:30pm on Nov 6 2026, when its
      // clock moved an hour ahead (a 90 minute gap in the history); since
      // then reading it with America/Vancouver put every reading an hour
      // late. See fixJscaHistoryClock for the stored rows.
      atMs: Date.UTC(2000 + yy, mo - 1, d, h + 7, Number(tm[2])),
      avgKt: r1(avg),
      gustKt: isFinite(gust) ? r1(gust) : null,
      dir,
      dirDeg: labelToDeg(dir),
      tempC: isFinite(temp) ? temp : null,
      hpa: isFinite(bar) ? bar : null,
    });
  }
  return rows.sort((a, b) => a.atMs - b.atMs);
}

export async function fetchJscaRows(fetchFn = fetch) {
  const res = await fetchFn(JSCA_URL, { headers: UA });
  if (!res.ok) throw new Error(`JSCA ${res.status}`);
  return parseJsca(await res.text());
}

// ---- Squamish shipping terminal sensor (via Kiteloop) ----
export function parseKiteloop(json) {
  const s = Array.isArray(json?.series) ? json.series : [];
  return s.map((x) => ({
    atMs: Number(x.t) || Date.parse(x.time),
    lullKt: isFinite(x.lullKph) ? r1(x.lullKph * KMH_TO_KT) : null,
    avgKt: isFinite(x.avgKph) ? r1(x.avgKph * KMH_TO_KT) : null,
    gustKt: isFinite(x.gustKph) ? r1(x.gustKph * KMH_TO_KT) : null,
    dirDeg: isFinite(x.windDirDeg) ? x.windDirDeg : null,
  })).filter((x) => isFinite(x.atMs) && x.avgKt != null).sort((a, b) => a.atMs - b.atMs);
}

export async function fetchKiteloopRows(fetchFn = fetch) {
  const res = await fetchFn(KITELOOP_URL, { headers: UA });
  if (!res.ok) throw new Error(`Kiteloop ${res.status}`);
  return parseKiteloop(await res.json());
}

// 5 minute samples -> half hour rows ending on :00 and :30, like the JSCA
// file: mean of the averages, highest gust, lowest lull, speed weighted mean
// direction.
export function halfHourly(samples) {
  const buckets = new Map();
  for (const s of samples) {
    const end = Math.ceil(s.atMs / HALF_HOUR_MS) * HALF_HOUR_MS;
    (buckets.get(end) || buckets.set(end, []).get(end)).push(s);
  }
  return [...buckets.entries()].sort((a, b) => a[0] - b[0]).map(([end, list]) => {
    let u = 0, v = 0;
    for (const s of list) if (s.dirDeg != null) { const rad = (s.dirDeg * Math.PI) / 180; u += Math.sin(rad) * (s.avgKt || 0.1); v += Math.cos(rad) * (s.avgKt || 0.1); }
    const dirDeg = u || v ? Math.round(((Math.atan2(u, v) * 180) / Math.PI + 360) % 360) : null;
    return {
      atMs: end,
      avgKt: r1(list.reduce((a, s) => a + s.avgKt, 0) / list.length),
      gustKt: Math.max(...list.map((s) => s.gustKt ?? s.avgKt)),
      lullKt: Math.min(...list.map((s) => s.lullKt ?? s.avgKt)),
      dirDeg,
      samples: list.length,
    };
  });
}

// Live check object in the shape generate.mjs getOneLiveObservation expects.
// Kiteloop: the last 15 minutes (3 samples), so one gusty 5 minutes doesn't
// decide it. JSCA: the latest half hour row.
export function latestObservation(rows, { windowMs = 0 } = {}) {
  if (!rows.length) return null;
  const last = rows[rows.length - 1];
  const win = windowMs ? rows.filter((r) => r.atMs > last.atMs - windowMs) : [last];
  const avg = r1(win.reduce((a, r) => a + r.avgKt, 0) / win.length);
  const gust = Math.max(...win.map((r) => r.gustKt ?? r.avgKt));
  const dirDeg = last.dirDeg;
  return {
    time: pacificHm(last.atMs),
    ageMin: (Date.now() - last.atMs) / 60000,
    speedKt: avg,
    gustKt: gust,
    directionDeg: dirDeg,
    directionAbbr: degToLabel(dirDeg),
    directionLabel: avg === 0 && dirDeg == null ? "calm" : degToLabel(dirDeg),
  };
}

// ---- history files ----
export async function appendHistory(filePath, meta, rows, toRow) {
  let hist = null;
  try { hist = JSON.parse(await readFile(filePath, "utf8")); } catch { /* first run */ }
  const byTime = new Map((hist?.rows || []).map((r) => [r[0], r]));
  for (const r of rows) byTime.set(new Date(r.atMs).toISOString(), toRow(r));
  const cutoff = Date.now() - HISTORY_DAYS * 86400000;
  const kept = [...byTime.values()].filter((r) => Date.parse(r[0]) >= cutoff).sort((a, b) => (a[0] < b[0] ? -1 : 1));
  const out = { ...meta, updated_at: new Date().toISOString(), rows: kept };
  await writeFile(filePath, JSON.stringify(out));
  return { added: kept.length - (hist?.rows?.length || 0), total: kept.length };
}

// One time fix (Dec 11 2026) for the Jericho history: rows stored from
// 2026-11-07T00:00Z on were read an hour late (see parseJsca); move them back
// an hour and mark the file so it only happens once.
export const JSCA_CLOCK_FIX_FROM = "2026-11-07T00:00:00.000Z";
export async function fixJscaHistoryClock(filePath) {
  let hist;
  try { hist = JSON.parse(await readFile(filePath, "utf8")); } catch { return 0; }
  if (!hist || hist.clock_fixed_2026_12_11 || !Array.isArray(hist.rows)) return 0;
  let n = 0;
  const rows = hist.rows.map((r) => {
    if (r[0] < JSCA_CLOCK_FIX_FROM) return r;
    n++;
    return [new Date(Date.parse(r[0]) - 3600000).toISOString(), ...r.slice(1)];
  });
  const byTime = new Map(rows.map((r) => [r[0], r]));
  hist.rows = [...byTime.values()].sort((a, b) => (a[0] < b[0] ? -1 : 1));
  hist.clock_fixed_2026_12_11 = true;
  await writeFile(filePath, JSON.stringify(hist));
  return n;
}

export const JSCA_HISTORY_META = {
  source: "Jericho Sailing Centre Davis Vantage Pro2, " + JSCA_URL,
  interval_min: 30,
  note: "Time is the end of each half hour (UTC). Wind in knots: average and highest gust in the half hour. Rows from Nov 6 to Dec 11 2026 were moved back an hour on Dec 11 2026 (station clock change).",
  columns: ["end_utc", "avg_kt", "gust_kt", "dir_deg", "temp_c", "hpa"],
};
export const jscaRow = (r) => [new Date(r.atMs).toISOString(), r.avgKt, r.gustKt, r.dirDeg, r.tempC, r.hpa];

export const TERMINAL_HISTORY_META = {
  source: "Squamish shipping terminal sensor via Kiteloop, " + KITELOOP_URL,
  interval_min: 30,
  note: "Built from 5 minute samples. Time is the end of each half hour (UTC). Knots: mean of the 5 minute averages, highest gust, lowest lull.",
  columns: ["end_utc", "avg_kt", "gust_kt", "lull_kt", "dir_deg", "samples"],
};
export const terminalRow = (r) => [new Date(r.atMs).toISOString(), r.avgKt, r.gustKt, r.lullKt, r.dirDeg, r.samples];

// ---- Crescent Beach Ocean station, Boundary Bay (Dec 9 2026) ----
// City of Surrey pile station (CRPILE) off Crescent Beach: wind, gust,
// direction and waves every 10 minutes, the first live reading inside
// Boundary Bay. Read from halibutbank.ca's public API (no key; it asks for a
// descriptive User-Agent and polite polling). /buoys/timeseries holds 48
// hours at 20 minute steps, so each forecast run (about 3 a day) keeps
// everything. Wind is already in knots, waves in metres, times UTC.
export const HALIBUT_TIMESERIES_URL = "https://halibutbank.ca/api/v1/buoys/timeseries";
export function parseCrescent(json, id = "CRPILE") {
  const ts = json?.[id]?.timeseries || {};
  const byTime = new Map();
  const put = (key, field, digits = 1) => {
    for (const p of ts[key]?.data || []) {
      const atMs = Date.parse(p.time);
      if (!isFinite(atMs) || p.value == null || !isFinite(p.value)) continue;
      const row = byTime.get(atMs) || byTime.set(atMs, { atMs }).get(atMs);
      row[field] = Math.round(p.value * 10 ** digits) / 10 ** digits;
    }
  };
  put("wind_speed", "avgKt"); put("wind_gust", "gustKt"); put("wind_direction", "dirDeg");
  put("wave_height_sig", "hsM", 2); put("wave_height_peak", "hmaxM", 2); put("wave_period_peak", "tpS"); put("sea_temp", "seaC");
  return [...byTime.values()].filter((r) => r.avgKt != null || r.hsM != null).sort((a, b) => a.atMs - b.atMs);
}
export async function fetchCrescentRows(fetchFn = fetch) {
  const res = await fetchFn(HALIBUT_TIMESERIES_URL, { headers: UA });
  if (!res.ok) throw new Error(`halibutbank ${res.status}`);
  return parseCrescent(await res.json());
}
export const CRESCENT_HISTORY_META = {
  source: "Crescent Beach Ocean station (City of Surrey, Surrey FlowWorks) via halibutbank.ca, " + HALIBUT_TIMESERIES_URL,
  location: { lat: 49.0122, lon: -122.9411, note: "Pile in Boundary Bay off Crescent Beach" },
  interval_min: 20,
  note: "Time UTC. Wind in knots (speed, gust, direction it blows from). Waves in metres: significant and peak height, peak period (s). Sea temperature °C.",
  columns: ["utc", "avg_kt", "gust_kt", "dir_deg", "hs_m", "hmax_m", "tp_s", "sea_c"],
};
export const crescentRow = (r) => [new Date(r.atMs).toISOString(), r.avgKt ?? null, r.gustKt ?? null, r.dirDeg ?? null, r.hsM ?? null, r.hmaxM ?? null, r.tpS ?? null, r.seaC ?? null];


// ---- Upstream wind stations for Boundary Bay (Dec 10 2026) ----
// Cherry Point (NOAA CPMW1), Bellingham Airport (KBLI) and Saturna (EC
// CWEZ), hourly, from halibutbank.ca's /wind/timeseries (48 hours). Kept to
// test Guillermo's idea that 25kt or more there on S to SE days brings the
// wind to Boundary Bay, White Rock and the Ferry Terminal (see the project
// doc claude/upstream-stations-test-2026-12-10.md).
export const HALIBUT_WIND_TIMESERIES_URL = "https://halibutbank.ca/api/v1/wind/timeseries";
export const UPSTREAM_IDS = { CPMW1: "cherry_point", KBLI: "bellingham", CWEZ: "saturna" };
export function parseUpstream(json) {
  const byTime = new Map();
  for (const [id, name] of Object.entries(UPSTREAM_IDS)) {
    const ts = json?.[id]?.timeseries || {};
    for (const [field, key] of [["wind_speed", "kt"], ["wind_gust", "g"], ["wind_direction", "d"]]) {
      for (const p of ts[field] || []) {
        const atMs = Date.parse(p.time);
        if (!isFinite(atMs) || p.value == null || !isFinite(p.value)) continue;
        const row = byTime.get(atMs) || byTime.set(atMs, { atMs }).get(atMs);
        row[`${name}_${key}`] = key === "d" ? Math.round(p.value) : r1(p.value);
      }
    }
  }
  return [...byTime.values()].sort((a, b) => a.atMs - b.atMs);
}
export async function fetchUpstreamRows(fetchFn = fetch) {
  const res = await fetchFn(HALIBUT_WIND_TIMESERIES_URL, { headers: UA });
  if (!res.ok) throw new Error(`halibutbank ${res.status}`);
  return parseUpstream(await res.json());
}
const UPSTREAM_COLS = Object.values(UPSTREAM_IDS).flatMap((n) => [`${n}_kt`, `${n}_g`, `${n}_d`]);
export const UPSTREAM_HISTORY_META = {
  source: "halibutbank.ca /wind/timeseries: Cherry Point WA (NOAA CPMW1), Bellingham Airport (KBLI), Saturna East Point (EC CWEZ)",
  interval_min: 60,
  note: "Time UTC. Wind in knots (kt mean, g gust), d = direction it blows from, degrees.",
  columns: ["utc", ...UPSTREAM_COLS],
};
export const upstreamRow = (r) => [new Date(r.atMs).toISOString(), ...UPSTREAM_COLS.map((c) => r[c] ?? null)];
