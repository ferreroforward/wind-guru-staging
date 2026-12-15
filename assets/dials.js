// Wind dials shared by the Now page (now.html) and the full page
// (index.html), so both always show the same stations the same way
// (Guillermo, Nov 29 2026: "these two should match").
//
// Each dial: the gust in the middle (the most important number), the trend
// under it (wind 2kt or more up or down versus about an hour ago), the
// direction, two black markers on the coloured band at the wind and at the
// gust, and "18 to 23" underneath. Bands: grey under 8kt, light green 8 to
// 12, green 12 to 25, amber 25 to 30, red 30 and up.
// BC time, fixed UTC-7 (same as BC_TZ in rules.js; not imported so the
// pages don't load rules.js twice under two version tags).
const BC_TZ = "Etc/GMT+7";

// Eight stations (Guillermo, Nov 12 2026), plus Crescent Beach (Dec 9 2026,
// City of Surrey station in Boundary Bay, via halibutbank.ca), Vancouver
// Airport, the Southern Georgia Strait buoy and Entrance Island (Dec 11
// 2026). The dials show strongest first (dialsHtml), four across on phones.
// KEEP IN STEP (Guillermo, Dec 11 2026): adding or removing a station here
// or in MAP_STATIONS also means updating the email alerts: ALERT_STATIONS in
// worker/chat.js and the STATIONS list in the alerts card in index.html.
export const DIAL_STATIONS = [
  { code: "was", pin: "l", lat: 49.488, lon: -123.3, name: "Pam Rocks", full: "Pam Rocks, Howe Sound (Porteau)" },
  { code: "kiteloop", pin: "r", lat: 49.689, lon: -123.158, name: "Squamish", full: "Squamish terminal sensor" },
  { code: "wsb", pin: "tl", lat: 49.33, lon: -123.265, name: "Pt Atkinson", full: "Point Atkinson (Erwin Park, North Shore)" },
  { code: "jsca", pin: "br", lat: 49.28, lon: -123.2, name: "Jericho", full: "Jericho Sailing Centre beach station" },
  { code: "46304", pin: "l", lat: 49.3, lon: -123.36, name: "English Bay", full: "English Bay buoy" },
  { code: "46146", pin: "r", lat: 49.337, lon: -123.731, name: "Halibut Bank", full: "Halibut Bank buoy (open Strait)" },
  { code: "yvr", pin: "l", lat: 49.195, lon: -123.181, name: "YVR", full: "Vancouver International Airport (Sea Island)" },
  { code: "wvf", pin: "l", lat: 49.107, lon: -123.3, name: "Sand Heads", full: "Sand Heads (Strait, Delta)" },
  { code: "vtf", pin: "b", lat: 49.007, lon: -123.13, name: "Tsawwassen", full: "Tsawwassen Ferry Terminal" },
  { code: "46303", pin: "l", lat: 49.025, lon: -123.43, name: "S Strait", full: "Southern Georgia Strait buoy (EC 46303)" },
  { code: "wel", pin: "t", lat: 49.209, lon: -123.809, name: "Entrance Is", full: "Entrance Island lighthouse, off Nanaimo (open Strait)" },
  { code: "crpile", pin: "b", lat: 49.0122, lon: -122.9411, name: "Crescent", full: "Crescent Beach Ocean station, Boundary Bay (City of Surrey, via halibutbank.ca)" },
];

