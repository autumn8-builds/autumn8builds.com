{
// ---------- zones ----------
const ZONES = [
  {id:'hi', name:'Hawaii', tz:'Pacific/Honolulu', place:'Honolulu', lat:21.31, lon:-157.86, us:1, lab:[-156.8,20.6]},
  {id:'ak', name:'Alaska', tz:'America/Anchorage', place:'Anchorage', lat:61.22, lon:-149.9, us:1, lab:[-152,64.3]},
  {id:'pt', name:'Pacific', tz:'America/Los_Angeles', place:'Los Angeles', lat:34.05, lon:-118.24, us:1, lab:[-119.6,40.2]},
  {id:'az', name:'Arizona', tz:'America/Phoenix', place:'Phoenix · no daylight saving', lat:33.45, lon:-112.07, us:1, lab:[-111.7,34.0]},
  {id:'mt', name:'Mountain', tz:'America/Denver', place:'Denver', lat:39.74, lon:-104.99, us:1, lab:[-108.3,43.4]},
  {id:'ct', name:'Central', tz:'America/Chicago', place:'Chicago', lat:41.88, lon:-87.63, us:1, lab:[-95.6,38.6]},
  {id:'et', name:'Eastern', tz:'America/New_York', place:'New York', lat:40.71, lon:-74.01, us:1, lab:[-80.6,38.2]},
  {id:'at', name:'Atlantic', tz:'America/Puerto_Rico', place:'San Juan, Puerto Rico', lat:18.47, lon:-66.11, us:1},
  {id:'mx', name:'Mexico City', tz:'America/Mexico_City', place:'Mexico', lat:19.43, lon:-99.13},
  {id:'sp', name:'São Paulo', tz:'America/Sao_Paulo', place:'Brazil', lat:-23.55, lon:-46.63},
  {id:'utc', name:'UTC', tz:'UTC', place:'Universal time', lat:5, lon:-10},
  {id:'ln', name:'London', tz:'Europe/London', place:'United Kingdom', lat:51.51, lon:-0.13},
  {id:'pa', name:'Paris', tz:'Europe/Paris', place:'Central Europe', lat:48.86, lon:2.35},
  {id:'ca', name:'Cairo', tz:'Africa/Cairo', place:'Egypt', lat:30.04, lon:31.24},
  {id:'mo', name:'Moscow', tz:'Europe/Moscow', place:'Russia', lat:55.76, lon:37.62},
  {id:'db', name:'Dubai', tz:'Asia/Dubai', place:'United Arab Emirates', lat:25.2, lon:55.27},
  {id:'dl', name:'Delhi', tz:'Asia/Kolkata', place:'India · half-hour zone', lat:28.61, lon:77.21},
  {id:'sh', name:'Shanghai', tz:'Asia/Shanghai', place:'China · one zone for the whole country', lat:31.23, lon:121.47},
  {id:'tk', name:'Tokyo', tz:'Asia/Tokyo', place:'Japan', lat:35.68, lon:139.69},
  {id:'sy', name:'Sydney', tz:'Australia/Sydney', place:'Eastern Australia', lat:-33.87, lon:151.21},
  {id:'ak2', name:'Auckland', tz:'Pacific/Auckland', place:'New Zealand', lat:-36.85, lon:174.76}
];
const BYID = Object.fromEntries(ZONES.map(z => [z.id, z]));
const STATE_ZONE = {};
'CT DE DC FL GA IN KY ME MD MA MI NH NJ NY NC OH PA RI SC VT VA WV'.split(' ').forEach(s => STATE_ZONE[s] = 'et');
'AL AR IL IA KS LA MN MS MO NE ND OK SD TN TX WI'.split(' ').forEach(s => STATE_ZONE[s] = 'ct');
'CO ID MT NM UT WY'.split(' ').forEach(s => STATE_ZONE[s] = 'mt');
'CA NV OR WA'.split(' ').forEach(s => STATE_ZONE[s] = 'pt');
STATE_ZONE.AZ = 'az'; STATE_ZONE.AK = 'ak'; STATE_ZONE.HI = 'hi';
const SPLIT = new Set('FL IN KY MI TN KS NE ND SD TX ID OR NV'.split(' '));

// ---------- time math ----------
const fmtCache = {};
function partsFmt(tz) {
  return fmtCache[tz] || (fmtCache[tz] = new Intl.DateTimeFormat('en-US', {timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric', weekday: 'short'}));
}
function parts(tz, ms) {
  const o = {};
  for (const p of partsFmt(tz).formatToParts(new Date(ms))) o[p.type] = p.value;
  return {y: +o.year, m: +o.month, d: +o.day, h: +o.hour % 24, mi: +o.minute, s: +o.second, wd: o.weekday};
}
function offsetMin(tz, ms) {
  const t = Math.floor(ms / 1000) * 1000, p = parts(tz, t);
  return Math.round((Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi, p.s) - t) / 60000);
}
function toUTC(tz, y, m, d, min) {
  const guess = Date.UTC(y, m - 1, d, 0, min);
  const o1 = offsetMin(tz, guess - 0);
  let t = guess - o1 * 60000;
  const o2 = offsetMin(tz, t);
  if (o2 === o1) return t;
  const t2 = guess - o2 * 60000, want = ((min % 1440) + 1440) % 1440;
  for (const c of [t2, t]) { const p = parts(tz, c); if (p.h * 60 + p.mi === want) return c; }
  return Math.max(t, t2);
}
function dayKey(p) { return p.y * 10000 + p.m * 100 + p.d; }

// ---------- sun ----------
const R = Math.PI / 180;
function sun(ms) {
  const d = ms / 864e5 - 10957.5;
  const g = (357.529 + 0.98560028 * d) * R;
  const q = 280.459 + 0.98564736 * d;
  const L = (q + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * R;
  const e = (23.439 - 0.00000036 * d) * R;
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)) / R;
  const dec = Math.asin(Math.sin(e) * Math.sin(L)) / R;
  const eqt = ((((q - ra) / 15) % 24) + 36) % 24 - 12;
  const utcH = ((ms / 36e5) % 24 + 24) % 24;
  let lon = -15 * (utcH - 12 + eqt);
  lon = ((lon + 540) % 360) - 180;
  return {lat: dec, lon};
}
function elev(lat, lon, s) {
  return Math.asin(Math.sin(lat * R) * Math.sin(s.lat * R) + Math.cos(lat * R) * Math.cos(s.lat * R) * Math.cos((lon - s.lon) * R)) / R;
}


if (typeof document !== 'undefined') {
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const pad = n => String(n).padStart(2, '0');

// ---------- state ----------
const now0 = new Date();
const todayStr = `${now0.getFullYear()}-${pad(now0.getMonth() + 1)}-${pad(now0.getDate())}`;
let S = {zone: 'et', date: todayStr, min: 360, view: 'us', h24: false};
const STORE = 'a8b-tzglobe';

// ---------- formatting ----------
function fmtTime(p) {
  if (S.h24) return `${pad(p.h)}:${pad(p.mi)}`;
  const h = p.h % 12 || 12;
  return `${h}:${pad(p.mi)} ${p.h < 12 ? 'AM' : 'PM'}`;
}
function shortTime(p) {
  if (S.h24) return `${pad(p.h)}:${pad(p.mi)}`;
  const h = p.h % 12 || 12;
  return `${h}${p.mi ? ':' + pad(p.mi) : ''}${p.h < 12 ? 'a' : 'p'}`;
}
const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function fmtDay(p) { return `${p.wd} ${MON[p.m - 1]} ${p.d}`; }
function fmtDiff(min) {
  if (min === 0) return 'same time';
  const a = Math.abs(min), h = Math.floor(a / 60), m = a % 60;
  const t = (h ? `${h} hr${h > 1 ? 's' : ''}` : '') + (m ? `${h ? ' ' : ''}${m} min` : '');
  return `${t} ${min > 0 ? 'ahead' : 'behind'}`;
}
function sunWord(z, ms, s) {
  const e = elev(z.lat, z.lon, s);
  if (e > 6) return 'daylight';
  if (e > -6) return elev(z.lat, z.lon, sun(ms + 6e5)) > e ? 'dawn' : 'dusk';
  return 'dark';
}

// color by sun height: deep night -> twilight blue -> bright day
const C = [[-18, [9, 32, 62]], [-6, [22, 66, 116]], [0, [34, 96, 158]], [15, [52, 150, 210]], [45, [110, 205, 235]]];
function skyColor(e) {
  if (e <= C[0][0]) return `rgb(${C[0][1]})`;
  for (let i = 1; i < C.length; i++) if (e <= C[i][0]) {
    const [e0, a] = C[i - 1], [e1, b] = C[i], f = (e - e0) / (e1 - e0);
    return `rgb(${a.map((v, k) => Math.round(v + (b[k] - v) * f))})`;
  }
  return `rgb(${C[C.length - 1][1]})`;
}

// ---------- compute the moment ----------
function moment() {
  const [y, m, d] = S.date.split('-').map(Number);
  const base = BYID[S.zone];
  const ms = toUTC(base.tz, y, m, d, S.min);
  return {ms, base, bp: parts(base.tz, ms), sun: sun(ms)};
}

// ---------- controls ----------
const sel = $('zone');
sel.innerHTML = `<optgroup label="United States">${ZONES.filter(z => z.us).map(z => `<option value="${z.id}">${esc(z.name)}</option>`).join('')}</optgroup><optgroup label="World">${ZONES.filter(z => !z.us).map(z => `<option value="${z.id}">${esc(z.name)}</option>`).join('')}</optgroup>`;

function jumpTo(ms, zoneId) {
  const p = parts(BYID[zoneId].tz, ms);
  S.zone = zoneId;
  S.date = `${p.y}-${pad(p.m)}-${pad(p.d)}`;
  S.min = Math.round((p.h * 60 + p.mi) / 15) * 15;
  if (S.min >= 1440) S.min = 1425;
  rot = null; spun = false;
  render();
}
function addMin(k) {
  const {ms} = moment();
  const keep = S.zone;
  jumpTo(ms + k * 60000, keep);
}
sel.onchange = () => { S.zone = sel.value; rot = null; spun = false; render(); };
$('date').onchange = e => { if (e.target.value) { S.date = e.target.value; render(); } };
$('slider').oninput = e => { S.min = +e.target.value; render(); };
$('h24').onchange = e => { S.h24 = e.target.checked; render(); };
$('minus').onclick = () => addMin(-60);
$('plus').onclick = () => addMin(60);
$('am6').onclick = () => { S.min = 360; render(); };
$('pm6').onclick = () => { S.min = 1080; render(); };
$('now').onclick = () => jumpTo(Date.now(), S.zone);
$('vus').onclick = () => { S.view = 'us'; render(); };
$('vglobe').onclick = () => { S.view = 'globe'; render(); };
$('recenter').onclick = () => { rot = null; spun = false; render(); };
$('list').onclick = e => { const b = e.target.closest('.z'); if (b) jumpTo(moment().ms, b.dataset.id); };

// ---------- geo ----------
const svg = $('map');
function fixWinding(f) {
  if (d3.geoArea(f) > 2 * Math.PI) {
    if (f.type === 'Polygon') f.coordinates.forEach(r => r.reverse());
    else f.coordinates.forEach(p => p.forEach(r => r.reverse()));
  }
  return f;
}
const land = {type: 'FeatureCollection', features: WORLD.map(r => fixWinding({type: 'Polygon', coordinates: [r.map(p => p.slice())]})).map(g => ({type: 'Feature', geometry: g}))};
const states = Object.entries(STATES).map(([code, rs]) => ({type: 'Feature', id: code, geometry: fixWinding({type: 'MultiPolygon', coordinates: rs.map(r => [r])})}));
const statesFC = {type: 'FeatureCollection', features: states};
const bands = [];
for (let k = -12; k < 12; k++) {
  const w = k * 15 - 7.5, e = k * 15 + 7.5, ring = [];
  for (let la = -89; la <= 89; la += 4) ring.push([w, la]);
  for (let lo = w; lo <= e; lo += 2.5) ring.push([lo, 89]);
  for (let la = 89; la >= -89; la -= 4) ring.push([e, la]);
  for (let lo = e; lo >= w; lo -= 2.5) ring.push([lo, -89]);
  ring.push([w, -89]);
  bands.push({k, g: fixWinding({type: 'Polygon', coordinates: [ring]})});
}
const grat = d3.geoGraticule10();
let rot = null, W = 600, spun = false;

function drawUS(m) {
  const H = Math.round(W * 0.64);
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const proj = d3.geoAlbersUsa().fitExtent([[6, 6], [W - 6, H - 6]], statesFC);
  const path = d3.geoPath(proj);
  const zc = {};
  for (const z of ZONES) if (z.us) zc[z.id] = skyColor(elev(z.lat, z.lon, m.sun));
  let out = '';
  for (const f of states) {
    const zid = STATE_ZONE[f.id];
    out += `<path class="st" data-z="${zid}" d="${path(f)}" fill="${zc[zid]}" stroke="#02203d" stroke-width="0.7"${SPLIT.has(f.id) ? ' stroke-dasharray="3 2"' : ''}><title>${esc(f.id)} · ${esc(BYID[zid].name)}${SPLIT.has(f.id) ? ' (part of this state uses the next zone)' : ''}</title></path>`;
  }
  for (const f of states) if (STATE_ZONE[f.id] === S.zone) out += `<path d="${path(f)}" fill="none" stroke="#00FFFF" stroke-width="1.6" pointer-events="none"/>`;
  const fs = Math.max(12, Math.min(15, W / 48)), ft = Math.max(16, Math.min(26, W / 26));
  for (const z of ZONES) {
    if (!z.lab) continue;
    const xy = proj(z.lab); if (!xy) continue;
    const p = parts(z.tz, m.ms), other = dayKey(p) !== dayKey(m.bp);
    const isBase = z.id === S.zone;
    // a dark pill behind each label keeps it readable over state borders
    const tw = Math.max(z.name.length * fs * 0.6, fmtTime(p).length * ft * 0.58) + 14;
    const top = xy[1] - ft * 0.45 - fs - 3, bot = xy[1] + ft * 0.6 + (other ? fs + 7 : 6);
    out += `<rect x="${(xy[0] - tw / 2).toFixed(1)}" y="${top.toFixed(1)}" width="${tw.toFixed(1)}" height="${(bot - top).toFixed(1)}" rx="8" fill="rgba(0,38,74,.72)" pointer-events="none"/>`;
    out += `<text x="${xy[0].toFixed(1)}" y="${(xy[1] - ft * 0.45).toFixed(1)}" text-anchor="middle" font-size="${fs}" font-weight="600" fill="${isBase ? '#00FFFF' : '#FBFCFD'}">${esc(z.name)}</text>`;
    out += `<text x="${xy[0].toFixed(1)}" y="${(xy[1] + ft * 0.6).toFixed(1)}" text-anchor="middle" font-size="${ft}" font-weight="700" font-family="Inter Tight,Inter,sans-serif" fill="${isBase ? '#00FFFF' : '#FBFCFD'}">${esc(fmtTime(p))}</text>`;
    if (other) out += `<text x="${xy[0].toFixed(1)}" y="${(xy[1] + ft * 0.6 + fs + 3).toFixed(1)}" text-anchor="middle" font-size="${fs - 1}" fill="#ffe27a">${esc(p.wd)}</text>`;
  }
  svg.innerHTML = out;
  $('cap').textContent = 'Brighter zones have more sun. Dashed states are split between two zones and are colored by where most people live. Tap a state to start from its zone.';
}

function drawGlobe(m) {
  const size = Math.min(W, 620), H = size;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  if (!rot) rot = [-m.base.lon, -Math.max(-10, Math.min(40, m.base.lat - 8))];
  const r = size / 2 - 10;
  const proj = d3.geoOrthographic().scale(r).translate([W / 2, H / 2]).rotate(rot).clipAngle(90);
  const path = d3.geoPath(proj);
  const center = [-rot[0], -rot[1]];
  const vis = ll => d3.geoDistance(ll, center) < Math.PI / 2 - 0.05;
  const baseBand = Math.round(m.base.lon / 15);
  let out = `<defs><radialGradient id="sea" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#0a4a86"/><stop offset="1" stop-color="#012548"/></radialGradient></defs>`;
  out += `<path d="${path({type: 'Sphere'})}" fill="url(#sea)"/>`;
  for (const b of bands) {
    const isB = ((b.k - baseBand) % 24 + 24) % 24 === 0;
    if (isB || b.k % 2 === 0) out += `<path d="${path(b.g)}" fill="${isB ? 'rgba(0,255,255,.20)' : 'rgba(0,255,255,.06)'}"/>`;
  }
  out += `<path d="${path(grat)}" fill="none" stroke="rgba(251,252,253,.08)" stroke-width="0.6"/>`;
  out += `<path d="${path(land)}" fill="#2f78b8" stroke="#003B6F" stroke-width="0.5"/>`;
  const anti = [m.sun.lon + 180, -m.sun.lat];
  out += `<path d="${path(d3.geoCircle().center(anti).radius(96)())}" fill="rgba(1,10,26,.28)"/>`;
  out += `<path d="${path(d3.geoCircle().center(anti).radius(90)())}" fill="rgba(1,10,26,.5)"/>`;
  out += `<path d="${path({type: 'Sphere'})}" fill="none" stroke="rgba(0,255,255,.55)" stroke-width="1.2"/>`;
  // hour labels along each stripe (standard time)
  const boxes = [];
  const labLat = Math.max(-60, Math.min(60, center[1] + 28));
  const utcMin = ((m.ms / 60000) % 1440 + 1440) % 1440;
  for (let k = -12; k < 12; k++) {
    const ll = [k * 15, labLat];
    if (d3.geoDistance(ll, center) > 1.0) continue;
    const xy = proj(ll), mm = ((utcMin + k * 60) % 1440 + 1440) % 1440;
    const isB = ((k - baseBand) % 24 + 24) % 24 === 0;
    boxes.push([xy[0] - 16, xy[1] - 13, xy[0] + 16, xy[1] + 3]);
    out += `<text x="${xy[0].toFixed(1)}" y="${xy[1].toFixed(1)}" text-anchor="middle" font-size="13" font-weight="700" fill="${isB ? '#00FFFF' : 'rgba(251,252,253,.8)'}">${esc(shortTime({h: Math.floor(mm / 60), mi: mm % 60}))}</text>`;
  }
  // sun
  const sp = [m.sun.lon, m.sun.lat];
  if (vis(sp)) { const xy = proj(sp); out += `<circle cx="${xy[0].toFixed(1)}" cy="${xy[1].toFixed(1)}" r="9" fill="#ffe27a" opacity=".9"/><circle cx="${xy[0].toFixed(1)}" cy="${xy[1].toFixed(1)}" r="15" fill="none" stroke="#ffe27a" opacity=".5"/>`; }
  // cities
  const list = ZONES.filter(z => z.id !== 'utc').sort((a, b) => (b.id === S.zone) - (a.id === S.zone));
  for (const z of list) {
    const ll = [z.lon, z.lat]; if (!vis(ll)) continue;
    const [x, y] = proj(ll), isB = z.id === S.zone;
    out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${isB ? 5 : 3.5}" fill="${isB ? '#00FFFF' : '#FBFCFD'}" stroke="#021a33" stroke-width="1.5"/>`;
    const t = shortTime(parts(z.tz, m.ms)), label = `${z.name} ${t}`;
    const w = label.length * 7 + 6, lx = Math.max(w / 2 + 2, Math.min(W - w / 2 - 2, x)), bx = [lx - w / 2, y + 6, lx + w / 2, y + 24];
    if (boxes.some(b => bx[0] < b[2] && bx[2] > b[0] && bx[1] < b[3] && bx[3] > b[1])) continue;
    boxes.push(bx);
    out += `<text x="${lx.toFixed(1)}" y="${(y + 19).toFixed(1)}" text-anchor="middle" font-size="12.5" font-weight="${isB ? 700 : 500}" fill="${isB ? '#00FFFF' : '#FBFCFD'}">${esc(z.name)} <tspan font-weight="700">${esc(t)}</tspan></text>`;
  }
  svg.innerHTML = out;
  $('cap').textContent = 'Drag to spin. The dark side is night. Stripes show standard time every 15°, and dots show real clocks, daylight saving included.';
}

// drag to spin the globe
let drag = null;
svg.addEventListener('click', e => {
  if (S.view !== 'us') return;
  const p = e.target.closest && e.target.closest('.st');
  if (p) jumpTo(moment().ms, p.dataset.z);
});
svg.addEventListener('pointerdown', e => {
  if (S.view !== 'globe') return;
  drag = {x: e.clientX, y: e.clientY, r: (rot || [0, 0]).slice(), type: e.pointerType};
  svg.setPointerCapture(e.pointerId);
});
svg.addEventListener('pointermove', e => {
  if (!drag) return;
  const k = 180 / (Math.PI * (Math.min(W, 620) / 2)) * (W / svg.clientWidth || 1);
  rot = [drag.r[0] + (e.clientX - drag.x) * k, drag.type === 'touch' ? drag.r[1] : Math.max(-80, Math.min(80, drag.r[1] - (e.clientY - drag.y) * k))];
  if (!spun) { spun = true; $('recenter').hidden = false; }
  drawGlobe(moment());
});
const endDrag = () => { drag = null; };
svg.addEventListener('pointerup', endDrag);
svg.addEventListener('pointercancel', endDrag);

// ---------- list ----------
function drawList(m) {
  const rows = ZONES.filter(z => S.view === 'globe' || z.us || z.id === S.zone).map(z => ({z, off: offsetMin(z.tz, m.ms)}));
  rows.sort((a, b) => a.off - b.off || (a.z.lon - b.z.lon));
  const baseOff = offsetMin(m.base.tz, m.ms);
  $('list').innerHTML = rows.map(({z, off}) => {
    const p = parts(z.tz, m.ms), other = dayKey(p) !== dayKey(m.bp);
    const t0 = toUTC(z.tz, p.y, p.m, p.d, 0);
    const stops = [];
    for (let h = 0; h <= 24; h += 1) stops.push(`${skyColor(elev(z.lat, z.lon, sun(t0 + h * 36e5)))} ${(h / 24 * 100).toFixed(1)}%`);
    const pos = ((p.h * 60 + p.mi) / 1440 * 100).toFixed(1);
    const isB = z.id === S.zone;
    const sub = isB ? `${fmtDay(p)} · starting zone` : `${other ? fmtDay(p) + ' · ' : ''}${fmtDiff(off - baseOff)}`;
    return `<li><button class="z${isB ? ' base' : ''}" data-id="${z.id}" aria-label="${esc(z.name)}, ${esc(fmtTime(p))}, ${esc(fmtDay(p))}"><span class="nm">${esc(z.name)}<small>${esc(z.place)} · ${sunWord(z, m.ms, m.sun)}</small></span><span class="tm"><b${other ? ' class="diffday"' : ''}>${esc(fmtTime(p))}</b><small>${esc(sub)}</small></span><span class="bar" style="background:linear-gradient(90deg,${stops.join(',')})"><i style="left:${pos}%"></i></span></button></li>`;
  }).join('');
}

// ---------- render ----------
function render() {
  const m = moment();
  sel.value = S.zone;
  $('date').value = S.date;
  $('slider').value = S.min;
  $('h24').checked = S.h24;
  $('bigtime').textContent = fmtTime(m.bp);
  const asked = S.min, got = m.bp.h * 60 + m.bp.mi;
  const gap = $('gap');
  if (asked !== got) { gap.hidden = false; gap.textContent = `Clocks jump forward that night in ${m.base.name}, so ${fmtTime({h: Math.floor(asked / 60), mi: asked % 60})} never happens there. Showing ${fmtTime(m.bp)} instead.`; }
  else gap.hidden = true;
  $('vus').setAttribute('aria-selected', S.view === 'us');
  $('vglobe').setAttribute('aria-selected', S.view === 'globe');
  $('recenter').hidden = S.view !== 'globe' || !spun;
  W = Math.max(320, Math.round(svg.clientWidth || 600));
  if (S.view === 'us') drawUS(m); else drawGlobe(m);
  drawList(m);
  try { localStorage.setItem(STORE, JSON.stringify(S)); } catch (e) {}
}
const ro = new ResizeObserver(() => { const w = Math.round(svg.clientWidth); if (w && Math.abs(w - W) > 2) render(); });
ro.observe(svg);

function start(saved) {
  let s = saved && saved.zone ? saved : null;
  if (!s) { try { s = JSON.parse(localStorage.getItem(STORE) || 'null'); } catch (e) {} }
  if (s && BYID[s.zone]) S = Object.assign(S, s, {date: s.date || todayStr});
  render();
}
start(null);
}
}
