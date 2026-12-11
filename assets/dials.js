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
  .dial{text-align:center;text-decoration:none;color:inherit}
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
    return `<div class="dial${stale ? " stale" : ""}" title="${esc(def.full)}${when ? ", " + when : ""}">${dialSvg(stale && st && nowMs - st.at > 6 * 3600000 ? null : st)}`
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
  const ft = a.height_ft + (b.height_ft - a.height_ft) * (1 - Math.cos(Math.PI * f)) / 2;
  return { ft, rising: b.height_ft > a.height_ft, next: ex.slice(i, i + 2), station: sd.tide_station };
}
const turn = (x) => `<b>${x.type === "high" ? "High" : "Low"}</b> ${x.height_ft}ft ${hm12(x.time)}`;
// spots: the forecast's spots array. dateStr: "2026-11-29" (BC), default today.
export function tideCardsHtml(spots, { dateStr = null, nowMs = Date.now() } = {}) {
  const today = bcDate(nowMs);
  const day = dateStr || today;
  return TIDE_AREAS.map((area) => {
    const sd = (spots || []).find((s) => s.id === area.spot);
    const head = `<div class="tcard"><div class="th">${esc(area.title)}</div>`;
    const t = day === today ? tideNow(sd, nowMs) : null;
    if (t) {
      return head + `<div><span class="lvl">${t.ft.toFixed(1)}ft</span> <span class="tr ${t.rising ? "up" : "dn"}">${t.rising ? "▲ rising" : "▼ falling"}</span></div>`
        + `<div class="nx">${t.next.map(turn).join("<br>")}</div></div>`;
    }
    const list = (sd?.tide_extremes || []).filter((x) => x.date === day);
    if (!list.length) return head + `<div class="nx">No tide times for this day</div></div>`;
    const rows = [];
    for (let k = 0; k < list.length; k += 2) rows.push(list.slice(k, k + 2).map(turn).join(" · "));
    return head + `<div class="nx">${rows.join("<br>")}</div></div>`;
  }).join("");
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
