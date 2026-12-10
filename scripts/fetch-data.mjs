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

// Overpass bývá přetížený: každý server zkusíme víckrát a výsledek s podezřele málo záznamy
// (např. server bez databáze oblastí vrátí 0) bereme jako chybu a jdeme na další.
const sleep = ms => new Promise(r => setTimeout(r, ms));
let json, items, lastErr;
outer: for (let round = 0; round < 3; round++) {
  for (const url of URLS) {
    try {
      console.log(`Dotazuji ${url} (pokus ${round + 1})`);
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'bozi-muka-mapa/1.0 (https://github.com/)', 'Referer': 'https://github.com/' },
        body: 'data=' + encodeURIComponent(QUERY),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      json = await res.json();
      items = normalize(json.elements || []);
      if (items.length < 1000) throw new Error(`podezřele málo záznamů (${items.length})${json.remark ? ': ' + json.remark : ''}`);
      break outer;
    } catch (e) { lastErr = e; items = null; console.warn('Selhalo:', e.message); }
  }
  if (round < 2) { console.log('Čekám minutu a zkusím to znovu…'); await sleep(60_000); }
}
if (!items) { console.error('Data se nepodařilo stáhnout:', lastErr?.message); process.exit(1); }

await mkdir('data', { recursive: true });
const generated = json.osm3s?.timestamp_osm_base || new Date().toISOString();
// jeden záznam na řádek – čitelné v diffu i v editoru
const body = `{"generated":${JSON.stringify(generated)},"items":[\n` + items.map(r => JSON.stringify(r)).join(',\n') + '\n]}\n';
await writeFile('data/muka.json', body);
const s = items.filter(r => r.k === 's').length;
console.log(`Uloženo ${items.length} záznamů (boží muka/kapličky: ${s}, kříže: ${items.length - s}).`);