export const DIAL_CSS = `
  .dials{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px 2px}
  .dial{text-align:center;text-decoration:none;color:inherit;cursor:pointer;border-radius:10px}
  .dial:hover{background:rgba(127,140,170,.08)}
  .dial:focus-visible{outline:2px solid #2f7fe0}
  .sc-back{position:fixed;inset:0;background:rgba(10,16,30,.45);z-index:3000;display:flex;align-items:center;justify-content:center;padding:16px}
  .sc-box{background:var(--panel,#fff);color:var(--text,#1b2438);border-radius:14px;box-shadow:0 10px 40px rgba(0,0,0,.3);width:100%;max-width:520px;padding:14px 14px 10px;position:relative;max-height:calc(100dvh - 32px);overflow-y:auto}
  .sc-box h3{margin:0 30px 2px 0;font-size:16px}
  .sc-box .sc-sub{font-size:12.5px;color:var(--muted,#5c6685);margin-bottom:6px}
  .sc-box .sc-x{position:absolute;top:8px;right:8px;border:0;background:none;font-size:22px;line-height:1;cursor:pointer;color:var(--muted,#5c6685);padding:4px 8px}
  .sc-box svg{width:100%;height:auto;display:block}
  .sc-box .sc-key{font-size:12px;color:var(--muted,#5c6685);display:flex;gap:14px;flex-wrap:wrap;margin-top:4px}
  .sc-box .sc-key i{display:inline-block;width:14px;height:3px;border-radius:2px;vertical-align:middle;margin-right:4px}
  .sc-box .sc-src{font-size:11px;color:var(--muted,#5c6685);margin-top:6px}
  .sc-box .sc-wh{font-size:13px;font-weight:700;margin:10px 0 2px}
  .sc-box .sc-sw{display:inline-block;width:14px;height:9px;border-radius:2px;vertical-align:middle;margin-right:4px;background:rgba(47,111,214,.25);border-top:2px solid #2f6fd6}
  .dial svg{width:100%;max-width:100px;display:block;margin:0 auto}
  .dial .n{font-size:11px;font-weight:600;margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:-.4px}
  @media (max-width:380px){.dial .n{font-size:9.5px;letter-spacing:-.5px}}
  .dial .a{font-size:11px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .dial.stale svg{opacity:.45}
  .tcards{display:grid;grid-template-columns:1fr 1fr;gap:7px}
  .tcard{background:var(--panel);border:1px solid var(--border);border-radius:12px;padding:7px 8px}
  .tcard .th{font-size:11.5px;font-weight:700;letter-spacing:.04em;color:var(--muted);text-transform:uppercase;margin-bottom:3px}
  .tcard .lvl{font-size:25px;font-weight:700}
  .tcard .tr{font-size:14px;font-weight:600}
  .tcard .tr.up{color:#189863}.tcard .tr.dn{color:#2f6fd6}
  .tcard .nx{font-size:13px;color:var(--muted);margin-top:1px}
  .tcard .nx b{color:var(--text);font-weight:600}
  .tcard[data-tide]{cursor:pointer}
  .tcard[data-tide]:hover{border-color:#0E7C86}
  .tcard .th{display:flex;justify-content:space-between;align-items:center;gap:6px}
  .tunit{display:inline-flex;border:1px solid var(--border);border-radius:999px;overflow:hidden;flex:none;text-transform:none;letter-spacing:0}
  .tunit button{border:0;background:none;font-family:inherit;font-weight:600;font-size:11px;line-height:1;color:var(--muted);padding:3px 7px;cursor:pointer}
  .tunit button.on{background:#0E7C86;color:#fff}
  .tc-days{display:flex;gap:5px;flex-wrap:wrap;margin:2px 0 6px}
  .tc-days button{border:1px solid var(--border,#dbe1ee);background:var(--panel2,#eef1f8);color:var(--text,#1b2438);border-radius:999px;padding:5px 10px;font-family:inherit;font-weight:600;font-size:12.5px;cursor:pointer}
  .tc-days button.on{background:#0E7C86;border-color:#0E7C86;color:#fff}
`;
// Adds the dial styles to the page once.
export function injectDialCss(extra = "") {
  if (document.getElementById("dialCss")) return;
  const s = document.createElement("style");
  s.id = "dialCss";
  s.textContent = DIAL_CSS + extra;
  document.head.appendChild(s);
}

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
// Epoch ms -> "9:05am" in BC time.
function clockOf(ms) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: BC_TZ, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
  const H = Number(p.hour), M = Number(p.minute);
  return `${((H + 11) % 12) + 1}${M ? ":" + String(M).padStart(2, "0") : ""}${H < 12 ? "am" : "pm"}`;
}

