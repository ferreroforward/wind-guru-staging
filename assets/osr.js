// On site report form (Dec 12 2026): the quick "what is the wind doing
// where you are" form, shared by the Now page and the full page so both
// always show the same pop up. Big buttons, knots only (Guillermo, Nov 12
// 2026). It posts to the report Worker, which files a "wind-report" issue
// exactly like the full report form does.
//
//   openOsrForm({ spots, forecast, reportUrl, spot, onSent })
//     spots     SPOTS from spots.js
//     forecast  the loaded forecast.json, or a function returning it
//               (for the forecast at that hour)
//     reportUrl the report Worker address (staging or production)
//     spot      spot id to start on (optional)
//     at        epoch ms of an hour the rider tapped on a spot card
//               (optional): offered as the "When" choice when it is
//               earlier today and not within the last half hour
//     lockSpot  true when the rider picked the spot already (an hour on a
//               spot card): skips the phone location lookup
//     onSent    called with the report once the Worker accepts it
//
// Nearest spot (Dec 13 2026): otherwise the pop up asks the phone for its
// location and picks the nearest spot when it is within 4 km. The
// location is only used on the phone to work out that distance: it is
// never sent or stored. Saying no, or no location, leaves the form as it was.

// BC wall clock is fixed UTC-7 (year round since Nov 2026).
const BC_TZ = "Etc/GMT+7";
const bcParts = (ms) => Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: BC_TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(ms)).map(p => [p.type, p.value]));
const bcDate = (ms) => { const p = bcParts(ms); return `${p.year}-${p.month}-${p.day}`; };
const bcHM = (ms) => { const p = bcParts(ms); return `${p.hour}:${p.minute}`; };
const bcHour = (ms) => { const p = bcParts(ms); return `${p.year}-${p.month}-${p.day}T${p.hour}:00`; };
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

// Short names so the buttons fit a phone. Steveston is never offered.
export const OSR_SHORT = { "squamish-spit": "Squamish", "porteau-cove": "Porteau", "jericho-spanish-banks": "Jericho", "boundary-bay": "Boundary Bay", "white-rock-east": "White Rock", "crescent-beach": "Crescent Beach", "tsawwassen-south": "Tsawwassen causeway", "erwin-park": "Erwin Park", "dundarave-pier": "Dundarave", "ambleside": "Ambleside", "cates-park": "Cates Park" };
const DIRS8 = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
// Offered only when the form opens from that spot's own hour (Dec 13 2026
// review): Steveston is never suggested, but a rider can report on it.
const LOCKED_ONLY = { "garry-point": "Steveston" };
const spotLabel = (id) => OSR_SHORT[id] || LOCKED_ONLY[id] || id;

const CSS = `
.osrx{position:fixed;inset:0;background:rgba(11,42,60,.5);display:none;align-items:flex-end;justify-content:center;z-index:3000}
.osrx.open{display:flex}
.osrx .bx{background:#fff;color:#0B2A3C;width:100%;max-width:520px;max-height:92vh;max-height:92dvh;overflow:auto;overscroll-behavior:contain;border-radius:16px 16px 0 0;padding:14px 14px calc(16px + env(safe-area-inset-bottom));font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;box-shadow:0 12px 40px rgba(11,42,60,.25)}
@media (min-width:700px){.osrx{align-items:center}.osrx .bx{border-radius:16px}}
.osrx .hd{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px}
.osrx .hd b{font-size:17px}
.osrx .x{background:#EEF3F4;border:0;border-radius:50%;width:30px;height:30px;font-size:16px;cursor:pointer;color:#0B2A3C}
.osrx .sub{font-size:13.5px;line-height:1.4;color:#33505F}
.osrx .lab{font-size:11px;font-weight:700;color:#4F6573;text-transform:uppercase;letter-spacing:.04em;margin:10px 0 5px}
.osrx .chips{display:flex;flex-wrap:wrap;gap:5px}
.osrx .chip{border:1px solid #DCE4E8;background:#EEF3F4;border-radius:9px;padding:8px 9px;font-size:13px;font-weight:600;cursor:pointer;min-width:42px;font-family:inherit;color:#0B2A3C}
.osrx .chip.on{background:#0E7C86;border-color:#0E7C86;color:#fff}
.osrx .chips.big .chip{min-width:52px;padding:10px 6px;font-size:15px}
/* Send stays in view at the bottom of the pop up (Dec 13 2026: on an iPhone
   it sat below Safari's toolbar until you scrolled). */
.osrx .foot{position:sticky;bottom:calc(-16px - env(safe-area-inset-bottom));background:#fff;margin:10px -14px calc(-16px - env(safe-area-inset-bottom));padding:8px 14px calc(12px + env(safe-area-inset-bottom));box-shadow:0 -8px 14px -10px rgba(11,42,60,.25)}
.osrx .send{width:100%;margin-top:0;background:#F28C38;color:#0B2A3C;border:0;border-radius:999px;padding:12px 16px;font-weight:700;font-size:15px;cursor:pointer;font-family:inherit}
.osrx .send:disabled{opacity:.5;cursor:default}
.osrx .msg{font-size:12.5px;margin-top:8px}
.osrx .gps{font-size:14px;font-weight:600;line-height:1.35;color:#0E7C86;margin:0 0 7px}
.osrx .gps:empty{display:none}
.osrx .need{font-size:12px;color:#4F6573;text-align:center;margin-top:6px}
.osrx .need:empty{display:none}
`;

