// Stáhne z OpenStreetMap (Overpass API) všechna boží muka, kapličky a kříže v ČR
// a uloží je do data/muka.json. Spuštění: node scripts/fetch-data.mjs  (Node 18+)
import { writeFile, mkdir } from 'node:fs/promises';

const QUERY = `[out:json][timeout:300];
area["ISO3166-1"="CZ"][admin_level=2]->.cz;
(nwr["historic"="wayside_shrine"](area.cz);nwr["historic"="wayside_cross"](area.cz););
out center tags;`;
const URLS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];

const PICK = { n: 'name', d: 'description', x: 'inscription', y: 'start_date', m: 'material', v: 'religion',
  w: 'wikimedia_commons', g: 'image', p: 'wikipedia', h: 'heritage', s: 'subject:wikipedia' };

function normalize(els) {
  const out = [];
  for (const e of els) {
    const t = e.tags || {}, lat = e.lat ?? e.center?.lat, lon = e.lon ?? e.center?.lon;
    if (lat == null) continue;
    const r = { a: +lat.toFixed(6), o: +lon.toFixed(6), k: t.historic === 'wayside_cross' ? 'c' : 's', i: e.type[0] + e.id };
    for (const [k, tag] of Object.entries(PICK)) if (t[tag]) r[k] = t[tag];
    if (!r.n && t['name:cs']) r.n = t['name:cs'];
    out.push(r);
  }
  return out;
}

let json, lastErr;
for (const url of URLS) {
  try {
    console.log('Dotazuji', url);
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'bozi-muka-mapa/1.0 (https://github.com/)', 'Referer': 'https://github.com/' },
      body: 'data=' + encodeURIComponent(QUERY),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    json = await res.json();
    break;
  } catch (e) { lastErr = e; console.warn('Selhalo:', e.message); }
}
if (!json) { console.error(lastErr); process.exit(1); }

const items = normalize(json.elements);
if (items.length < 1000) { console.error(`Podezřele málo záznamů (${items.length}), neukládám.`); process.exit(1); }

await mkdir('data', { recursive: true });
const generated = json.osm3s?.timestamp_osm_base || new Date().toISOString();
// jeden záznam na řádek – čitelné v diffu i v editoru
const body = `{"generated":${JSON.stringify(generated)},"items":[\n` + items.map(r => JSON.stringify(r)).join(',\n') + '\n]}\n';
await writeFile('data/muka.json', body);
const s = items.filter(r => r.k === 's').length;
console.log(`Uloženo ${items.length} záznamů (boží muka/kapličky: ${s}, kříže: ${items.length - s}).`);
