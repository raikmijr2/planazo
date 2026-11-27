'use strict';

/* ============================================================
   Planazo: planes cerca de ti que no son ir al bar.
   Datos: OpenStreetMap (Overpass), Nominatim y Open-Meteo.
   Todo se guarda en este móvil (localStorage).
   ============================================================ */

const MOODS = {
  activo:     { name: 'Activo',     color: 'var(--m-activo)' },
  tranqui:    { name: 'Tranqui',    color: 'var(--m-tranqui)' },
  cultura:    { name: 'Cultura',    color: 'var(--m-cultura)' },
  naturaleza: { name: 'Naturaleza', color: 'var(--m-naturaleza)' },
  excursion:  { name: 'Excursión',  color: 'var(--m-excursion)' },
};

// price: 0 gratis · 1 menos de 10 € · 2 de 10 a 25 € · 3 más de 25 € (aproximado)
// place: 'in' a cubierto · 'out' al aire libre
// f: alternativas de etiquetas de OpenStreetMap. '~' delante = expresión regular.
const CATS = [
  { id: 'escape',      name: 'Escape room',          icon: 'lock-open',        mood: 'activo',     price: 2, place: 'in',  f: [[['leisure', 'escape_game']]] },
  { id: 'bowling',     name: 'Bolera',               icon: 'ball-bowling',         mood: 'activo',     price: 1, place: 'in',  f: [[['leisure', 'bowling_alley']]] },
  { id: 'karting',     name: 'Karting',              icon: 'steering-wheel',   mood: 'activo',     price: 2, place: 'out', f: [[['sport', '~karting'], ['leisure', '~sports_centre|track']]], named: true },
  { id: 'climbing',    name: 'Rocódromo',            icon: 'mountain',         mood: 'activo',     price: 2, place: 'in',  f: [[['sport', '~climbing'], ['leisure', '~sports_centre|sports_hall|fitness_centre']]], named: true },
  { id: 'trampoline',  name: 'Trampolines',          icon: 'jump-rope',        mood: 'activo',     price: 2, place: 'in',  f: [[['leisure', 'trampoline_park']]] },
  { id: 'icerink',     name: 'Pista de hielo',       icon: 'ice-skating',      mood: 'activo',     price: 1, place: 'in',  f: [[['leisure', 'ice_rink']]], named: true },
  { id: 'paintball',   name: 'Paintball o láser',    icon: 'target',           mood: 'activo',     price: 2, place: 'out', f: [[['sport', '~paintball|laser_tag|airsoft']]], named: true },
  { id: 'padel',       name: 'Pádel',                icon: 'ball-tennis',      mood: 'activo',     price: 1, place: 'out', f: [[['sport', '~padel'], ['leisure', '~sports_centre|pitch']]], named: true },
  { id: 'minigolf',    name: 'Minigolf',             icon: 'golf',             mood: 'activo',     price: 1, place: 'out', f: [[['leisure', 'miniature_golf']]] },
  { id: 'skate',       name: 'Skatepark',            icon: 'skateboarding',    mood: 'activo',     price: 0, place: 'out', f: [[['sport', '~skateboard'], ['leisure', 'pitch']]] },
  { id: 'arcade',      name: 'Recreativos',          icon: 'device-gamepad-2', mood: 'tranqui',    price: 1, place: 'in',  f: [[['leisure', 'amusement_arcade']]] },
  { id: 'cinema',      name: 'Cine',                 icon: 'movie',            mood: 'tranqui',    price: 1, place: 'in',  f: [[['amenity', 'cinema']]], named: true },
  { id: 'karaoke',     name: 'Karaoke',              icon: 'microphone-2',     mood: 'tranqui',    price: 1, place: 'in',  f: [[['amenity', 'karaoke_box']]] },
  { id: 'museum',      name: 'Museo',                icon: 'building-bank',    mood: 'cultura',    price: 1, place: 'in',  f: [[['tourism', 'museum']]], named: true },
  { id: 'gallery',     name: 'Galería de arte',      icon: 'palette',          mood: 'cultura',    price: 0, place: 'in',  f: [[['tourism', 'gallery']]], named: true },
  { id: 'artscentre',  name: 'Centro cultural',      icon: 'building-community', mood: 'cultura',  price: 0, place: 'in',  f: [[['amenity', 'arts_centre']]], named: true },
  { id: 'theatre',    name: 'Teatro',               icon: 'masks-theater',    mood: 'cultura',    price: 2, place: 'in',  f: [[['amenity', 'theatre']]], named: true },
  { id: 'planetarium', name: 'Planetario',           icon: 'planet',           mood: 'cultura',    price: 1, place: 'in',  f: [[['amenity', 'planetarium']]] },
  { id: 'castle',      name: 'Castillo',             icon: 'building-castle',  mood: 'cultura',    price: 1, place: 'out', f: [[['historic', 'castle']]], named: true },
  { id: 'viewpoint',   name: 'Mirador',              icon: 'binoculars',       mood: 'naturaleza', price: 0, place: 'out', f: [[['tourism', 'viewpoint']]] },
  { id: 'garden',      name: 'Jardín botánico',      icon: 'plant-2',          mood: 'naturaleza', price: 0, place: 'out', f: [[['leisure', 'garden'], ['garden:type', 'botanical']]], named: true },
  { id: 'beach',       name: 'Playa',                icon: 'beach',            mood: 'naturaleza', price: 0, place: 'out', f: [[['natural', 'beach']]], named: true },
  { id: 'park',        name: 'Parque',               icon: 'trees',            mood: 'naturaleza', price: 0, place: 'out', f: [[['leisure', 'park']]], named: true },
  { id: 'themepark',   name: 'Parque de atracciones', icon: 'rollercoaster',   mood: 'excursion',  price: 3, place: 'out', f: [[['tourism', 'theme_park']]], named: true },
  { id: 'waterpark',   name: 'Parque acuático',      icon: 'swimming',         mood: 'excursion',  price: 3, place: 'out', f: [[['leisure', 'water_park']]], named: true },
  { id: 'zoo',         name: 'Zoo',                  icon: 'paw',              mood: 'excursion',  price: 3, place: 'out', f: [[['tourism', 'zoo']]], named: true },
  { id: 'aquarium',    name: 'Acuario',              icon: 'fish',             mood: 'excursion',  price: 3, place: 'in',  f: [[['tourism', 'aquarium']]], named: true },
];
const CAT = Object.fromEntries(CATS.map(c => [c.id, c]));