let el = null, ctx = null, spotTouched = false, openId = 0;
const NEAR_KM = 4; // Jericho Sailing Centre is 2.7 km from the Jericho spot point
function km(a, b) {
  const R = 6371, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
function locate(id) {
  if (typeof navigator === "undefined" || !navigator.geolocation) return;
  q("gps").textContent = "📍 Finding the nearest spot…";
  navigator.geolocation.getCurrentPosition((pos) => {
    if (id !== openId || !el.classList.contains("open")) return;
    const me = { lat: pos.coords.latitude, lon: pos.coords.longitude };
    let best = null;
    for (const sp of ctx.spots || []) {
      if (!OSR_SHORT[sp.id] || !isFinite(sp.lat) || !isFinite(sp.lon)) continue;
      const d = km(me, sp);
      if (!best || d < best.d) best = { id: sp.id, d };
    }
    if (best && best.d <= NEAR_KM) {
      if (!spotTouched) { form.spot = best.id; build(); }
      q("gps").textContent = `📍 Nearest spot: ${OSR_SHORT[best.id]}, ${best.d < 1 ? `${Math.round(best.d * 1000)} m` : `${best.d.toFixed(1)} km`} away. Tap another if that's wrong.`;
    } else {
      q("gps").textContent = form.spot ? "📍 No spot nearby." : "📍 No spot nearby: please pick the spot you're reporting for.";
    }
  }, () => {
    // Said no, or no fix in time: the form stays as it was.
    if (id === openId && !form.spot) q("gps").textContent = "Please pick the spot you're reporting for.";
  }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 120000 });
}
const form = { spot: null, when: 0, speed: null, gust: null, dir: null, waves: null, weeds: null };
const q = (id) => el.querySelector(`[data-f="${id}"]`);

function ensure() {
  if (el) return;
  const st = document.createElement("style");
  st.textContent = CSS;
  document.head.appendChild(st);
  el = document.createElement("div");
  el.className = "osrx";
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-modal", "true");
  el.setAttribute("aria-label", "On site report");
  el.innerHTML = `<div class="bx">
  <div class="hd"><b>📍 On site report</b><button class="x" type="button" aria-label="Close" data-f="close">✕</button></div>
  <div class="sub">What is the wind doing where you are? It shows on the Now page for other riders and helps tune the forecast.</div>
  <div class="lab">Spot</div><div class="gps" data-f="gps"></div><div class="chips" data-f="spot"></div>
  <div class="lab">When</div><div class="chips" data-f="when"></div>
  <div class="lab">Wind (knots)</div><div class="chips big" data-f="speed"></div>
  <div class="lab">Gusts (knots, optional)</div><div class="chips big" data-f="gust"></div>
  <div class="lab">From (optional)</div><div class="chips" data-f="dir"></div>
  <div class="lab">Water (optional)</div><div class="chips" data-f="waves"></div>
  <div class="lab">Weeds in the water (optional)</div><div class="chips" data-f="weeds"></div>
  <div class="foot">
  <button class="send" type="button" data-f="send">Send report</button>
  <div class="need" data-f="need"></div>
  <div class="msg" data-f="msg"></div>
  </div>
</div>`;
  document.body.appendChild(el);
  q("close").onclick = closeOsrForm;
  el.onclick = (e) => { if (e.target === el) closeOsrForm(); };
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && el.classList.contains("open")) closeOsrForm(); });
  q("send").onclick = send;
}

function chips(key, items, fmt = (x) => x) {
  const box = q(key);
  box.innerHTML = items.map(v => `<button type="button" class="chip${form[key] === v ? " on" : ""}">${esc(fmt(v))}</button>`).join("");
  box.querySelectorAll(".chip").forEach((b, i) => b.onclick = () => {
    form[key] = form[key] === items[i] && key !== "spot" && key !== "when" ? null : items[i];
    if (key === "spot") {
      spotTouched = true;
      const g = q("gps"); // the "please pick" prompt has done its job
      if (/please pick/i.test(g.textContent)) g.textContent = g.textContent.startsWith("📍") ? "📍 No spot nearby." : "";
    }
    build();
  });
}

