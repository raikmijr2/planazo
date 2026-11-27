'use strict';

/* ============================================================
   Planazo: planes que te molan, cerca de ti (y que no son el bar).
   Datos: OpenStreetMap (Overpass), Nominatim y Open-Meteo.
   Todo se guarda en este móvil (localStorage).
   ============================================================ */

const GROUPS = {
  motor:    { name: 'Motor y adrenalina',  color: 'var(--g-motor)' },
  monte:    { name: 'Montaña',             color: 'var(--g-monte)' },
  agua:     { name: 'Agua',                color: 'var(--g-agua)' },
  cubierto: { name: 'Para cuando llueve',  color: 'var(--g-cubierto)' },
  grande:   { name: 'Excursiones grandes', color: 'var(--g-grande)' },
};

// price: 0 gratis · 1 menos de 10 € · 2 de 10 a 25 € · 3 más de 25 € (aproximado)
// place: 'in' a cubierto · 'out' al aire libre
// osm: qué elementos se piden (por defecto nwr: nodos, vías y relaciones)
// f: alternativas de etiquetas de OpenStreetMap. '~' delante = expresión regular.
// kind: 'route' ruta señalizada · 'peak' cima · 'trail' sitio al que se llega andando
// rel: planes parecidos que se sugieren en «Lo que te mola»
const CATS = [
  { id: 'karting',    group: 'motor', name: 'Karts',                one: 'Karts',              desc: 'Circuitos para echar unas tandas',      icon: 'steering-wheel', price: 2, place: 'out', named: true, f: [[['sport', '~karting']]], rel: ['paintball', 'adventure', 'themepark'] },
  { id: 'paintball',  group: 'motor', name: 'Paintball y airsoft',  one: 'Paintball',          desc: 'Paintball, airsoft y laser tag',        icon: 'target',         price: 2, place: 'out', named: true, f: [[['sport', '~paintball|airsoft|laser_tag']]], rel: ['karting', 'adventure', 'escape'] },
  { id: 'adventure',  group: 'motor', name: 'Tirolinas y aventura', one: 'Parque de aventura', desc: 'Tirolinas y circuitos entre árboles',   icon: 'trees',          price: 2, place: 'out', named: true, f: [[['sport', '~climbing_adventure']], [['aerialway', 'zip_line']]], rel: ['viaferrata', 'kayak', 'karting'] },

  { id: 'hiking',     group: 'monte', name: 'Rutas de senderismo',  one: 'Ruta',               desc: 'Senderos señalizados: SL, PR y GR',     icon: 'trekking',       price: 0, place: 'out', named: true, osm: 'relation', kind: 'route', f: [[['route', 'hiking'], ['type', 'route']]], rel: ['peak', 'waterfall', 'refuge', 'mtb'] },
  { id: 'peak',       group: 'monte', name: 'Picos',                one: 'Pico',               desc: 'Cimas para subir, con su altura',       icon: 'mountain',       price: 0, place: 'out', named: true, osm: 'node', kind: 'peak', f: [[['natural', 'peak']]], rel: ['hiking', 'refuge', 'viaferrata'] },
  { id: 'waterfall',  group: 'monte', name: 'Cascadas',             one: 'Cascada',            desc: 'Saltos de agua para llegar andando',    icon: 'droplets',       price: 0, place: 'out', named: true, kind: 'trail', f: [[['waterway', 'waterfall']]], rel: ['swim', 'hiking'] },
  { id: 'refuge',     group: 'monte', name: 'Refugios',             one: 'Refugio',            desc: 'Refugios de montaña como meta',         icon: 'home',           price: 0, place: 'out', named: true, kind: 'trail', f: [[['tourism', '~^(alpine_hut|wilderness_hut)$']]], rel: ['peak', 'hiking'] },
  { id: 'viaferrata', group: 'monte', name: 'Vías ferratas',        one: 'Vía ferrata',        desc: 'Paredes con cable y grapas',            icon: 'ladder',         price: 0, place: 'out', kind: 'trail', f: [[['highway', 'via_ferrata']]], rel: ['crag', 'adventure', 'peak'] },
  { id: 'crag',       group: 'monte', name: 'Escalada en roca',     one: 'Escalada',           desc: 'Zonas de escalada al aire libre',       icon: 'hand-grab',      price: 0, place: 'out', named: true, kind: 'trail', f: [[['climbing', '~^(crag|area)$']], [['sport', '~climbing'], ['natural', '~cliff|rock|stone']]], rel: ['viaferrata', 'climbing'] },
  { id: 'mtb',        group: 'monte', name: 'Rutas en BTT',         one: 'Ruta BTT',           desc: 'Rutas de bici de montaña señalizadas',  icon: 'bike',           price: 0, place: 'out', named: true, osm: 'relation', kind: 'route', f: [[['route', 'mtb'], ['type', 'route']]], rel: ['hiking', 'peak'] },

  { id: 'swim',       group: 'agua',  name: 'Pozas y zonas de baño', one: 'Zona de baño',      desc: 'Ríos, pozas y lagos para bañarse',      icon: 'swimming',       price: 0, place: 'out', named: true, f: [[['leisure', 'swimming_area']]], rel: ['waterfall', 'kayak'] },
  { id: 'kayak',      group: 'agua',  name: 'Kayak y rafting',      one: 'Kayak',              desc: 'Alquiler y bajadas en kayak o rafting', icon: 'kayak',          price: 2, place: 'out', named: true, f: [[['sport', '~canoe|kayak|rafting']], [['amenity', 'boat_rental']]], rel: ['surf', 'swim', 'adventure'] },
  { id: 'surf',       group: 'agua',  name: 'Surf y paddle surf',   one: 'Surf',               desc: 'Escuelas de surf, paddle o kite',       icon: 'ripple',         price: 2, place: 'out', named: true, f: [[['sport', '~surfing|kitesurfing|windsurfing|paddle|wakeboard']]], rel: ['kayak', 'waterpark'] },
  { id: 'waterpark',  group: 'agua',  name: 'Parques acuáticos',    one: 'Parque acuático',    desc: 'Toboganes para un día de calor',        icon: 'pool',           price: 3, place: 'out', named: true, f: [[['leisure', 'water_park']]], rel: ['themepark', 'swim'] },

  { id: 'climbing',   group: 'cubierto', name: 'Rocódromos',        one: 'Rocódromo',          desc: 'Escalada y bloque a cubierto',          icon: 'hand-grab',      price: 1, place: 'in',  named: true, f: [[['sport', '~climbing'], ['leisure', '~sports_centre|sports_hall|fitness_centre']]], rel: ['crag', 'trampoline'] },
  { id: 'escape',     group: 'cubierto', name: 'Escape rooms',      one: 'Escape room',        desc: 'Salas para resolver en grupo',          icon: 'lock-open',      price: 2, place: 'in',  f: [[['leisure', 'escape_game']]], rel: ['paintball', 'bowling'] },
  { id: 'bowling',    group: 'cubierto', name: 'Boleras',           one: 'Bolera',             desc: 'Unas partidas con los colegas',         icon: 'ball-bowling',   price: 1, place: 'in',  f: [[['leisure', 'bowling_alley']]], rel: ['escape', 'icerink'] },
  { id: 'trampoline', group: 'cubierto', name: 'Trampolines',       one: 'Trampolines',        desc: 'Parques de camas elásticas',            icon: 'jump-rope',      price: 2, place: 'in',  f: [[['leisure', 'trampoline_park']]], rel: ['climbing', 'escape'] },
  { id: 'icerink',    group: 'cubierto', name: 'Pistas de hielo',   one: 'Pista de hielo',     desc: 'Patinar un rato',                       icon: 'ice-skating',    price: 1, place: 'in',  named: true, f: [[['leisure', 'ice_rink']]], rel: ['bowling', 'ski'] },

  { id: 'themepark',  group: 'grande', name: 'Parques de atracciones', one: 'Parque de atracciones', desc: 'Montañas rusas para un día entero', icon: 'rollercoaster', price: 3, place: 'out', named: true, f: [[['tourism', 'theme_park']]], rel: ['waterpark', 'karting'] },
  { id: 'ski',        group: 'grande', name: 'Esquí y nieve',       one: 'Estación de esquí',  desc: 'Estaciones para ir en invierno',        icon: 'ski-jumping',    price: 3, place: 'out', named: true, f: [[['landuse', 'winter_sports']]], rel: ['peak', 'icerink'] },
];
const CAT = Object.fromEntries(CATS.map(c => [c.id, c]));
const DEFAULT_LIKES = ['karting', 'hiking', 'peak'];