const RADII = [2, 5, 10, 20];
const PRICES = [
  { v: 0, label: 'Gratis' },
  { v: 1, label: 'Hasta €' },
  { v: 2, label: 'Hasta €€' },
  { v: 3, label: 'Da igual' },
];
const PLACES = [
  { v: 'any', label: 'Da igual' },
  { v: 'in',  label: 'A cubierto' },
  { v: 'out', label: 'Al aire libre' },
];
const PRICE_SIGN = ['Gratis', '€', '€€', '€€€'];
const PRICE_HINT = ['Gratis', 'Menos de 10 € por persona', 'Entre 10 y 25 € por persona', 'Más de 25 € por persona'];
const PAGE = 60;
const DATA_VERSION = 2; // súbelo al cambiar CATS para no usar planes guardados con la lista vieja

const OVERPASS = [
  'https://overpass-api.de/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
];
const NOMINATIM = 'https://nominatim.openstreetmap.org';

/* ---------- almacenamiento ---------- */
const store = {
  get(key, fallback) {
    try {
      const raw = localStorage.getItem('planazo:' + key);
      return raw == null ? fallback : JSON.parse(raw);
    } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem('planazo:' + key, JSON.stringify(value)); } catch { /* sin espacio o bloqueado */ }
  },
};

const state = {
  loc: store.get('loc', null),
  filters: Object.assign({ radius: 5, maxPrice: 3, place: 'any', moods: [] }, store.get('filters', {})),
  saved: store.get('saved', {}),
  done: store.get('done', {}),
  places: [],
  weather: null,
  loading: false,
  error: null,
  shown: PAGE,
  filtersOpen: false,
  recent: [],
};

/* ---------- utilidades ---------- */
const $ = id => document.getElementById(id);

function h(tag, props = {}, ...kids) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k === 'style') node.style.cssText = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) node.append(kid);
  return node;
}
const icon = name => h('i', { class: 'ti ti-' + name, 'aria-hidden': 'true' });

const nf1 = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 });
function distParts(m) {
  if (m < 1000) return [String(Math.max(10, Math.round(m / 10) * 10)), 'm'];
  return [nf1.format(m / 1000), 'km'];
}
const fmtDist = m => distParts(m).join(' ');
function walkText(m) {
  const min = Math.round((m * 1.3) / 80);
  return min <= 40 ? `${Math.max(1, min)} min andando` : null;
}