const MAX_KT = 35;
const A0 = Math.PI * 0.75, A1 = Math.PI * 2.25;
const ang = (v) => A0 + (A1 - A0) * Math.max(0, Math.min(v, MAX_KT)) / MAX_KT;
export function arc(cx, cy, r, a0, a1) {
  const p = (a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  const [x0, y0] = p(a0), [x1, y1] = p(a1);
  return `M${x0.toFixed(1)} ${y0.toFixed(1)}A${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
}
const ZONES = [[0, 8, "#cfd6e4"], [8, 12, "#9fd6b9"], [12, 25, "#189863"], [25, 30, "#e3a33a"], [30, 35, "#c93b56"]];
const zonePaths = ZONES.map(([a, b, c]) => `<path d="${arc(50, 50, 40, ang(a), ang(b))}" stroke="${c}" stroke-width="8" fill="none"/>`).join("");

// st: { kt, gust, dir, hour_ago: { kt } } (the chat worker's /obs station shape).
export function dialSvg(st) {
  if (!st || st.kt == null) {
    return `<svg viewBox="0 0 100 100">${zonePaths}<circle cx="50" cy="50" r="22" fill="#fff" stroke="#dbe1ee"/><text x="50" y="54" font-size="11" text-anchor="middle" fill="#5c6685">no data</text></svg>`;
  }
  const kt = Math.round(st.kt);
  const gust = st.gust != null && st.gust > st.kt ? Math.round(st.gust) : null;
  const tick = (v) => { const a = ang(v); return `<line x1="${(50 + 33 * Math.cos(a)).toFixed(1)}" y1="${(50 + 33 * Math.sin(a)).toFixed(1)}" x2="${(50 + 47 * Math.cos(a)).toFixed(1)}" y2="${(50 + 47 * Math.sin(a)).toFixed(1)}" stroke="#1b2438" stroke-width="4" stroke-linecap="round"/>`; };
  const band = gust != null ? `<path d="${arc(50, 50, 40, ang(st.kt), ang(gust))}" stroke="#1b2438" stroke-width="4" fill="none"/>` : "";
  let tr = "", tc = "#5c6685";
  if (st.hour_ago && st.hour_ago.kt != null) {
    const d = st.kt - st.hour_ago.kt;
    if (d >= 2) { tr = "▲"; tc = "#189863"; } else if (d <= -2) { tr = "▼"; tc = "#2f6fd6"; } else { tr = "▬"; }
  }
  const dir = st.dir === "calm" ? "calm" : (st.dir || "");
  return `<svg viewBox="0 0 100 100">${zonePaths}${band}${tick(st.kt)}${gust != null ? tick(gust) : ""}`
    + `<circle cx="50" cy="50" r="26" fill="#fff" stroke="#dbe1ee"/>`
    + `<text x="50" y="54" font-size="25" font-weight="800" text-anchor="middle" fill="#1b2438">${gust ?? kt}</text>`
    + `<text x="50" y="68" font-size="12.5" font-weight="700" text-anchor="middle"><tspan fill="${tc}" font-size="14">${tr}</tspan>${tr ? " " : ""}<tspan fill="#5c6685">${esc(dir)}</tspan></text>`
    + `<text x="50" y="97" font-size="13" font-weight="700" fill="#5c6685" text-anchor="middle">${gust != null ? `${kt} to ${gust}` : kt === 0 ? "calm" : `${kt}, no gust`}</text>`
    + `</svg>`;
}

// byCode: { stationCode: { at, kt, gust, dir, hour_ago } }. Readings over
// 100 minutes old are greyed with "old: 9am"; over 6 hours, "no data".
// Strongest first (Guillermo, Dec 11 2026): sorted by the gust (the big
// number), or the wind when there is no gust. Stations with no fresh
// reading go last, in the list's own order.
export function dialsHtml(byCode, nowMs = Date.now()) {
  const fresh = (st) => st && isFinite(st.at) && nowMs - st.at <= 100 * 60000;
  const val = (st) => (fresh(st) ? (st.gust ?? st.kt ?? -1) : -2);
  const order = DIAL_STATIONS.map((def, i) => ({ def, i, v: val(byCode?.[def.code]) }))
    .sort((a, b) => b.v - a.v || a.i - b.i).map((x) => x.def);
  return order.map((def) => {
    const st = byCode?.[def.code];
    const stale = !st || !isFinite(st.at) || nowMs - st.at > 100 * 60000;
    const when = st && isFinite(st.at) ? clockOf(st.at) : "";
    return `<div class="dial${stale ? " stale" : ""}" data-code="${esc(def.code)}" role="button" tabindex="0" title="${esc(def.full)}${when ? ", " + when : ""}. Tap for today's graph">${dialSvg(stale && st && nowMs - st.at > 6 * 3600000 ? null : st)}`
      + `<div class="n">${esc(def.name)}</div>${stale && when ? `<div class="a">old: ${when}</div>` : ""}</div>`;
  }).join("");
}

// ---------- Tides ----------
// Two cards (Guillermo, Nov 12 2026), shared by both pages: the North Shore
// and Howe Sound read from Point Atkinson (Jericho's tide), the south from
// Tsawwassen. Today: the level now (smooth curve between the turns of the
// tide), rising or falling, and the next high and low. Another day: that
// day's highs and lows.
export const TIDE_AREAS = [
  { spot: "jericho-spanish-banks", title: "Tide · N Shore, Howe Sd" },
  { spot: "tsawwassen-south", title: "Tide · Delta, White Rock" },
];
const bcMs = (date, hm) => Date.parse(`${date}T${hm}:00-07:00`);
const hm12 = (hm) => { const [H, M] = hm.split(":").map(Number); return `${((H + 11) % 12) + 1}${M ? ":" + String(M).padStart(2, "0") : ""}${H < 12 ? "am" : "pm"}`; };
const bcDate = (ms) => new Intl.DateTimeFormat("en-CA", { timeZone: BC_TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(ms));
export function tideNow(sd, nowMs = Date.now()) {
  const ex = (sd?.tide_extremes || []).map((t) => ({ ...t, at: bcMs(t.date, t.time) })).filter((t) => isFinite(t.at)).sort((a, b) => a.at - b.at);
  const i = ex.findIndex((t) => t.at > nowMs);
  if (i <= 0) return null;
  const a = ex[i - 1], b = ex[i];
  const f = (nowMs - a.at) / (b.at - a.at);
  const k = (1 - Math.cos(Math.PI * f)) / 2;
  const ft = a.height_ft + (b.height_ft - a.height_ft) * k;
  const m = xM(a) + (xM(b) - xM(a)) * k;
  return { ft, m, rising: b.height_ft > a.height_ft, next: ex.slice(i, i + 2), station: sd.tide_station };
}
// Feet or metres (Dec 13 2026, rider feedback): one choice for the tide
// cards and the tide graph on both pages, remembered in this browser.
// Feet by default.
let tideUnitCache = null;
export function tideUnit() {
  if (tideUnitCache) return tideUnitCache;
  try { tideUnitCache = localStorage.getItem("windLocalTideUnit") === "m" ? "m" : "ft"; } catch { tideUnitCache = "ft"; }
  return tideUnitCache;
}
function setTideUnit(u) {
  tideUnitCache = u === "m" ? "m" : "ft";
  try { localStorage.setItem("windLocalTideUnit", tideUnitCache); } catch { /* this visit only */ }
}
const xM = (x) => (x.height_m != null ? x.height_m : x.height_ft * 0.3048);
const tval = (x) => (tideUnit() === "m" ? xM(x) : x.height_ft);
const tfmt = (v) => (tideUnit() === "m" ? `${v.toFixed(2)}m` : `${v.toFixed(1)}ft`);
const turn = (x) => `<b>${x.type === "high" ? "High" : "Low"}</b> ${tfmt(tval(x))} ${hm12(x.time)}`;
const unitToggle = () => `<span class="tunit" role="group" aria-label="Tide units"><button type="button" data-unit="ft" class="${tideUnit() === "ft" ? "on" : ""}" aria-pressed="${tideUnit() === "ft"}">ft</button><button type="button" data-unit="m" class="${tideUnit() === "m" ? "on" : ""}" aria-pressed="${tideUnit() === "m"}">m</button></span>`;
let lastTide = null; // { spots, opts } from the last tideCardsHtml, for re-drawing on a unit change
// spots: the forecast's spots array. dateStr: "2026-11-29" (BC), default today.
// Tap a card for the tide graph; the ft | m switch sits in each card's top line.
export function tideCardsHtml(spots, { dateStr = null, nowMs = Date.now() } = {}) {
  lastTide = { spots, opts: { dateStr } };
  const today = bcDate(nowMs);
  const day = dateStr || today;
  return TIDE_AREAS.map((area, ai) => {
    const sd = (spots || []).find((s) => s.id === area.spot);
    const head = `<div class="tcard" data-tide="${ai}" role="button" tabindex="0" title="Tap for the tide graph"><div class="th"><span>${esc(area.title)}</span>${unitToggle()}</div>`;
    const t = day === today ? tideNow(sd, nowMs) : null;
    if (t) {
      return head + `<div><span class="lvl">${tfmt(tideUnit() === "m" ? t.m : t.ft)}</span> <span class="tr ${t.rising ? "up" : "dn"}">${t.rising ? "▲ rising" : "▼ falling"}</span></div>`
        + `<div class="nx">${t.next.map(turn).join("<br>")}</div></div>`;
    }
    const list = (sd?.tide_extremes || []).filter((x) => x.date === day);
    if (!list.length) return head + `<div class="nx">No tide times for this day</div></div>`;
    const rows = [];
    for (let k = 0; k < list.length; k += 2) rows.push(list.slice(k, k + 2).map(turn).join(" · "));
    return head + `<div class="nx">${rows.join("<br>")}</div></div>`;
  }).join("");
}

// ---------- Tide graph (Dec 13 2026, rider feedback) ----------
// The tide curve for a day, drawn from the highs and lows (the same smooth
// curve as the level on the cards), with the time now, the turns labelled,
// and buttons for the next days.
function tideCurveSvg(ex, day, nowMs) {
  const W = 340, H = 170, L = 30, R = 8, T = 18, B = 22;
  const from = bcMs(day, "00:00"), to = from + 24 * 3600000;
  const val = (t) => {
    const i = ex.findIndex((e) => e.at > t);
    if (i <= 0) return null;
    const a = ex[i - 1], b = ex[i], f = (t - a.at) / (b.at - a.at);
    return tval(a) + (tval(b) - tval(a)) * (1 - Math.cos(Math.PI * f)) / 2;
  };
  const pts = [];
  for (let t = from; t <= to; t += 10 * 60000) { const v = val(t); if (v != null) pts.push([t, v]); }
  const turns = ex.filter((e) => e.at >= from && e.at <= to);
  const all = pts.map((p) => p[1]).concat(turns.map(tval));
  const m = tideUnit() === "m";
  const stepV = m ? 1 : 3;
  const lo = Math.min(0, Math.floor(Math.min(...all) / stepV) * stepV), hi = Math.ceil(Math.max(...all) / stepV) * stepV + (m ? 0.5 : 1);
  const x = (t) => L + (W - L - R) * (t - from) / (to - from);
  const y = (v) => T + (H - T - B) * (1 - (v - lo) / (hi - lo));
  let g = "";
  for (let v = lo; v <= hi + 1e-9; v += stepV) g += `<line x1="${L}" x2="${W - R}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" stroke="currentColor" stroke-opacity="${v === 0 ? .3 : .1}"/><text x="${L - 4}" y="${(y(v) + 3.5).toFixed(1)}" font-size="10" text-anchor="end" fill="currentColor" fill-opacity=".6">${v}${m ? "m" : ""}</text>`;
  for (let h = 0; h <= 24; h += 3) g += `<text x="${x(from + h * 3600000).toFixed(1)}" y="${H - 6}" font-size="10" text-anchor="middle" fill="currentColor" fill-opacity=".6">${h === 24 ? "" : `${((h + 11) % 12) + 1}${h < 12 ? "am" : "pm"}`}</text>`;
  if (pts.length > 1) {
    const d = pts.map((p, i) => `${i ? "L" : "M"}${x(p[0]).toFixed(1)},${y(p[1]).toFixed(1)}`).join(" ");
    g += `<path d="${d} L${x(pts[pts.length - 1][0]).toFixed(1)},${y(lo).toFixed(1)} L${x(pts[0][0]).toFixed(1)},${y(lo).toFixed(1)} Z" fill="#0E7C86" fill-opacity=".12"/>`;
    g += `<path d="${d}" fill="none" stroke="#0E7C86" stroke-width="2.4" stroke-linejoin="round"/>`;
  }
  for (const e of turns) {
    const ty = y(tval(e)), hiT = e.type === "high";
    g += `<circle cx="${x(e.at).toFixed(1)}" cy="${ty.toFixed(1)}" r="3" fill="#0E7C86"/>`
      + `<text x="${x(e.at).toFixed(1)}" y="${(hiT ? ty - 7 : ty + 13).toFixed(1)}" font-size="10" font-weight="700" text-anchor="${x(e.at) > W - 50 ? "end" : x(e.at) < L + 40 ? "start" : "middle"}" fill="currentColor">${tfmt(tval(e))} ${hm12(e.time)}</text>`;
  }
  if (nowMs >= from && nowMs <= to) {
    const v = val(nowMs);
    g += `<line x1="${x(nowMs).toFixed(1)}" x2="${x(nowMs).toFixed(1)}" y1="${T - 6}" y2="${H - B}" stroke="#F28C38" stroke-width="1.5" stroke-dasharray="3 3"/>`;
    if (v != null) g += `<circle cx="${x(nowMs).toFixed(1)}" cy="${y(v).toFixed(1)}" r="4" fill="#F28C38"/>`;
  }
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Tide for the day">${g}</svg>`;
}
let tcState = null; // { area, day }
function drawTideChart() {
  if (!scOpen || !tcState || !lastTide) return;
  const area = TIDE_AREAS[tcState.area];
  const sd = (lastTide.spots || []).find((s) => s.id === area.spot);
  const ex = (sd?.tide_extremes || []).map((t) => ({ ...t, at: bcMs(t.date, t.time) })).filter((t) => isFinite(t.at)).sort((a, b) => a.at - b.at);
  const nowMs = Date.now(), today = bcDate(nowMs);
  const days = [...new Set(ex.map((e) => e.date))].filter((d) => d >= today).slice(0, 5);
  if (!days.includes(tcState.day)) tcState.day = days[0] || today;
  const label = (d) => (d === today ? "Today" : `${new Date(d + "T12:00:00Z").toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" })} ${Number(d.slice(8))}`);
  const body = scOpen.querySelector(".sc-body");
  if (!ex.length) { body.textContent = "No tide times right now."; return; }
  const t = tcState.day === today ? tideNow(sd, nowMs) : null;
  body.innerHTML = `<div class="tc-days">${days.map((d) => `<button type="button" data-day="${d}" class="${d === tcState.day ? "on" : ""}">${esc(label(d))}</button>`).join("")}<span style="flex:1"></span>${unitToggle()}</div>`
    + tideCurveSvg(ex, tcState.day, nowMs)
    + (t ? `<div class="sc-sub" style="margin-top:6px">Now ${tfmt(tideUnit() === "m" ? t.m : t.ft)}, ${t.rising ? "rising" : "falling"}. Dashed orange line: now.</div>` : "")
    + `<div class="sc-src">Tide predictions for ${esc(sd?.tide_station || (tcState.area ? "Tsawwassen" : "Point Atkinson"))}, Canadian Hydrographic Service. The curve is smoothed between the highs and lows.</div>`;
}
export function openTideChart(areaIdx) {
  const area = TIDE_AREAS[areaIdx];
  if (!area || !lastTide) return;
  closeStationChart();
  const back = document.createElement("div");
  back.className = "sc-back";
  back.innerHTML = `<div class="sc-box" role="dialog" aria-modal="true" aria-label="Tide graph"><button class="sc-x" aria-label="Close">×</button><h3>${esc(area.title.replace(/^Tide · /, "Tide: ").replace("N Shore, Howe Sd", "North Shore and Howe Sound"))}</h3><div class="sc-body"></div></div>`;
  back.addEventListener("click", (e) => {
    if (e.target === back || e.target.closest(".sc-x")) return closeStationChart();
    const d = e.target.closest("[data-day]");
    if (d) { tcState.day = d.dataset.day; drawTideChart(); }
  });
  document.body.appendChild(back);
  scOpen = back;
  tcState = { area: areaIdx, day: bcDate(Date.now()) };
  drawTideChart();
  back.querySelector(".sc-x").focus();
}
// One listener for both pages: the ft | m switch (cards and graph) and
// tapping a card for its graph.
function redrawTides() {
  if (lastTide) document.querySelectorAll(".tcards").forEach((el) => { if (el.querySelector(".tcard[data-tide]")) el.innerHTML = tideCardsHtml(lastTide.spots, lastTide.opts); });
  drawTideChart();
}
if (typeof document !== "undefined") {
  document.addEventListener("click", (e) => {
    const u = e.target.closest(".tunit [data-unit]");
    if (u) { e.stopPropagation(); setTideUnit(u.dataset.unit); redrawTides(); return; }
    const card = e.target.closest(".tcard[data-tide]");
    if (card) openTideChart(Number(card.dataset.tide));
  });
  document.addEventListener("keydown", (e) => {
    const card = (e.key === "Enter" || e.key === " ") && e.target.closest?.(".tcard[data-tide]");
    if (card && !e.target.closest(".tunit")) { e.preventDefault(); openTideChart(Number(card.dataset.tide)); }
  });
}

// Map only (Dec 10 2026, Guillermo): upstream stations for Boundary Bay,
// White Rock and the Ferry Terminal on S to SE winds. Read by the chat
// worker from halibutbank.ca; not dials.
export const MAP_STATIONS = [
  { code: "cpmw1", pin: "l", lat: 48.86, lon: -122.756, name: "Cherry Pt", full: "Cherry Point, Washington (NOAA): upstream for Boundary Bay and White Rock" },
  { code: "kbli", pin: "r", lat: 48.80, lon: -122.53, name: "Bellingham", full: "Bellingham Airport, Washington: upstream for Boundary Bay and White Rock" },
  { code: "wez", pin: "l", lat: 48.783, lon: -123.047, name: "Saturna", full: "Saturna Island, East Point: upstream for the Ferry Terminal" },
];

// ---------- Wind on the map (Dec 10 2026) ----------
// Guillermo: show the live wind on the full page's map, like halibutbank.ca's
// station map. One small pin per dial station: an arrow pointing where the
// wind blows to, and "wind g gust" in knots, coloured like the dial bands.
const DIRS16 = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
export function dirDeg(st) {
  if (isFinite(st?.dir_deg)) return st.dir_deg;
  const i = DIRS16.indexOf(String(st?.dir || "").toUpperCase());
  return i < 0 ? null : i * 22.5;
}
export function windColor(kt) {
  const z = ZONES.find(([a, b]) => kt >= a && kt < b) || ZONES[ZONES.length - 1];
  return z[2];
}
// byCode as for dialsHtml. Returns [{ def, st, stale, html, title }] for the
// stations with a reading under 6 hours old.
export function windPins(byCode, nowMs = Date.now()) {
  return [...DIAL_STATIONS, ...MAP_STATIONS].map((def) => {
    const st = byCode?.[def.code];
    if (!st || st.kt == null || !isFinite(st.at) || nowMs - st.at > 6 * 3600000) return null;
    const stale = nowMs - st.at > 100 * 60000;
    const kt = Math.round(st.kt), gust = st.gust != null && st.gust > st.kt ? Math.round(st.gust) : null;
    const deg = st.dir === "calm" || kt === 0 ? null : dirDeg(st);
    const bg = windColor(gust ?? kt);
    const dark = (gust ?? kt) >= 12 && (gust ?? kt) < 25;
    const arrow = deg == null ? "" : `<svg viewBox="0 0 20 20" width="16" height="16" style="transform:rotate(${deg + 180}deg)"><path d="M10 2 L15 15 L10 12 L5 15 Z" fill="${dark ? "#fff" : "#1b2438"}"/></svg>`;
    // A dot on the station and the label beside it (def.pin: l, r, b, tl,
    // br), so nearby stations and the spot circles stay readable.
    const html = `<div class="wpinw p-${def.pin || "r"}"><span class="wdot"></span><div class="wpin${stale ? " old" : ""}" style="background:${bg};color:${dark ? "#fff" : "#1b2438"}">${arrow}<b>${kt === 0 ? "calm" : kt}${gust != null ? `<small>g${gust}</small>` : ""}</b></div></div>`;
    const title = `${def.full}: ${st.dir === "calm" || kt === 0 ? "calm" : `${st.dir || ""} ${kt}${gust != null ? ` gusting ${gust}` : ""}kt`}, ${clockOf(st.at)}${stale ? " (old)" : ""}`;
    return { def, st, stale, html, title };
  }).filter(Boolean);
}
export const WIND_PIN_CSS = `
  .wpinw{position:relative;width:0;height:0}
  .wpinw .wdot{position:absolute;left:-3px;top:-3px;width:6px;height:6px;border-radius:50%;background:#1b2438;border:1px solid #fff}
  .wpinw .wpin{position:absolute}
  .p-r .wpin{left:6px;top:0;transform:translateY(-50%)}
  .p-l .wpin{right:6px;top:0;transform:translateY(-50%)}
  .p-b .wpin{top:6px;left:0;transform:translateX(-50%)}
  .p-br .wpin{left:4px;top:4px}
  .p-tl .wpin{right:4px;bottom:4px}
  .wpin{display:inline-flex;align-items:center;gap:2px;padding:2px 6px 2px 3px;border-radius:12px;font:700 12px/1.2 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;box-shadow:0 1px 3px rgba(0,0,0,.35);white-space:nowrap;border:1px solid rgba(255,255,255,.8)}
  .wpin small{font-weight:600;font-size:10.5px;opacity:.9;margin-left:1px}
  .wpin.old{opacity:.55}
  .wind-pin{background:none;border:none}
`;

// ---------- Today's graph for one station (Guillermo, Dec 11 2026) ----------
// Tap a dial or a map pin: a small graph of today's wind and gust, with the
// direction along the top, so the trend of the day is easy to see.
// Readings come straight from halibutbank.ca's open history feeds (hourly,
// the last 48 hours; CORS is open by design), except the Squamish terminal
// sensor, which the chat worker passes through (GET /day?code=kiteloop).
// The station's newest live reading is added at the end so the line reaches
// now.
const HB = {
  was: ["w", "CWAS"], wsb: ["w", "CWSB"], jsca: ["w", "JERICHO"], yvr: ["w", "CYVR"], wvf: ["w", "CWVF"],
  vtf: ["w", "CVTF"], wel: ["w", "CWEL"], cpmw1: ["w", "CPMW1"], kbli: ["w", "KBLI"], wez: ["w", "CWEZ"],
  "46304": ["b", "4600304"], "46146": ["b", "4600146"], "46303": ["b", "4600303"], crpile: ["b", "CRPILE"],
};
const HB_URL = { w: "https://halibutbank.ca/api/v1/wind/timeseries", b: "https://halibutbank.ca/api/v1/buoys/timeseries" };
const feedCache = {};
async function feed(kind) {
  const c = feedCache[kind];
  if (c && Date.now() - c.at < 10 * 60000) return c.json;
  const r = await fetch(HB_URL[kind]);
  if (!r.ok) throw new Error(String(r.status));
  const json = await r.json();
  feedCache[kind] = { at: Date.now(), json };
  return json;
}
const arr = (x) => (Array.isArray(x) ? x : Array.isArray(x?.data) ? x.data : []);
function hbPoints(json, id) {
  const ts = json?.[id]?.timeseries;
  if (!ts) return [];
  const gust = new Map(arr(ts.wind_gust).map((p) => [p.time, p.value]));
  const dir = new Map(arr(ts.wind_direction).map((p) => [p.time, p.value]));
  return arr(ts.wind_speed).map((p) => ({ at: Date.parse(p.time), kt: p.value, gust: gust.get(p.time) ?? null, deg: dir.get(p.time) ?? null }))
    .filter((p) => isFinite(p.at) && isFinite(p.kt));
}
// Live waves under the wind graph (Guillermo, Dec 15 2026: in the pop up,
// not on the dials). Same buoy history feed as the wind: significant wave
// height (average of the biggest third of the waves), metres to feet, and
// the peak period in seconds.
function hbWaves(json, id) {
  const ts = json?.[id]?.timeseries;
  if (!ts) return [];
  const per = new Map(arr(ts.wave_period_peak).map((p) => [p.time, p.value]));
  return arr(ts.wave_height_sig).map((p) => ({ at: Date.parse(p.time), ft: Math.round(p.value * 3.28084 * 10) / 10, s: per.get(p.time) ?? null }))
    .filter((p) => isFinite(p.at) && isFinite(p.ft));
}
const degOf = (st) => (isFinite(st?.dir_deg) ? st.dir_deg : DIRS16.indexOf(st?.dir) >= 0 ? DIRS16.indexOf(st.dir) * 22.5 : null);
export async function stationDay(code, { chatUrl = "", live = null, nowMs = Date.now() } = {}) {
  let pts = [], waves = [];
  if (code === "kiteloop") {
    const r = await fetch(`${chatUrl}/day?code=kiteloop`);
    if (r.ok) pts = (await r.json()).points || [];
  } else if (HB[code]) {
    const json = await feed(HB[code][0]);
    pts = hbPoints(json, HB[code][1]);
    if (HB[code][0] === "b") waves = hbWaves(json, HB[code][1]);
  }
  // Today in BC time (fixed UTC-7); before 9am, the last 12 hours instead.
  const midnight = Date.parse(`${bcDate(nowMs)}T00:00:00-07:00`);
  const from = nowMs - midnight < 9 * 3600000 ? nowMs - 12 * 3600000 : midnight;
  pts = pts.filter((p) => p.at >= from && p.at <= nowMs + 5 * 60000).sort((a, b) => a.at - b.at);
  waves = waves.filter((p) => p.at >= from && p.at <= nowMs + 5 * 60000).sort((a, b) => a.at - b.at);
  if (live && isFinite(live.at) && live.at >= from && (!pts.length || live.at > pts[pts.length - 1].at + 5 * 60000)) {
    pts.push({ at: live.at, kt: live.kt, gust: live.gust ?? null, deg: degOf(live) });
  }
  return { from, pts, waves };
}
// Waves in feet on the same time axis as the wind graph above it.
export function waveChartSvg({ from, pts, waves }, nowMs = Date.now()) {
  const W = 340, H = 92, L = 26, R = 8, T = 14, B = 22;
  const to = Math.max(nowMs, pts?.length ? pts[pts.length - 1].at : nowMs, waves.length ? waves[waves.length - 1].at : nowMs);
  const top = Math.max(2, Math.ceil(Math.max(...waves.map((w) => w.ft)) + 0.5));
  const x = (t) => L + (W - L - R) * (t - from) / Math.max(1, to - from);
  const y = (v) => T + (H - T - B) * (1 - v / top);
  let g = "";
  const stepV = top > 6 ? 2 : 1;
  for (let v = 0; v <= top; v += stepV) g += `<line x1="${L}" x2="${W - R}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" stroke="currentColor" stroke-opacity="${v === 0 ? .35 : .1}"/><text x="${L - 4}" y="${(y(v) + 3.5).toFixed(1)}" font-size="10" text-anchor="end" fill="currentColor" fill-opacity=".6">${v}</text>`;
  const step = (to - from) > 12 * 3600000 ? 3 : 2;
  for (let t = Math.ceil(from / 3600000) * 3600000; t <= to; t += 3600000) {
    const hBC = new Date(t - 7 * 3600000).getUTCHours();
    if (hBC % step) continue;
    g += `<text x="${x(t).toFixed(1)}" y="${H - 6}" font-size="10" text-anchor="middle" fill="currentColor" fill-opacity=".6">${((hBC + 11) % 12) + 1}${hBC < 12 ? "am" : "pm"}</text>`;
  }
  const P = waves.map((w) => `${x(w.at).toFixed(1)},${y(w.ft).toFixed(1)}`);
  if (waves.length > 1) g += `<polygon fill="rgba(47,111,214,.22)" points="${x(waves[0].at).toFixed(1)},${y(0).toFixed(1)} ${P.join(" ")} ${x(waves[waves.length - 1].at).toFixed(1)},${y(0).toFixed(1)}"/><polyline fill="none" stroke="#2f6fd6" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" points="${P.join(" ")}"/>`;
  // A few labels: first, middle and newest, when there is room.
  const lab = (w, anchor) => `<text x="${x(w.at).toFixed(1)}" y="${(y(w.ft) - 5).toFixed(1)}" font-size="9.5" font-weight="700" text-anchor="${anchor}" fill="#2f6fd6">${w.ft}ft${w.s ? ` · ${Math.round(w.s)}s` : ""}</text>`;
  const last = waves[waves.length - 1];
  if (waves.length >= 5) { g += lab(waves[0], "start") + lab(waves[Math.floor(waves.length / 2)], "middle"); }
  g += lab(last, waves.length > 1 ? "end" : "middle") + `<circle cx="${x(last.at).toFixed(1)}" cy="${y(last.ft).toFixed(1)}" r="3.2" fill="#2f6fd6"/>`;
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Wave height today">${g}</svg>`;
}
export function dayChartSvg({ from, pts }, nowMs = Date.now()) {
  const W = 340, H = 170, L = 26, R = 8, T = 24, B = 22;
  const to = Math.max(nowMs, pts.length ? pts[pts.length - 1].at : nowMs);
  const top = Math.max(20, Math.ceil(Math.max(...pts.map((p) => Math.max(p.kt, p.gust ?? 0)), 0) / 5) * 5 + 5);
  const x = (t) => L + (W - L - R) * (t - from) / Math.max(1, to - from);
  const y = (v) => T + (H - T - B) * (1 - v / top);
  let g = "";
  for (let v = 0; v <= top; v += top > 30 ? 10 : 5) g += `<line x1="${L}" x2="${W - R}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" stroke="currentColor" stroke-opacity="${v === 0 ? .35 : .1}"/><text x="${L - 4}" y="${(y(v) + 3.5).toFixed(1)}" font-size="10" text-anchor="end" fill="currentColor" fill-opacity=".6">${v}</text>`;
  // 12kt line: where most spots start to work.
  if (top >= 12) g += `<line x1="${L}" x2="${W - R}" y1="${y(12).toFixed(1)}" y2="${y(12).toFixed(1)}" stroke="#189863" stroke-dasharray="3 3" stroke-opacity=".7"/>`;
  // Hour labels every 2 or 3 hours.
  const step = (to - from) > 12 * 3600000 ? 3 : 2;
  const firstHour = Math.ceil(from / 3600000) * 3600000;
  for (let t = firstHour; t <= to; t += 3600000) {
    const hBC = new Date(t - 7 * 3600000).getUTCHours();
    if (hBC % step) continue;
    g += `<text x="${x(t).toFixed(1)}" y="${H - 6}" font-size="10" text-anchor="middle" fill="currentColor" fill-opacity=".6">${((hBC + 11) % 12) + 1}${hBC < 12 ? "am" : "pm"}</text>`;
  }
  const line = (key, color, wdt, dash = "") => {
    const list = pts.filter((p) => p[key] != null && isFinite(p[key]));
    if (list.length < 2) return list.length === 1 ? `<circle cx="${x(list[0].at).toFixed(1)}" cy="${y(list[0][key]).toFixed(1)}" r="3" fill="${color}"/>` : "";
    return `<polyline fill="none" stroke="${color}" stroke-width="${wdt}" stroke-linejoin="round" stroke-linecap="round"${dash ? ` stroke-dasharray="${dash}"` : ""} points="${list.map((p) => `${x(p.at).toFixed(1)},${y(p[key]).toFixed(1)}`).join(" ")}"/>`;
  };
  g += line("gust", "#e3a33a", 1.8, "4 3") + line("kt", "#189863", 2.6);
  // Direction arrows along the top (pointing where the wind blows), about one every 2 hours.
  let lastX = -99;
  for (const p of pts) {
    if (p.deg == null || !isFinite(p.deg)) continue;
    const px = x(p.at);
    if (px - lastX < 26 && p !== pts[pts.length - 1]) continue;
    lastX = px;
    g += `<g transform="translate(${px.toFixed(1)},10) rotate(${(p.deg + 180) % 360})"><path d="M0,-6 L3.5,4 L0,1.8 L-3.5,4 Z" fill="currentColor" fill-opacity=".75"/></g>`;
  }
  const last = pts[pts.length - 1];
  if (last) g += `<circle cx="${x(last.at).toFixed(1)}" cy="${y(last.kt).toFixed(1)}" r="3.2" fill="#189863"/>`;
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Wind and gust today">${g}</svg>`;
}
// "Waves now 2.3ft, 4 seconds apart, building." Trend over about 3 hours.
function waveSummary(waves) {
  if (!waves?.length) return "";
  const w = waves[waves.length - 1];
  const old = Date.now() - w.at > 3 * 3600000;
  const ago = waves.filter((p) => p.at <= w.at - 2.5 * 3600000).pop();
  const d = ago ? w.ft - ago.ft : 0;
  const trend = !ago ? "" : d >= 0.5 ? ", building" : d <= -0.5 ? ", easing" : ", steady";
  return `<br>Waves ${old ? `last read at ${clockOf(w.at)}` : "now"} ${w.ft}ft${w.s ? `, ${Math.round(w.s)} seconds apart` : ""}${old ? "" : trend}.`;
}
let scOpen = null;
export function closeStationChart() { if (scOpen) { scOpen.remove(); scOpen = null; } }
// def: a DIAL_STATIONS or MAP_STATIONS entry, or { code } (looked up here).
export async function openStationChart(code, { chatUrl = "", live = null } = {}) {
  const def = [...DIAL_STATIONS, ...MAP_STATIONS].find((d) => d.code === code);
  if (!def) return;
  closeStationChart();
  const back = document.createElement("div");
  back.className = "sc-back";
  back.innerHTML = `<div class="sc-box" role="dialog" aria-modal="true" aria-label="${esc(def.full)}"><button class="sc-x" aria-label="Close">×</button><h3>${esc(def.full)}</h3><div class="sc-sub">Today: wind and gust in knots</div><div class="sc-body">Loading…</div></div>`;
  back.addEventListener("click", (e) => { if (e.target === back || e.target.closest(".sc-x")) closeStationChart(); });
  document.body.appendChild(back);
  scOpen = back;
  back.querySelector(".sc-x").focus();
  const body = back.querySelector(".sc-body");
  try {
    const day = await stationDay(code, { chatUrl, live });
    if (scOpen !== back) return;
    if (!day.pts.length) { body.textContent = "No readings from this station today."; return; }
    const last = day.pts[day.pts.length - 1];
    const peak = day.pts.reduce((a, b) => ((b.gust ?? b.kt) > (a.gust ?? a.kt) ? b : a));
    body.innerHTML = dayChartSvg(day)
      + `<div class="sc-key"><span><i style="background:#189863"></i>Wind</span><span><i style="background:#e3a33a"></i>Gust</span><span>Arrows: where it blows</span><span>Dashed green: 12kt</span></div>`
      + (day.waves?.length ? `<div class="sc-wh">Waves (feet)</div>` + waveChartSvg(day) + `<div class="sc-key"><span><b class="sc-sw"></b>Wave height, with the seconds between waves</span></div>` : "")
      + `<div class="sc-sub" style="margin-top:6px">Now ${Math.round(last.kt)}${last.gust != null ? ` gusting ${Math.round(last.gust)}` : ""}kt at ${clockOf(last.at)}. Strongest today ${Math.round(peak.gust ?? peak.kt)}kt at ${clockOf(peak.at)}.${waveSummary(day.waves)}</div>`
      + `<div class="sc-src">${code === "kiteloop" ? "Squamish terminal sensor via Kiteloop" : "Hourly readings: Environment Canada, NOAA and the City of Surrey, via halibutbank.ca"}, plus the newest live reading.${day.waves?.length ? " Wave height is the average of the biggest third of the waves." : ""}</div>`;
  } catch {
    if (scOpen === back) body.textContent = "Couldn't load today's readings. Try again in a minute.";
  }
}
if (typeof document !== "undefined") document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeStationChart(); });