const RADII = [10, 25, 50];
const PRICE_SIGN = ['Gratis', '€', '€€', '€€€'];
const PRICE_HINT = ['Gratis', 'Menos de 10 € por persona', 'Entre 10 y 25 € por persona', 'Más de 25 € por persona'];
const PAGE = 60;
const DATA_VERSION = 4; // súbelo al cambiar CATS para no usar planes guardados con la lista vieja
const CACHE_TTL = 7 * 24 * 3600e3;
const MAX_PEAKS = 40;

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

const storedLikes = store.get('likes', null);
const state = {
  loc: store.get('loc', null),
  likes: Array.isArray(storedLikes) ? storedLikes.filter(id => CAT[id]) : [...DEFAULT_LIKES],
  filters: Object.assign({ radius: 25, only: [] }, store.get('filters2', {})),
  saved: store.get('saved', {}),
  done: store.get('done', {}),
  nope: store.get('nope', {}),
  places: [],
  pending: [],
  weather: null,
  error: null,
  shown: PAGE,
  recent: [],
};
if (!state.likes.length) state.likes = [...DEFAULT_LIKES];
if (!RADII.includes(state.filters.radius)) state.filters.radius = 25;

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
const nf0 = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 });
function distParts(m) {
  if (m < 1000) return [String(Math.max(10, Math.round(m / 10) * 10)), 'm'];
  return [m < 10000 ? nf1.format(m / 1000) : nf0.format(m / 1000), 'km'];
}
const fmtDist = m => distParts(m).join(' ');
function travelText(m) {
  const walk = Math.round((m * 1.3) / 80);
  if (walk <= 30) return { icon: 'walk', text: `unos ${Math.max(1, walk)} min andando` };
  const car = Math.max(5, Math.round(((m * 1.35) / 1000) / 5) * 5);
  return { icon: 'car', text: `unos ${car} min en coche` };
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
const num = s => {
  const n = parseFloat(String(s ?? '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};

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
const groupOf = p => GROUPS[CAT[p.cat]?.group] || { name: '', color: 'var(--muted)' };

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
function toast(msg, action) {
  const t = $('toast');
  $('toastText').textContent = msg;
  const btn = $('toastAction');
  btn.hidden = !action;
  btn.onclick = null;
  if (action) {
    btn.textContent = action.label;
    btn.onclick = () => { t.hidden = true; action.run(); };
  }
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, action ? 5000 : 2600);
}

/* ---------- OpenStreetMap ---------- */
// Una caja alrededor del punto es mucho más rápida para el servidor que un círculo;
// luego se recorta por distancia real en parsePlaces.
function bbox(lat, lon, radiusM) {
  const dLat = radiusM / 111320;
  const dLon = radiusM / (111320 * Math.cos((lat * Math.PI) / 180));
  return [lat - dLat, lon - dLon, lat + dLat, lon + dLon].map(n => n.toFixed(5)).join(',');
}

// Agrupa las categorías por tipo de elemento y etiqueta (sport, leisure...) para mandar
// pocas consultas. El filtro fino lo hace matches() al clasificar.
function buildQuery(cats, lat, lon, radiusM) {
  const groups = new Map();
  for (const c of cats) {
    for (const alt of c.f) {
      const [k, v] = alt[0];
      const osm = c.osm || 'nwr';
      const gk = `${osm}|${k}|${c.named ? 1 : 0}`;
      if (!groups.has(gk)) groups.set(gk, { osm, k, named: Boolean(c.named), exact: new Set(), loose: new Set() });
      const g = groups.get(gk);
      if (v.startsWith('~')) g.loose.add(v.slice(1)); else g.exact.add(v);
    }
  }
  const lines = [...groups.values()].map(g => {
    const pattern = [g.exact.size ? `^(${[...g.exact].join('|')})$` : null, ...g.loose].filter(Boolean).join('|');
    return `${g.osm}["${g.k}"~"${pattern}"]${g.named ? '["name"]' : ''};`;
  });
  return `[out:json][timeout:60][bbox:${bbox(lat, lon, radiusM)}];\n(\n${lines.join('\n')}\n);\nout tags bb;`;
}

function matches(cat, tags) {
  if (cat.named && !tags.name) return false;
  return cat.f.some(alt => alt.every(([k, v]) => {
    const t = tags[k];
    if (t === undefined) return false;
    if (v.startsWith('~')) return new RegExp(v.slice(1)).test(t);
    return t === v;
  }));
}

function routeInfo(tags) {
  let km = num(tags.distance);
  if (km != null && /\bm\b/.test(tags.distance) && !/km/.test(tags.distance)) km /= 1000;
  if (km != null && km > 300) km /= 1000; // a veces viene en metros
  const ascent = num(tags.ascent);
  const name = tags.name || '';
  return {
    km: km != null && km > 0 ? Math.round(km * 10) / 10 : null,
    ascent: ascent != null && ascent > 0 ? Math.round(ascent) : null,
    circular: tags.roundtrip === 'yes' || /circular/i.test(name),
    ref: tags.ref || '',
  };
}

function parsePlaces(data, origin, radiusM, catIds) {
  const cats = CATS.filter(c => catIds.includes(c.id));
  const raw = [];
  const seen = new Set();
  for (const el of data.elements || []) {
    const tags = el.tags || {};
    if (tags.access === 'private' || tags.access === 'no' || tags.shop) continue;
    let lat = el.lat ?? el.center?.lat;
    let lon = el.lon ?? el.center?.lon;
    let span = 0;
    if (lat == null && el.bounds) {
      const b = el.bounds;
      lat = (b.minlat + b.maxlat) / 2;
      lon = (b.minlon + b.maxlon) / 2;
      span = haversine({ lat: b.minlat, lon: b.minlon }, { lat: b.maxlat, lon: b.maxlon });
    }
    if (lat == null || lon == null) continue;
    const dist = haversine(origin, { lat, lon });
    if (dist > radiusM) continue;
    const key = el.type[0] + el.id;
    if (seen.has(key)) continue;
    const cat = cats.find(c => matches(c, tags));
    if (!cat) continue;
    seen.add(key);

    const p = {
      key,
      name: tags['name:es'] || tags.name || cat.one,
      named: Boolean(tags.name),
      cat: cat.id,
      place: cat.place,
      price: cat.price,
      lat,
      lon,
      dist,
      hours: tags.opening_hours || '',
      web: safeUrl(tags.website || tags['contact:website'] || tags.url || ''),
    };
    if (tags.fee === 'no') p.price = 0;
    else if (tags.fee === 'yes' && p.price === 0) p.price = 1;

    if (cat.kind === 'route') {
      // Fuera las rutas de varios días (GR enteros, caminos europeos...).
      if (tags.network === 'iwn') continue;
      const r = routeInfo(tags);
      if (r.km != null && r.km > 45) continue;
      if (span > 30000) continue;
      Object.assign(p, r, { osmId: el.id });
    }
    if (cat.kind === 'peak') {
      const ele = num(tags.ele);
      if (ele != null && ele < 250) continue; // lomas, no montañas
      p.ele = ele != null ? Math.round(ele) : null;
      p.notable = Boolean(tags.wikidata || tags.wikipedia);
    }
    raw.push(p);
  }
  // En la sierra hay cientos de cerros: se quedan los más conocidos y los más altos.
  const peaks = raw.filter(p => p.cat === 'peak')
    .sort((a, b) => (b.notable - a.notable) || ((b.ele || 0) - (a.ele || 0)));
  const dropped = new Set(peaks.slice(MAX_PEAKS));
  if (dropped.size) for (let i = raw.length - 1; i >= 0; i--) if (dropped.has(raw[i])) raw.splice(i, 1);
  raw.sort((a, b) => a.dist - b.dist);
  const out = [];
  for (const p of raw) {
    const dup = out.some(o => o.cat === p.cat && (
      p.named ? o.named && norm(o.name) === norm(p.name) && haversine(o, p) < 1500 : !o.named && haversine(o, p) < 400));
    if (!dup) out.push(p);
  }
  return out;
}

// Los servidores públicos a veces van saturados. Se pregunta al primero; si falla
// o tarda más de 10 s, se pregunta también al siguiente y gana el que conteste antes.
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
      hedge = setTimeout(launch, 10000);
      fetchJson(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body,
        signal: ctrl.signal,
      }, 75000).then(data => {
        if (/error|timed out|out of memory/i.test(data.remark || '')) throw new Error(data.remark);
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

function readCache() {
  const cache = store.get('cache', {});
  for (const k of Object.keys(cache)) if (!k.startsWith(`v${DATA_VERSION}:`)) delete cache[k];
  return cache;
}

// Pide solo los tipos de plan que te molan y que aún no se han buscado en esta zona.
// Las rutas van en una consulta aparte porque tardan más: lo demás sale antes.
let loadToken = 0;
async function loadPlaces({ force = false } = {}) {
  if (!state.loc) return;
  const { lat, lon } = state.loc;
  const r = state.filters.radius;
  const key = `v${DATA_VERSION}:${lat.toFixed(3)},${lon.toFixed(3)},${r}`;
  const token = ++loadToken;
  const cache = readCache();
  let entry = cache[key];
  if (force || !entry || Date.now() - entry.t > CACHE_TTL) entry = { t: Date.now(), cats: [], places: [] };

  state.places = entry.places;
  state.shown = PAGE;
  state.error = null;
  const missing = state.likes.filter(id => !entry.cats.includes(id));
  state.pending = missing;
  renderPlans();
  if (!missing.length) return;

  const save = () => {
    const c = readCache();
    c[key] = entry;
    for (const k of Object.keys(c).sort((a, b) => c[b].t - c[a].t).slice(3)) delete c[k];
    store.set('cache', c);
  };
  const batches = [
    missing.filter(id => CAT[id].osm !== 'relation'),
    missing.filter(id => CAT[id].osm === 'relation'),
  ].filter(b => b.length);

  const failed = [];
  await Promise.all(batches.map(async ids => {
    try {
      const data = await overpass(buildQuery(ids.map(id => CAT[id]), lat, lon, r * 1000));
      if (token !== loadToken) return;
      const fresh = parsePlaces(data, state.loc, r * 1000, ids);
      const keys = new Set(entry.places.map(p => p.key));
      entry.places = [...entry.places, ...fresh.filter(p => !keys.has(p.key))].sort((a, b) => a.dist - b.dist);
      entry.cats = [...new Set([...entry.cats, ...ids])];
      save();
      state.places = entry.places;
    } catch {
      if (token !== loadToken) return;
      failed.push(...ids);
    }
    if (token !== loadToken) return;
    state.pending = state.pending.filter(id => !ids.includes(id));
    if (failed.length) {
      state.error = `No he podido cargar ${listNames(failed)}. El servidor de mapas a veces se satura; prueba otra vez en un momento.`;
    }
    renderPlans();
  }));
}

function listNames(ids) {
  const names = ids.map(id => CAT[id].name.toLowerCase());
  if (names.length <= 1) return names.join('');
  return names.slice(0, -1).join(', ') + ' y ' + names[names.length - 1];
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
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}`
      + '&current=temperature_2m,precipitation,weather_code'
      + '&daily=weather_code,temperature_2m_max,precipitation_probability_max&forecast_days=7&timezone=auto';
    const d = await fetchJson(url, {}, 12000);
    const code = d.current.weather_code;
    const [text, ico] = weatherInfo(code);
    const days = (d.daily?.time || []).map((t, i) => ({
      date: new Date(t + 'T12:00:00'),
      code: d.daily.weather_code[i],
      max: Math.round(d.daily.temperature_2m_max[i]),
      rain: d.daily.precipitation_probability_max?.[i] ?? null,
    }));
    // El próximo finde (sábado y domingo), que es cuando suele caer el plan.
    const weekend = days.filter((day, i) => i > 0 && [6, 0].includes(day.date.getDay())).slice(0, 2);
    state.weather = { temp: Math.round(d.current.temperature_2m), text, icon: ico, rainy: code >= 51 || d.current.precipitation > 0.2, weekend };
  } catch {
    state.weather = null;
  }
  renderPlans();
}

/* ---------- ubicación ---------- */
function placeLabel(addr = {}, fallback = '') {
  return addr.village || addr.town || addr.city || addr.municipality || addr.suburb || addr.neighbourhood || fallback;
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
      const r = await fetchJson(`${NOMINATIM}/reverse?format=jsonv2&lat=${lat.toFixed(5)}&lon=${lon.toFixed(5)}&zoom=14&accept-language=es`, {}, 10000);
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
      const label = r.name || placeLabel(r.address, q.trim());
      list.append(h('li', {}, h('button', {
        type: 'button',
        onclick: () => {
          closeSheet($('locSheet'));
          setLocation({ lat: Number(r.lat), lon: Number(r.lon), label, gps: false });
        },
      }, icon('map-pin'), h('span', {}, h('strong', { text: label }), h('small', { text: r.display_name })))));
    }
  } catch {
    list.replaceChildren();
    err.textContent = 'No he podido buscar ahora mismo. Revisa la conexión y prueba otra vez.';
    err.hidden = false;
  }
}

/* ---------- gustos ---------- */
function toggleLike(id) {
  if (state.likes.includes(id)) {
    if (state.likes.length === 1) { toast('Deja marcado al menos un plan.'); return; }
    state.likes = state.likes.filter(x => x !== id);
    state.filters.only = state.filters.only.filter(x => x !== id);
    saveFilters();
  } else {
    state.likes = [...state.likes, id];
  }
  store.set('likes', state.likes);
  renderAll();
  if (state.loc) loadPlaces();
}

// Lo parecido a lo que ya te mola, empezando por lo más repetido.
function suggestions() {
  const score = new Map();
  for (const id of state.likes) {
    (CAT[id].rel || []).forEach((r, i) => {
      if (!state.likes.includes(r)) score.set(r, (score.get(r) || 0) + 3 - Math.min(i, 2));
    });
  }
  return [...score.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([id]) => CAT[id]);
}

function discard(p) {
  state.nope[p.key] = { ...p };
  store.set('nope', state.nope);
  if (state.saved[p.key]) { delete state.saved[p.key]; store.set('saved', state.saved); }
  renderAll();
  toast('Vale, no te lo vuelvo a proponer.', { label: 'Deshacer', run: () => restore(p.key) });
}

function restore(key) {
  delete state.nope[key];
  store.set('nope', state.nope);
  renderAll();
}

/* ---------- filtros ---------- */
function visible() {
  return state.places.filter(p => state.likes.includes(p.cat) && !state.nope[p.key]);
}

function filtered() {
  const only = state.filters.only.filter(id => state.likes.includes(id));
  const list = visible().filter(p => !only.length || only.includes(p.cat));
  if (state.weather?.rainy) {
    return [...list].sort((a, b) => (a.place === 'in' ? 0 : 1) - (b.place === 'in' ? 0 : 1) || a.dist - b.dist);
  }
  return list;
}

function saveFilters() { store.set('filters2', state.filters); }

function buildSeg(container, options, current, onPick) {
  container.replaceChildren(...options.map(o => h('button', {
    type: 'button',
    'aria-pressed': String(o.v === current),
    onclick: () => onPick(o.v),
  }, o.label)));
}

function renderRadius() {
  const f = state.filters;
  buildSeg($('segRadius'), RADII.map(r => ({ v: r, label: `${r} km` })), f.radius, v => {
    if (v === f.radius) return;
    f.radius = v;
    saveFilters();
    loadPlaces();
  });
}

function renderChips() {
  const f = state.filters;
  const base = visible();
  const chips = state.likes.map(id => {
    const c = CAT[id];
    const count = base.filter(p => p.cat === id).length;
    const loading = state.pending.includes(id);
    return h('button', {
      type: 'button',
      class: 'chip',
      style: `--mood: ${GROUPS[c.group].color}`,
      'aria-pressed': String(f.only.includes(id)),
      onclick: () => {
        f.only = f.only.includes(id) ? f.only.filter(x => x !== id) : [...f.only, id];
        saveFilters();
        state.shown = PAGE;
        renderPlans();
      },
    }, c.name, h('span', { class: 'count', text: loading ? '…' : String(count) }));
  });
  chips.push(h('button', { type: 'button', class: 'chip chip-add', onclick: () => showTab('likes') }, icon('plus'), 'Añadir'));
  $('likeChips').replaceChildren(...chips);
}

/* ---------- pintar ---------- */
function renderHeader() {
  $('locLabel').textContent = state.loc ? state.loc.label : 'Elige zona';
}

function metaLine(p) {
  const c = CAT[p.cat];
  const bits = [c?.one || 'Plan'];
  if (c?.kind === 'route') {
    if (routeKm(p)) bits.push(`${nf1.format(routeKm(p))} km`);
    if (p.circular) bits.push('circular');
    if (p.ascent) bits.push(`+${nf0.format(p.ascent)} m`);
  } else if (c?.kind === 'peak') {
    if (p.ele) bits.push(`${nf0.format(p.ele)} m`);
  } else {
    bits.push(PRICE_SIGN[p.price]);
    if (p.place === 'in') bits.push('a cubierto');
  }
  if (state.done[p.key]) bits.push('ya hecho');
  return bits.join(' · ');
}

function currentDist(p) {
  return state.loc ? haversine(state.loc, p) : p.dist;
}

function stopItem(p, { trailing = 'fav' } = {}) {
  const cat = CAT[p.cat] || { icon: 'map-pin', name: '' };
  const [n, unit] = distParts(currentDist(p));
  const isFav = Boolean(state.saved[p.key]);
  const end = trailing === 'restore'
    ? h('button', { type: 'button', class: 'stop-fav', 'aria-label': 'Volver a proponer: ' + p.name, onclick: () => restore(p.key) }, icon('arrow-back-up'))
    : h('button', {
      type: 'button',
      class: 'stop-fav',
      'aria-pressed': String(isFav),
      'aria-label': (isFav ? 'Quitar de guardados: ' : 'Guardar: ') + p.name,
      onclick: () => toggleSaved(p),
    }, icon(isFav ? 'heart-filled' : 'heart'));
  return h('li', { class: 'stop' + (state.done[p.key] ? ' is-done' : ''), style: `--mood: ${groupOf(p).color}` },
    h('div', { class: 'stop-dist' }, n, h('small', { text: unit })),
    h('div', { class: 'stop-rail' }, h('span', { class: 'stop-dot' })),
    h('div', { class: 'stop-card' },
      h('span', { class: 'stop-icon' }, icon(cat.icon)),
      h('div', { class: 'stop-text' },
        h('h3', { class: 'stop-name' }, h('button', { type: 'button', class: 'stop-open', onclick: () => openPlace(p) }, p.name)),
        h('p', { class: 'stop-meta', text: metaLine(p) })),
      end));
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

function renderWeather() {
  const w = state.weather;
  const el = $('weather');
  if (!w) { el.hidden = true; return; }
  const days = w.weekend.map(d => {
    const [txt, ico] = weatherInfo(d.code);
    const label = d.date.toLocaleDateString('es-ES', { weekday: 'short' }).replace('.', '');
    return h('span', { class: 'wx-day', title: txt },
      h('span', { class: 'wx-label', text: label }), icon(ico), `${d.max}°`,
      d.rain != null && d.rain >= 40 ? h('small', { text: ` ${d.rain}%` }) : null);
  });
  el.replaceChildren(
    h('span', { class: 'wx-now' }, icon(w.icon), h('strong', { text: `${w.temp}°` }), w.text),
    days.length ? h('span', { class: 'wx-weekend' }, h('span', { class: 'wx-label', text: 'Finde' }), days) : null);
  el.hidden = false;
}

function renderPlans() {
  const hasLoc = Boolean(state.loc);
  $('intro').hidden = hasLoc;
  $('explore').hidden = !hasLoc;
  if (!hasLoc) { renderIntroPicks(); return; }

  renderWeather();
  renderRadius();
  renderChips();

  const list = $('list');
  const status = $('status');
  const more = $('moreBtn');
  more.hidden = true;
  const items = filtered();
  const loading = state.pending.length > 0;
  const r = state.filters.radius;
  $('surpriseSub').textContent = items.length
    ? `Entre ${items.length} planes de ${listNames([...new Set(items.map(p => p.cat))].slice(0, 3))}${new Set(items.map(p => p.cat)).size > 3 ? '…' : ''}`
    : loading ? 'Buscando planes por tu zona…' : 'Primero necesito planes cerca';

  if (loading && !items.length) {
    status.replaceChildren(h('span', { text: 'Buscando planes por tu zona…' }));
    list.replaceChildren(...skeleton());
    return;
  }

  const notes = [];
  if (loading) {
    const routes = state.pending.some(id => CAT[id].osm === 'relation');
    notes.push(h('p', { class: 'status-note' }, h('span', { class: 'spinner', 'aria-hidden': 'true' }),
      `Buscando ${listNames(state.pending)}${routes ? ' (las rutas tardan un poco más)' : ''}…`));
  }
  if (state.error) notes.push(statusBox('Algo ha fallado', state.error, 'Reintentar', () => loadPlaces()));

  if (!items.length) {
    const next = RADII.find(x => x > r);
    const anyLiked = visible().length > 0;
    notes.push(anyLiked
      ? statusBox('Nada de este tipo cerca', 'Quita el filtro para ver el resto de planes que te molan.', 'Ver todos', () => {
        state.filters.only = [];
        saveFilters();
        renderPlans();
      })
      : statusBox(
        `No he encontrado planes a menos de ${r} km`,
        next ? 'Seguramente hay más un poco más lejos. También puedes añadir otros planes que te molen.' : 'Prueba a añadir otros planes que te molen o a cambiar de zona.',
        next ? `Buscar hasta ${next} km` : 'Añadir planes',
        () => {
          if (next) { state.filters.radius = next; saveFilters(); loadPlaces(); } else showTab('likes');
        }));
    status.replaceChildren(...notes);
    list.replaceChildren();
    return;
  }

  status.replaceChildren(
    h('div', { class: 'status-row' },
      h('span', { text: `${items.length} planes a menos de ${r} km` }),
      h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Volver a buscar planes', onclick: () => loadPlaces({ force: true }) }, icon('refresh'))),
    ...notes);
  list.replaceChildren(...items.slice(0, state.shown).map(p => stopItem(p)));
  if (items.length > state.shown) {
    more.hidden = false;
    more.textContent = `Ver más planes (${items.length - state.shown})`;
  }
}

function renderIntroPicks() {
  $('introPicks').replaceChildren(...CATS.map(c => h('button', {
    type: 'button',
    class: 'pick',
    style: `--mood: ${GROUPS[c.group].color}`,
    'aria-pressed': String(state.likes.includes(c.id)),
    onclick: () => toggleLike(c.id),
  }, icon(c.icon), c.name)));
}

function likeTile(c) {
  const on = state.likes.includes(c.id);
  return h('button', {
    type: 'button',
    class: 'tile',
    style: `--mood: ${GROUPS[c.group].color}`,
    'aria-pressed': String(on),
    onclick: () => toggleLike(c.id),
  },
  h('span', { class: 'stop-icon' }, icon(c.icon)),
  h('span', { class: 'tile-text' }, h('strong', { text: c.name }), h('small', { text: c.desc })),
  h('span', { class: 'tile-check' }, icon(on ? 'check' : 'plus')));
}

function renderLikes() {
  const sug = suggestions();
  $('suggestBox').hidden = sug.length === 0;
  $('suggestList').replaceChildren(...sug.map(likeTile));

  $('likeGroups').replaceChildren(...Object.entries(GROUPS).map(([gid, g]) => h('section', { class: 'like-group' },
    h('h2', { class: 'view-sub', text: g.name }),
    h('div', { class: 'tiles' }, CATS.filter(c => c.group === gid).map(likeTile)))));

  const nope = Object.values(state.nope);
  $('nopeBox').hidden = nope.length === 0;
  $('nopeList').replaceChildren(...nope.map(p => stopItem(p, { trailing: 'restore' })));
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
  if (!$('view-likes').hidden) renderLikes();
  if (!$('view-saved').hidden) renderSaved();
  if (sheetPlace) renderPlace();
}

/* ---------- guardar y hecho ---------- */
function toggleSaved(p) {
  if (state.saved[p.key]) {
    delete state.saved[p.key];
    toast('Quitado de guardados');
  } else {
    state.saved[p.key] = { ...p };
    toast('Guardado');
  }
  store.set('saved', state.saved);
  renderAll();
}

function toggleDone(p) {
  if (state.done[p.key]) {
    delete state.done[p.key];
    toast('Desmarcado');
  } else {
    state.done[p.key] = { place: { ...p }, at: new Date().toISOString() };
    toast('Marcado como hecho');
  }
  store.set('done', state.done);
  renderAll();
}

async function sharePlace(p) {
  const c = CAT[p.cat];
  const what = c?.kind === 'route' && routeKm(p) ? `ruta de ${nf1.format(routeKm(p))} km` : (c?.one || 'plan').toLowerCase();
  const text = `Plan: ${p.name} (${what}, a ${fmtDist(currentDist(p))}). ¿Os apetece?`;
  const url = c?.kind === 'route' ? routeUrl(p) : mapsUrl(p);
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

const trailsHost = p => `https://${p.cat === 'mtb' ? 'mtb' : 'hiking'}.waymarkedtrails.org`;
const routeUrl = p => `${trailsHost(p)}/#route?id=${p.osmId}`;

// Waymarked Trails da la longitud real de la ruta y dónde empieza.
const routeDetails = store.get('routes', {});
const routeLoading = new Set();
const routeKm = p => p.km || routeDetails[p.osmId]?.km || null;
const routeStart = p => routeDetails[p.osmId]?.start || null;
const mercToLatLon = ([x, y]) => ({
  lat: ((2 * Math.atan(Math.exp(y / 6378137)) - Math.PI / 2) * 180) / Math.PI,
  lon: (x / 20037508.34) * 180,
});
function firstWay(node) {
  if (!node) return null;
  if (node.ways?.length) return node.ways[0];
  for (const child of node.main || []) {
    const w = firstWay(child);
    if (w) return w;
  }
  return null;
}
async function loadRouteDetails(p) {
  if (!p.osmId || routeDetails[p.osmId] || routeLoading.has(p.osmId)) return;
  routeLoading.add(p.osmId);
  try {
    const d = await fetchJson(`${trailsHost(p)}/api/v1/details/relation/${p.osmId}`, {}, 15000);
    const way = firstWay(d.route);
    const coords = way?.geometry?.coordinates;
    const pt = coords?.length ? (way.direction < 0 ? coords[coords.length - 1] : coords[0]) : null;
    const len = d.route?.length;
    routeDetails[p.osmId] = { km: len ? Math.round(len / 100) / 10 : null, start: pt ? mercToLatLon(pt) : null };
    const ids = Object.keys(routeDetails);
    if (ids.length > 200) delete routeDetails[ids[0]];
    store.set('routes', routeDetails);
  } catch { /* sin detalles: nos quedamos con lo de OpenStreetMap */ }
  routeLoading.delete(p.osmId);
  if (sheetPlace?.p.key === p.key) renderPlace();
  if (!$('view-plans').hidden) renderPlans();
}
const searchRoutesUrl = p => 'https://www.google.com/search?q=' + encodeURIComponent(`${p.name} ruta wikiloc`);

function routeKind(ref) {
  const m = /^(GR|PR|SL)\b/i.exec(ref.trim());
  if (!m) return '';
  return { GR: 'Gran recorrido', PR: 'Pequeño recorrido', SL: 'Sendero local' }[m[1].toUpperCase()];
}

/* ---------- ficha y plan al azar ---------- */
let sheetPlace = null;

function openPlace(p, opts = {}) {
  sheetPlace = { p, surprise: Boolean(opts.surprise) };
  renderPlace();
  openSheet($('placeSheet'));
}

function renderPlace() {
  if (!sheetPlace) return;
  const { p, surprise } = sheetPlace;
  const cat = CAT[p.cat] || { icon: 'map-pin', one: 'Plan' };
  const g = groupOf(p);
  const d = currentDist(p);
  const travel = travelText(d);
  const isFav = Boolean(state.saved[p.key]);
  const done = state.done[p.key];
  const outdoor = cat.kind || p.place === 'out';

  const facts = [h('li', {}, icon(travel.icon), h('span', {}, `A ${fmtDist(d)}`, h('small', { text: ` · ${travel.text}` })))];
  if (cat.kind === 'route') {
    loadRouteDetails(p);
    const km = routeKm(p);
    if (p.ref) facts.push(h('li', {}, icon('flag-3'), h('span', {}, p.ref, routeKind(p.ref) ? h('small', { text: ` · ${routeKind(p.ref)}` }) : null)));
    if (km) facts.push(h('li', {}, icon('ruler-2'), h('span', {}, `${nf1.format(km)} km de ruta`, h('small', { text: p.circular ? ' · circular' : '' }))));
    else if (p.circular) facts.push(h('li', {}, icon('repeat'), h('span', { text: 'Ruta circular' })));
    if (p.ascent) facts.push(h('li', {}, icon('trending-up'), h('span', { text: `${nf0.format(p.ascent)} m de desnivel de subida` })));
  }
  if (cat.kind === 'peak' && p.ele) facts.push(h('li', {}, icon('mountain'), h('span', { text: `${nf0.format(p.ele)} m de altura` })));
  facts.push(h('li', {}, icon('coin-euro'), p.price === 0
    ? h('span', { text: 'Gratis' })
    : h('span', {}, PRICE_SIGN[p.price], h('small', { text: ` · ${PRICE_HINT[p.price]}, aproximado` }))));
  if (p.place === 'in') facts.push(h('li', {}, icon('building'), h('span', { text: 'A cubierto' })));
  if (p.hours) facts.push(h('li', {}, icon('clock'), h('span', { text: p.hours })));
  if (outdoor && state.weather?.rainy) facts.push(h('li', { class: 'fact-warn' }, icon('umbrella'), h('span', { text: 'Ahora mismo llueve por tu zona. Mejor otro día.' })));
  if (done) facts.push(h('li', {}, icon('circle-check'), h('span', { text: `Lo hiciste el ${new Date(done.at).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}` })));

  const start = cat.kind === 'route' ? routeStart(p) : null;
  const actions = [
    h('a', { class: 'btn btn-primary', href: mapsUrl(start || p), target: '_blank', rel: 'noopener' }, icon('route'),
      start ? 'Ir al inicio' : cat.kind ? 'Ir a la zona' : 'Cómo llegar'),
    h('button', { type: 'button', class: 'btn', onclick: () => sharePlace(p) }, icon('share'), 'Proponer'),
  ];
  if (cat.kind === 'route' && p.osmId) actions.push(h('a', { class: 'btn', href: routeUrl(p), target: '_blank', rel: 'noopener' }, icon('map-2'), 'Ver la ruta'));
  else if (cat.kind) actions.push(h('a', { class: 'btn', href: searchRoutesUrl(p), target: '_blank', rel: 'noopener' }, icon('search'), 'Buscar rutas'));
  else if (p.web) actions.push(h('a', { class: 'btn', href: p.web, target: '_blank', rel: 'noopener' }, icon('world'), 'Ver su web'));
  actions.push(
    h('button', { type: 'button', class: 'btn', 'aria-pressed': String(isFav), onclick: () => toggleSaved(p) }, icon(isFav ? 'heart-filled' : 'heart'), isFav ? 'Guardado' : 'Guardar'),
    h('button', { type: 'button', class: 'btn', 'aria-pressed': String(Boolean(done)), onclick: () => toggleDone(p) }, icon('check'), done ? 'Hecho' : 'Ya lo hice'));
  if (cat.kind && p.web) actions.push(h('a', { class: 'btn', href: p.web, target: '_blank', rel: 'noopener' }, icon('world'), 'Más info'));
  if (actions.length % 2 === 1) actions[actions.length - 1].classList.add('wide');
  if (surprise) actions.push(h('button', { type: 'button', class: 'btn wide', onclick: () => surpriseMe() }, icon('dice-5'), 'Otro plan'));

  const nope = Boolean(state.nope[p.key]);
  $('placeBody').replaceChildren(h('div', { class: 'place', style: `--mood: ${g.color}` },
    h('p', { class: 'place-kicker', text: surprise ? `Tu plan · ${cat.one}` : `${cat.one} · ${g.name}` }),
    h('div', { class: 'place-head' },
      h('span', { class: 'stop-icon' }, icon(cat.icon)),
      h('h2', { id: 'placeName', class: 'place-name', text: p.name })),
    h('ul', { class: 'facts' }, facts),
    h('div', { class: 'place-actions' }, actions),
    nope
      ? h('button', { type: 'button', class: 'link-btn', onclick: () => restore(p.key) }, icon('arrow-back-up'), 'Volver a proponérmelo')
      : h('button', {
        type: 'button',
        class: 'link-btn',
        onclick: () => {
          discard(p);
          if (surprise) surpriseMe(); else closeSheet($('placeSheet'));
        },
      }, icon('thumb-down'), 'No me mola, no me lo propongas'),
    h('p', { class: 'place-note', text: !cat.kind
      ? 'El precio es orientativo según el tipo de sitio. Mira el horario antes de ir.'
      : start
        ? 'Mira el tiempo y la ruta antes de salir.'
        : 'Mira el tiempo y la ruta antes de salir. Te llevo a la zona, que no siempre es donde se empieza a andar.' })));
}

// Peso de cada tipo de plan: lo que más guardas y haces sale más.
function catWeight(id) {
  const saved = Object.values(state.saved).filter(p => p.cat === id).length;
  const done = Object.values(state.done).filter(d => d.place?.cat === id).length;
  return 1 + Math.min(3, (saved + done) * 0.5);
}

function pickWeighted(entries) {
  const total = entries.reduce((s, [, w]) => s + w, 0);
  let x = Math.random() * total;
  for (const [v, w] of entries) {
    x -= w;
    if (x <= 0) return v;
  }
  return entries[entries.length - 1][0];
}

function surpriseMe() {
  const all = filtered();
  if (!all.length) {
    toast(state.pending.length ? 'Aún estoy buscando planes, espera un momento.' : 'No hay planes cerca. Prueba más distancia u otros planes.');
    return;
  }
  let pool = all.filter(p => !state.done[p.key]);
  if (!pool.length) pool = all;
  const fresh = pool.filter(p => !state.recent.includes(p.key));
  if (fresh.length) pool = fresh;

  // Primero el tipo de plan (según lo que te mola) y luego un sitio de los más cercanos,
  // para que no salgan siempre picos a 50 km.
  const rainy = state.weather?.rainy && pool.some(p => p.place === 'in');
  const cats = [...new Set(pool.map(p => p.cat))].map(id => [id, catWeight(id) * (rainy && CAT[id].place === 'out' ? 0.2 : 1)]);
  const catId = pickWeighted(cats);
  const near = pool.filter(p => p.cat === catId).sort((a, b) => currentDist(a) - currentDist(b)).slice(0, 15);
  const pick = near[Math.floor(Math.random() * near.length)];
  state.recent = [pick.key, ...state.recent].slice(0, Math.max(1, Math.min(10, Math.floor(all.length / 2))));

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
  $('view-likes').hidden = tab !== 'likes';
  $('view-saved').hidden = tab !== 'saved';
  if (tab === 'likes') renderLikes();
  if (tab === 'saved') renderSaved();
  if (tab === 'plans') renderPlans();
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

  store.set('cache', readCache()); // tira los planes guardados con la lista vieja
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