function build() {
  const ids = (ctx.spots || []).map(s => s.id).filter(id => OSR_SHORT[id] || (ctx.lockSpot && id === ctx.spot && LOCKED_ONLY[id]));
  chips("spot", ids, spotLabel);
  const hourLabel = (ms) => { const [H, M] = bcHM(ms).split(":").map(Number); return `${((H + 11) % 12) + 1}${M ? ":" + String(M).padStart(2, "0") : ""}${H < 12 ? "am" : "pm"}`; };
  const whenItems = [0, 30, 60, 120];
  if (ctx.atOk) whenItems.push("at");
  chips("when", whenItems, (m) => m === "at" ? hourLabel(ctx.at) : m === 0 ? "Now" : m < 60 ? `${m} min ago` : `${m / 60}h ago`);
  chips("speed", [0, 6, 8, 10, 12, 14, 16, 18, 20, 22, 25, 28, 30, 35], (k) => k === 0 ? "calm" : k === 35 ? "35+" : k);
  chips("gust", [10, 12, 14, 16, 18, 20, 22, 25, 28, 30, 35, 40], (k) => k === 40 ? "40+" : k);
  chips("dir", DIRS8);
  chips("waves", ["flat", "chop", "waves", "good swell"]);
  chips("weeds", ["none", "some", "lots"], (w) => w === "none" ? "no weeds" : w === "lots" ? "lots of weeds" : "some weeds");
  q("send").disabled = !form.spot || form.speed == null;
  // Say what's missing (Dec 13 2026: a report is never sent without a spot).
  q("need").textContent = !form.spot && form.speed == null ? "Pick a spot and the wind to send." : !form.spot ? "Pick a spot to send." : form.speed == null ? "Pick the wind to send." : "";
}

export function openOsrForm(options) {
  ctx = options || {};
  ensure();
  // No spot is picked for the rider: only a tapped hour (its own spot) or
  // the phone's location within 4 km picks one (Dec 13 2026).
  form.spot = ctx.spot && (OSR_SHORT[ctx.spot] || (ctx.lockSpot && LOCKED_ONLY[ctx.spot])) ? ctx.spot : null;
  form.when = 0; form.speed = null; form.gust = null; form.dir = null; form.waves = null; form.weeds = null;
  // A tapped hour from earlier today becomes its own "When" choice, picked.
  const now = Date.now();
  ctx.atOk = isFinite(ctx.at) && ctx.at < now - 30 * 60000 && bcDate(ctx.at) === bcDate(now);
  if (ctx.atOk) form.when = "at";
  q("msg").textContent = "";
  q("gps").textContent = "";
  spotTouched = false;
  const id = ++openId;
  build();
  el.classList.add("open");
  fitToScreen();
  if (!ctx.lockSpot) locate(id);
}

export function closeOsrForm() { el?.classList.remove("open"); }

// Fit the pop up to the part of the screen the rider can actually see
// (Dec 13 2026: on an iPhone its top sat under Safari's address bar and its
// edges were cut off). Phones report that area as the visual viewport.
function fitToScreen() {
  if (!el) return;
  const v = typeof window !== "undefined" && window.visualViewport;
  if (!v) return;
  Object.assign(el.style, { inset: "auto", left: `${Math.round(v.offsetLeft)}px`, top: `${Math.round(v.offsetTop)}px`, width: `${Math.round(v.width)}px`, height: `${Math.round(v.height)}px` });
  const bx = el.querySelector(".bx");
  if (bx) bx.style.maxHeight = `${Math.round(v.height * 0.94)}px`;
}
if (typeof window !== "undefined" && window.visualViewport) {
  window.visualViewport.addEventListener("resize", () => { if (el?.classList.contains("open")) fitToScreen(); });
  window.visualViewport.addEventListener("scroll", () => { if (el?.classList.contains("open")) fitToScreen(); });
}

async function send() {
  const at = form.when === "at" ? ctx.at : Date.now() - form.when * 60000;
  const date = bcDate(at), time = bcHM(at);
  const fc = typeof ctx.forecast === "function" ? ctx.forecast() : ctx.forecast;
  const sd = fc?.spots?.find(s => s.id === form.spot);
  const h = sd?.hours?.find(x => x.time === bcHour(at));
  const body = {
    spot: form.spot, date, time,
    forecast_speed: h?.speed_kt != null ? Math.round(h.speed_kt * 10) / 10 : "", // not rounded to a whole knot: a 0.4kt forecast must not become 0 (skipped by calibration)
    forecast_dir: h?.direction_label || null,
    actual_speed: form.speed,
    actual_gust: form.gust != null && form.gust > form.speed ? form.gust : null,
    wind_dir: form.dir, wave_size: form.waves, weeds: form.weeds,
  };
  q("send").disabled = true; q("msg").textContent = "Sending…";
  try {
    const r = await fetch(ctx.reportUrl, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error(String(r.status));
    q("msg").textContent = "✅ Thanks! Your report is in.";
    try { ctx.onSent?.({ spot: body.spot, date, time, speed: body.actual_speed, gust: body.actual_gust, dir: body.wind_dir, waves: body.wave_size, weeds: body.weeds, posted_at: new Date().toISOString() }); } catch { /* the report is in either way */ }
    setTimeout(closeOsrForm, 1200);
  } catch {
    q("msg").textContent = "Couldn't send it right now. Please try again in a minute.";
    q("send").disabled = false;
  }
}