function haversine(a, b) {
  const R = 6371000;
  const rad = x => (x * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();

function safeUrl(raw) {
  if (!raw) return '';
  let s = raw.split(';')[0].trim();
  if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
  try {
    const u = new URL(s);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : '';
  } catch { return ''; }
}

const mapsUrl = p => `https://www.google.com/maps/dir/?api=1&destination=${p.lat.toFixed(6)},${p.lon.toFixed(6)}`;

async function fetchJson(url, opts = {}, timeoutMs = 20000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  if (opts.signal) opts.signal.addEventListener('abort', () => ctrl.abort());
  try {
    const res = await fetch(url, { ...opts, signal: ctrl.signal });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

let toastTimer;
function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 2600);
}

/* ---------- OpenStreetMap ---------- */
// Una caja alrededor del punto es mucho más rápida para el servidor que un círculo;
// luego se recorta por distancia real en parsePlaces.
function bbox(lat, lon, radiusM) {
  const dLat = radiusM / 111320;
  const dLon = radiusM / (111320 * Math.cos((lat * Math.PI) / 180));
  return [lat - dLat, lon - dLon, lat + dLat, lon + dLon].map(n => n.toFixed(5)).join(',');
}

// Agrupa todas las categorías por etiqueta (leisure, amenity, tourism...) para mandar
// pocas consultas. El filtro fino lo hace matches() al clasificar.
function buildQuery(lat, lon, radiusM) {
  const groups = new Map();
  for (const c of CATS) {
    for (const alt of c.f) {
      const [k, v] = alt[0];
      const gk = `${k}|${c.named ? 1 : 0}`;
      if (!groups.has(gk)) groups.set(gk, { k, named: Boolean(c.named), exact: new Set(), loose: new Set() });
      const g = groups.get(gk);
      if (v.startsWith('~')) g.loose.add(v.slice(1)); else g.exact.add(v);
    }
  }
  const lines = [...groups.values()].map(g => {
    const pattern = [g.exact.size ? `^(${[...g.exact].join('|')})$` : null, ...g.loose].filter(Boolean).join('|');
    return `nwr["${g.k}"~"${pattern}"]${g.named ? '["name"]' : ''};`;
  });
  return `[out:json][timeout:25][bbox:${bbox(lat, lon, radiusM)}];\n(\n${lines.join('\n')}\n);\nout center tags;`;
}

function matches(cat, tags) {
  if (cat.named && !tags.name) return false;
  return cat.f.some(alt => alt.every(([k, v]) => {
    const t = tags[k];
    if (t === undefined) return false;
    if (v === undefined) return true;
    if (v.startsWith('~')) return new RegExp(v.slice(1)).test(t);
    return t === v;
  }));
}

function parsePlaces(data, origin, radiusM) {
  const seen = new Set();
  const raw = [];
  for (const el of data.elements || []) {
    const tags = el.tags || {};
    if (tags.access === 'private' || tags.access === 'no') continue;
    const lat = el.lat ?? el.center?.lat;
    const lon = el.lon ?? el.center?.lon;
    if (lat == null || lon == null) continue;
    const dist = haversine(origin, { lat, lon });
    if (dist > radiusM) continue;
    const key = el.type[0] + el.id;
    if (seen.has(key)) continue;
    const cat = CATS.find(c => matches(c, tags));
    if (!cat) continue;
    seen.add(key);
    let price = cat.price;
    if (tags.fee === 'no') price = 0;
    else if (tags.fee === 'yes' && price === 0) price = 1;
    raw.push({
      key,
      name: tags['name:es'] || tags.name || cat.name,
      named: Boolean(tags.name),
      cat: cat.id,
      mood: cat.mood,
      place: cat.place,
      price,
      lat,
      lon,
      dist,
      hours: tags.opening_hours || '',
      web: safeUrl(tags.website || tags['contact:website'] || tags.url || ''),
    });
  }
  raw.sort((a, b) => a.dist - b.dist);
  const out = [];
  for (const p of raw) {
    const dup = p.named && out.some(o => o.cat === p.cat && o.named && norm(o.name) === norm(p.name) && haversine(o, p) < 400);
    if (!dup) out.push(p);
  }
  return out;
}

// Los servidores públicos a veces van saturados. Se pregunta al primero; si falla
// o tarda más de 8 s, se pregunta también al siguiente y gana el que conteste antes.
function overpass(query) {
  const body = 'data=' + encodeURIComponent(query);
  const ctrls = [];
  return new Promise((resolve, reject) => {
    let next = 0;
    let running = 0;
    let settled = false;
    let lastErr = new Error('Sin servidores');
    let hedge;
    const launch = () => {
      if (settled || next >= OVERPASS.length) return;
      const url = OVERPASS[next++];
      const ctrl = new AbortController();
      ctrls.push(ctrl);
      running++;
      clearTimeout(hedge);
      hedge = setTimeout(launch, 8000);
      fetchJson(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body,
        signal: ctrl.signal,
      }, 40000).then(data => {
        if (/error/i.test(data.remark || '')) throw new Error(data.remark);
        if (settled) return;
        settled = true;
        clearTimeout(hedge);
        ctrls.forEach(c => c.abort());
        resolve(data);
      }).catch(err => {
        running--;
        if (settled) return;
        lastErr = err;
        if (next < OVERPASS.length) launch();
        else if (running === 0) { clearTimeout(hedge); settled = true; reject(lastErr); }
      });
    };
    launch();
  });
}

let loadToken = 0;
async function loadPlaces({ force = false } = {}) {
  if (!state.loc) return;
  const { lat, lon } = state.loc;
  const r = state.filters.radius;
  const key = `v${DATA_VERSION}:${lat.toFixed(3)},${lon.toFixed(3)},${r}`;
  const cache = store.get('cache', {});
  const hit = cache[key];
  const token = ++loadToken;
  state.shown = PAGE;
  if (!force && hit && Date.now() - hit.t < 24 * 3600e3) {
    state.places = hit.places;
    state.loading = false;
    state.error = null;
    renderPlans();
    return;
  }
  state.loading = true;
  state.error = null;
  renderPlans();
  try {
    const data = await overpass(buildQuery(lat, lon, r * 1000));
    if (token !== loadToken) return;
    state.places = parsePlaces(data, state.loc, r * 1000);
    cache[key] = { t: Date.now(), places: state.places };
    for (const k of Object.keys(cache).sort((a, b) => cache[b].t - cache[a].t).slice(4)) delete cache[k];
    store.set('cache', cache);
  } catch {
    if (token !== loadToken) return;
    state.error = 'No he podido cargar los planes. El servidor de mapas a veces se satura; prueba otra vez en un momento.';
  }
  state.loading = false;
  renderPlans();
}

/* ---------- tiempo ---------- */
function weatherInfo(code) {
  if (code === 0) return ['Despejado', 'sun'];
  if (code <= 2) return ['Algunas nubes', 'cloud'];
  if (code === 3) return ['Nublado', 'cloud'];
  if (code === 45 || code === 48) return ['Niebla', 'mist'];
  if (code >= 51 && code <= 57) return ['Llovizna', 'cloud-rain'];
  if (code >= 61 && code <= 67) return ['Lluvia', 'cloud-rain'];
  if (code >= 71 && code <= 77) return ['Nieve', 'snowflake'];
  if (code >= 80 && code <= 82) return ['Chubascos', 'cloud-rain'];
  if (code >= 85 && code <= 86) return ['Nieve', 'snowflake'];
  if (code >= 95) return ['Tormenta', 'cloud-storm'];
  return ['', 'cloud'];
}

async function loadWeather() {
  if (!state.loc) return;
  const { lat, lon } = state.loc;
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}&current=temperature_2m,precipitation,weather_code&timezone=auto`;
    const d = await fetchJson(url, {}, 12000);
    const code = d.current.weather_code;
    const [text, ico] = weatherInfo(code);
    state.weather = { temp: Math.round(d.current.temperature_2m), text, icon: ico, rainy: code >= 51 || d.current.precipitation > 0.2 };
  } catch {
    state.weather = null;
  }
  renderPlans();
}

/* ---------- ubicación ---------- */
function placeLabel(addr = {}, fallback = '') {
  return addr.neighbourhood || addr.suburb || addr.quarter || addr.city_district || addr.village || addr.town || addr.city || addr.municipality || fallback;
}

function setLocation(loc) {
  state.loc = loc;
  state.places = [];
  state.weather = null;
  store.set('loc', loc);
  renderHeader();
  loadPlaces();
  loadWeather();
}

function useGps(errorEl) {
  errorEl.hidden = true;
  if (!('geolocation' in navigator)) {
    errorEl.textContent = 'Este navegador no deja usar la ubicación. Escribe tu zona.';
    errorEl.hidden = false;
    return;
  }
  const btns = [$('gpsBtn'), $('introGps')];
  btns.forEach(b => { b.disabled = true; });
  navigator.geolocation.getCurrentPosition(async pos => {
    btns.forEach(b => { b.disabled = false; });
    const lat = pos.coords.latitude;
    const lon = pos.coords.longitude;
    closeSheet($('locSheet'));
    setLocation({ lat, lon, label: 'Tu ubicación', gps: true });
    try {
      const r = await fetchJson(`${NOMINATIM}/reverse?format=jsonv2&lat=${lat.toFixed(5)}&lon=${lon.toFixed(5)}&zoom=15&accept-language=es`, {}, 10000);
      const label = placeLabel(r.address, 'Tu ubicación');
      if (state.loc && state.loc.lat === lat) {
        state.loc.label = label;
        store.set('loc', state.loc);
        renderHeader();
      }
    } catch { /* nos quedamos con "Tu ubicación" */ }
  }, err => {
    btns.forEach(b => { b.disabled = false; });
    errorEl.textContent = err.code === 1
      ? 'No me has dado permiso para ver tu ubicación. Actívalo en los ajustes del navegador o escribe tu zona.'
      : 'No he podido saber dónde estás. Prueba otra vez o escribe tu zona.';
    errorEl.hidden = false;
  }, { enableHighAccuracy: false, timeout: 15000, maximumAge: 300000 });
}

async function searchZone(q) {
  const err = $('searchError');
  const list = $('searchResults');
  err.hidden = true;
  list.replaceChildren();
  if (q.trim().length < 2) {
    err.textContent = 'Escribe al menos dos letras.';
    err.hidden = false;
    return;
  }
  list.append(h('li', { class: 'field-label', text: 'Buscando…' }));
  try {
    const res = await fetchJson(`${NOMINATIM}/search?format=jsonv2&addressdetails=1&limit=5&accept-language=es&q=${encodeURIComponent(q.trim())}`, {}, 12000);
    list.replaceChildren();
    if (!res.length) {
      err.textContent = 'No encuentro ese sitio. Prueba con el nombre del pueblo o la ciudad.';
      err.hidden = false;
      return;
    }
    for (const r of res) {
      const label = placeLabel(r.address, r.name || q.trim());
      list.append(h('li', {}, h('button', {
        type: 'button',
        onclick: () => {
          closeSheet($('locSheet'));
          setLocation({ lat: Number(r.lat), lon: Number(r.lon), label, gps: false });
        },
      }, icon('map-pin'), h('span', {}, h('strong', { text: r.name || label }), h('small', { text: r.display_name })))));
    }
  } catch {
    list.replaceChildren();
    err.textContent = 'No he podido buscar ahora mismo. Revisa la conexión y prueba otra vez.';
    err.hidden = false;
  }
}

/* ---------- filtros ---------- */
function passesBase(p) {
  const f = state.filters;
  return p.price <= f.maxPrice && (f.place === 'any' || p.place === f.place);
}

function filtered() {
  const f = state.filters;
  const list = state.places.filter(p => passesBase(p) && (f.moods.length === 0 || f.moods.includes(p.mood)));
  if (state.weather?.rainy) {
    return [...list].sort((a, b) => (a.place === 'in' ? 0 : 1) - (b.place === 'in' ? 0 : 1) || a.dist - b.dist);
  }
  return list;
}

function saveFilters() { store.set('filters', state.filters); }

function filterSummary() {
  const f = state.filters;
  const parts = [`Hasta ${f.radius} km`];
  parts.push(f.maxPrice === 3 ? 'cualquier precio' : PRICES[f.maxPrice].label.toLowerCase());
  if (f.place !== 'any') parts.push(PLACES.find(p => p.v === f.place).label.toLowerCase());
  return parts.join(' · ');
}

function buildSeg(container, options, current, onPick) {
  container.replaceChildren(...options.map(o => h('button', {
    type: 'button',
    'aria-pressed': String(o.v === current),
    onclick: () => onPick(o.v),
  }, o.label)));
}

function renderFilters() {
  const f = state.filters;
  buildSeg($('segRadius'), RADII.map(r => ({ v: r, label: `${r} km` })), f.radius, v => {
    if (v === f.radius) return;
    f.radius = v; saveFilters(); renderFilters(); loadPlaces();
  });
  buildSeg($('segPrice'), PRICES, f.maxPrice, v => { f.maxPrice = v; saveFilters(); state.shown = PAGE; renderPlans(); });
  buildSeg($('segPlace'), PLACES, f.place, v => { f.place = v; saveFilters(); state.shown = PAGE; renderPlans(); });
  $('filterSummary').textContent = filterSummary();
  $('filterToggle').setAttribute('aria-expanded', String(state.filtersOpen));
  $('filterPanel').hidden = !state.filtersOpen;
}

function renderChips() {
  const f = state.filters;
  const base = state.places.filter(passesBase);
  $('moodChips').replaceChildren(...Object.entries(MOODS).map(([id, m]) => {
    const count = base.filter(p => p.mood === id).length;
    return h('button', {
      type: 'button',
      class: 'chip',
      style: `--mood: ${m.color}`,
      'aria-pressed': String(f.moods.includes(id)),
      onclick: () => {
        f.moods = f.moods.includes(id) ? f.moods.filter(x => x !== id) : [...f.moods, id];
        saveFilters();
        state.shown = PAGE;
        renderPlans();
      },
    }, m.name, state.places.length ? h('span', { class: 'count', text: String(count) }) : null);
  }));
}

/* ---------- pintar ---------- */
function renderHeader() {
  $('locLabel').textContent = state.loc ? state.loc.label : 'Elige zona';
}

function metaLine(p) {
  const bits = [CAT[p.cat]?.name || '', PRICE_SIGN[p.price], p.place === 'in' ? 'a cubierto' : 'al aire libre'];
  if (state.done[p.key]) bits.push('ya hecho');
  return bits.join(' · ');
}

function currentDist(p) {
  return state.loc ? haversine(state.loc, p) : p.dist;
}

function stopItem(p, { onOpen } = {}) {
  const cat = CAT[p.cat] || { icon: 'map-pin', name: '' };
  const [num, unit] = distParts(currentDist(p));
  const isFav = Boolean(state.saved[p.key]);
  return h('li', { class: 'stop' + (state.done[p.key] ? ' is-done' : ''), style: `--mood: ${MOODS[p.mood]?.color || 'var(--muted)'}` },
    h('div', { class: 'stop-dist' }, num, h('small', { text: unit })),
    h('div', { class: 'stop-rail' }, h('span', { class: 'stop-dot' })),
    h('div', { class: 'stop-card' },
      h('span', { class: 'stop-icon' }, icon(cat.icon)),
      h('div', { class: 'stop-text' },
        h('h3', { class: 'stop-name' }, h('button', { type: 'button', class: 'stop-open', onclick: () => (onOpen || openPlace)(p) }, p.name)),
        h('p', { class: 'stop-meta', text: metaLine(p) })),
      h('button', {
        type: 'button',
        class: 'stop-fav',
        'aria-pressed': String(isFav),
        'aria-label': (isFav ? 'Quitar de guardados: ' : 'Guardar: ') + p.name,
        onclick: () => toggleSaved(p),
      }, icon(isFav ? 'heart-filled' : 'heart'))));
}

function skeleton() {
  return Array.from({ length: 4 }, () => h('li', { class: 'stop skel', 'aria-hidden': 'true' },
    h('div', { class: 'stop-dist' }),
    h('div', { class: 'stop-rail' }, h('span', { class: 'stop-dot' })),
    h('div', { class: 'stop-card' }, h('span', { class: 'stop-icon' }), h('div', { class: 'stop-text' }, h('span', { class: 'bar' }), h('span', { class: 'bar' })))));
}

function statusBox(title, text, btnLabel, onClick) {
  return h('div', { class: 'status-msg' },
    h('strong', { text: title }),
    text ? h('p', { text }) : null,
    btnLabel ? h('button', { type: 'button', class: 'btn', onclick: onClick }, btnLabel) : null);
}

function renderPlans() {
  const hasLoc = Boolean(state.loc);
  $('intro').hidden = hasLoc;
  $('explore').hidden = !hasLoc;
  if (!hasLoc) return;

  const w = state.weather;
  const weatherEl = $('weather');
  if (w) {
    weatherEl.replaceChildren(icon(w.icon), h('strong', { text: `${w.temp}°` }), w.text, w.rainy ? ' · primero los planes a cubierto' : '');
    weatherEl.hidden = false;
  } else {
    weatherEl.hidden = true;
  }

  renderFilters();
  renderChips();

  const list = $('list');
  const status = $('status');
  const more = $('moreBtn');
  more.hidden = true;
  const items = filtered();
  $('surpriseSub').textContent = state.loading ? 'Buscando planes…' : items.length ? `Entre ${items.length} planes cerca` : 'Cambia los filtros para tener opciones';

  if (state.loading) {
    status.replaceChildren(h('span', { text: 'Buscando planes cerca…' }));
    list.replaceChildren(...skeleton());
    return;
  }
  if (state.error) {
    status.replaceChildren(statusBox('Algo ha fallado', state.error, 'Reintentar', () => loadPlaces({ force: true })));
    list.replaceChildren();
    return;
  }
  if (!state.places.length) {
    const next = RADII.find(r => r > state.filters.radius);
    status.replaceChildren(statusBox(
      `No he encontrado planes a menos de ${state.filters.radius} km`,
      next ? 'Seguramente hay más cosas un poco más lejos.' : 'Prueba con otra zona.',
      next ? `Buscar hasta ${next} km` : 'Cambiar zona',
      () => {
        if (next) { state.filters.radius = next; saveFilters(); loadPlaces(); } else openSheet($('locSheet'));
      }));
    list.replaceChildren();
    return;
  }
  if (!items.length) {
    status.replaceChildren(statusBox('Ningún plan encaja con estos filtros', 'Hay planes cerca, pero no de este tipo o precio.', 'Quitar filtros', () => {
      Object.assign(state.filters, { maxPrice: 3, place: 'any', moods: [] });
      saveFilters();
      renderPlans();
    }));
    list.replaceChildren();
    return;
  }

  status.replaceChildren(
    h('span', { text: `${items.length} planes a menos de ${state.filters.radius} km` }),
    h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Actualizar planes', onclick: () => loadPlaces({ force: true }) }, icon('refresh')));
  list.replaceChildren(...items.slice(0, state.shown).map(p => stopItem(p)));
  if (items.length > state.shown) {
    more.hidden = false;
    more.textContent = `Ver más planes (${items.length - state.shown})`;
  }
}

function renderSaved() {
  const saved = Object.values(state.saved).sort((a, b) => currentDist(a) - currentDist(b));
  $('savedList').replaceChildren(...saved.map(p => stopItem(p)));
  $('savedEmpty').hidden = saved.length > 0;

  const done = Object.values(state.done).sort((a, b) => (b.at || '').localeCompare(a.at || ''));
  $('doneList').replaceChildren(...done.map(d => stopItem(d.place)));
  $('doneEmpty').hidden = done.length > 0;
}

function renderAll() {
  renderHeader();
  renderPlans();
  if (!$('view-saved').hidden) renderSaved();
}

/* ---------- guardar y hecho ---------- */
function plainPlace(p) {
  const { key, name, named, cat, mood, place, price, lat, lon, dist, hours, web } = p;
  return { key, name, named, cat, mood, place, price, lat, lon, dist, hours, web };
}

function toggleSaved(p) {
  if (state.saved[p.key]) {
    delete state.saved[p.key];
    toast('Quitado de guardados');
  } else {
    state.saved[p.key] = plainPlace(p);
    toast('Guardado');
  }
  store.set('saved', state.saved);
  renderAll();
  if (sheetPlace && sheetPlace.p.key === p.key) renderPlace();
}

function toggleDone(p) {
  if (state.done[p.key]) {
    delete state.done[p.key];
    toast('Desmarcado');
  } else {
    state.done[p.key] = { place: plainPlace(p), at: new Date().toISOString() };
    toast('Marcado como hecho');
  }
  store.set('done', state.done);
  renderAll();
  if (sheetPlace && sheetPlace.p.key === p.key) renderPlace();
}

async function sharePlace(p) {
  const catName = (CAT[p.cat]?.name || 'plan').toLowerCase();
  const text = `Plan: ${p.name} (${catName}, a ${fmtDist(currentDist(p))}). ¿Os apetece?`;
  const url = mapsUrl(p);
  if (navigator.share) {
    try {
      await navigator.share({ title: p.name, text, url });
      return;
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(`${text} ${url}`);
    toast('Copiado. Pégalo en el grupo.');
  } catch {
    window.open('https://wa.me/?text=' + encodeURIComponent(`${text} ${url}`), '_blank', 'noopener');
  }
}

/* ---------- ficha y sorpréndeme ---------- */
let sheetPlace = null;

function openPlace(p, opts = {}) {
  sheetPlace = { p, surprise: Boolean(opts.surprise) };
  renderPlace();
  openSheet($('placeSheet'));
}

function renderPlace() {
  if (!sheetPlace) return;
  const { p, surprise } = sheetPlace;
  const cat = CAT[p.cat] || { icon: 'map-pin', name: 'Plan' };
  const mood = MOODS[p.mood] || { name: '', color: 'var(--muted)' };
  const d = currentDist(p);
  const walk = walkText(d);
  const isFav = Boolean(state.saved[p.key]);
  const done = state.done[p.key];

  const facts = [
    h('li', {}, icon(walk ? 'walk' : 'car'), h('span', {}, `A ${fmtDist(d)}`, walk ? h('small', { text: ` · unos ${walk}` }) : null)),
    h('li', {}, icon('coin-euro'), h('span', {}, PRICE_SIGN[p.price], h('small', { text: ` · ${PRICE_HINT[p.price]}, aproximado` }))),
    h('li', {}, icon(p.place === 'in' ? 'building' : 'sun'), h('span', { text: p.place === 'in' ? 'A cubierto' : 'Al aire libre' })),
  ];
  if (p.hours) facts.push(h('li', {}, icon('clock'), h('span', { text: p.hours })));
  if (done) facts.push(h('li', {}, icon('circle-check'), h('span', { text: `Lo hiciste el ${new Date(done.at).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}` })));

  const actions = [
    h('a', { class: 'btn btn-primary', href: mapsUrl(p), target: '_blank', rel: 'noopener' }, icon('route'), 'Cómo llegar'),
    h('button', { type: 'button', class: 'btn', onclick: () => sharePlace(p) }, icon('share'), 'Proponer'),
    h('button', { type: 'button', class: 'btn', 'aria-pressed': String(isFav), onclick: () => toggleSaved(p) }, icon(isFav ? 'heart-filled' : 'heart'), isFav ? 'Guardado' : 'Guardar'),
    h('button', { type: 'button', class: 'btn', 'aria-pressed': String(Boolean(done)), onclick: () => toggleDone(p) }, icon('check'), done ? 'Hecho' : 'Ya lo hice'),
  ];
  if (p.web) actions.push(h('a', { class: 'btn wide', href: p.web, target: '_blank', rel: 'noopener' }, icon('world'), 'Ver su web'));
  if (surprise) actions.push(h('button', { type: 'button', class: 'btn wide', onclick: () => surpriseMe() }, icon('dice-5'), 'Otro plan'));

  $('placeBody').replaceChildren(h('div', { class: 'place', style: `--mood: ${mood.color}` },
    h('p', { class: 'place-kicker', text: surprise ? `Tu plan · ${mood.name}` : `${cat.name} · ${mood.name}` }),
    h('div', { class: 'place-head' },
      h('span', { class: 'stop-icon' }, icon(cat.icon)),
      h('h2', { id: 'placeName', class: 'place-name', text: p.name })),
    h('ul', { class: 'facts' }, facts),
    h('div', { class: 'place-actions' }, actions),
    h('p', { class: 'place-note', text: 'El precio es orientativo según el tipo de sitio. Mira el horario antes de ir.' })));
}

function surpriseMe() {
  const all = filtered();
  if (!all.length) {
    toast(state.places.length ? 'Nada encaja con estos filtros. Quita alguno.' : 'Todavía no hay planes cargados.');
    return;
  }
  let pool = all.filter(p => !state.done[p.key]);
  if (!pool.length) pool = all;
  const fresh = pool.filter(p => !state.recent.includes(p.key));
  if (fresh.length) pool = fresh;
  // Primero un tipo al azar y luego un sitio, para que los parques no lo copen todo.
  const cats = [...new Set(pool.map(p => p.cat))];
  const catId = cats[Math.floor(Math.random() * cats.length)];
  const inCat = pool.filter(p => p.cat === catId);
  const pick = inCat[Math.floor(Math.random() * inCat.length)];
  state.recent = [pick.key, ...state.recent].slice(0, Math.max(1, Math.min(8, Math.floor(all.length / 2))));

  const btn = $('surpriseBtn');
  btn.classList.remove('rolling');
  void btn.offsetWidth;
  btn.classList.add('rolling');
  openPlace(pick, { surprise: true });
}

/* ---------- hojas ---------- */
let lastFocus = null;
function openSheet(sheet) {
  if (!sheet.hidden) return;
  lastFocus = document.activeElement;
  sheet.hidden = false;
  document.body.classList.add('locked');
  requestAnimationFrame(() => requestAnimationFrame(() => sheet.classList.add('open')));
  sheet.querySelector('.sheet-panel').focus({ preventScroll: true });
}
function closeSheet(sheet) {
  if (sheet.hidden) return;
  sheet.classList.remove('open');
  const done = () => {
    if (sheet.classList.contains('open')) return;
    sheet.hidden = true;
    if (!document.querySelector('.sheet:not([hidden])')) document.body.classList.remove('locked');
    if (sheet.id === 'placeSheet') sheetPlace = null;
  };
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) done(); else setTimeout(done, 260);
  if (lastFocus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
}

/* ---------- pestañas ---------- */
function showTab(tab) {
  document.querySelectorAll('.tab').forEach(t => {
    if (t.dataset.tab === tab) t.setAttribute('aria-current', 'page');
    else t.removeAttribute('aria-current');
  });
  $('view-plans').hidden = tab !== 'plans';
  $('view-saved').hidden = tab !== 'saved';
  if (tab === 'saved') renderSaved();
  window.scrollTo(0, 0);
}

/* ---------- instalar ---------- */
let installEvent = null;
function setupInstall() {
  const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  if (standalone || store.get('hideInstall', false)) return;
  const hint = $('installHint');
  const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
  if (isIos) {
    $('installText').textContent = 'Para tenerla como app: botón Compartir y luego «Añadir a pantalla de inicio».';
    hint.hidden = false;
  }
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    installEvent = e;
    $('installText').textContent = 'Instálala y la tendrás como una app más.';
    $('installBtn').hidden = false;
    hint.hidden = false;
  });
  $('installBtn').addEventListener('click', async () => {
    if (!installEvent) return;
    installEvent.prompt();
    await installEvent.userChoice.catch(() => null);
    installEvent = null;
    hint.hidden = true;
  });
  $('installClose').addEventListener('click', () => {
    hint.hidden = true;
    store.set('hideInstall', true);
  });
}

/* ---------- arranque ---------- */
function init() {
  $('locBtn').addEventListener('click', () => openSheet($('locSheet')));
  $('introSearch').addEventListener('click', () => {
    openSheet($('locSheet'));
    setTimeout(() => $('searchInput').focus(), 300);
  });
  $('introGps').addEventListener('click', () => useGps($('introError')));
  $('gpsBtn').addEventListener('click', () => useGps($('gpsError')));
  $('searchForm').addEventListener('submit', e => {
    e.preventDefault();
    searchZone($('searchInput').value);
  });
  $('searchInput').addEventListener('input', () => { $('searchError').hidden = true; });
  $('surpriseBtn').addEventListener('click', surpriseMe);
  $('filterToggle').addEventListener('click', () => {
    state.filtersOpen = !state.filtersOpen;
    renderFilters();
  });
  $('moreBtn').addEventListener('click', () => {
    state.shown += PAGE;
    renderPlans();
  });
  document.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => showTab(t.dataset.tab)));
  document.querySelectorAll('.sheet').forEach(sheet => {
    sheet.querySelector('[data-close]').addEventListener('click', () => closeSheet(sheet));
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    document.querySelectorAll('.sheet:not([hidden])').forEach(closeSheet);
  });

  setupInstall();
  renderAll();
  if (state.loc) {
    loadPlaces();
    loadWeather();
  }

  const isLocal = ['localhost', '127.0.0.1'].includes(location.hostname);
  if ('serviceWorker' in navigator && (!isLocal || location.search.includes('sw=1'))) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}

init();
